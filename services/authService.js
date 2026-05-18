/*
 * authService.js - Servicio de autenticación (register/login/me)
 */
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const ApiError = require("../utils/ApiError");
const { users, wallets, refresh_tokens, transactions, sequelize } = require("../models");
const { auth } = require("../config/config.js");
const { logMensaje, logWarn } = require("../utils/logger.js");
const { updateProfileSchema } = require("../validators/meProfileBodyValidator.js");
const idValidator = require("../validators/idValidator.js");
const { refreshSchema, loginSchema, registerSchema } = require("../validators/authBodyValidator.js");
const validate = require("../utils/validate.js");

class AuthService {
  async register({ username, email, password, avatar_url }, meta = {}) {
    validate(registerSchema, { username, email, password, avatar_url }, { message: `Invalid registration data`, details: true });

    const existingEmail = await users.findOne({ where: { email } });
    if (existingEmail) throw new ApiError("Email already in use", 409);

    const existingUser = await users.findOne({ where: { username } });
    if (existingUser) throw new ApiError("Username already in use", 409);

    const password_hash = await bcrypt.hash(password, auth.bcryptSaltRounds);

    return await sequelize.transaction(async (t) => {
      const user = await users.create({
        username,
        email,
        password_hash,
        avatar_url: avatar_url || null,
        role: "USER",
        is_active: true
      }, { transactions: t });
   
      await wallets.create({
        user_id: user.id,
        balance: 500,
        currency: "COINS"
      }, { transaction: t });

      const accessToken = this._issueAccessToken(user);
      const { refreshToken } = await this._issueRefreshToken(user.id, meta);

      logMensaje("auth.register.success", {
        userId: user.id,
        email: user.email,
        ip: meta.ip || null
      });

      return {
        accessToken,
        refreshToken,
        user
      }
    });
  }

  async login({ email, password }, meta = {}) {
    validate(loginSchema, { email, password }, { message: `Invalid login credentials data`, details: true });
    const user = await users.findOne({ where: { email } });

    // Auditar intentos fallidos sin filtrar si existe o no
    if (!user) {
      logWarn("auth.login.failed", { email, ip: meta.ip || null, ua: meta.userAgent || null, reason: "no_user" });
      throw new ApiError("Invalid credentials", 401);
    }
    if (!user.is_active) {
      logWarn("auth.login.failed", { userId: user.id, email, ip: meta.ip || null, reason: "disabled" });
      throw new ApiError("User disabled", 403);
    }

    const ok = await bcrypt.compare(password, user.password_hash);
    if (!ok) {
      logWarn("auth.login.failed", { userId: user.id, email, ip: meta.ip || null, ua: meta.userAgent || null, reason: "bad_password" });
      throw new ApiError("Invalid credentials", 401);
    }

    const accessToken = this._issueAccessToken(user);
    const { refreshToken } = await this._issueRefreshToken(user.id, meta);

    logMensaje("auth.login.success", { userId: user.id, email, ip: meta.ip || null, ua: meta.userAgent || null });

    return {
      accessToken,
      refreshToken,
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        avatar_url: user.avatar_url,
        role: user.role,
        is_active: user.is_active
      }
    };
  }

  async refresh(refreshToken, meta = {}) {
    if (!refreshToken) throw new ApiError("Unauthorized", 401);
    validate(refreshSchema, { refreshToken }, { message: `Invalid refresh token data`, details: true });

    const tokenHash = this._hashToken(refreshToken);
    const stored = await refresh_tokens.findOne({ where: { token_hash: tokenHash } });

    if (!stored) {
      logWarn("auth.refresh.failed", { ip: meta.ip || null, reason: "not_found" });
      throw new ApiError("Unauthorized", 401);
    }
    if (stored.revoked_at) {
      logWarn("auth.refresh.failed", { tokenId: stored.id, userId: stored.user_id, reason: "revoked" });
      throw new ApiError("Unauthorized", 401);
    }
    if (new Date(stored.expires_at).getTime() <= Date.now()) {
      logWarn("auth.refresh.failed", { tokenId: stored.id, userId: stored.user_id, reason: "expired" });
      throw new ApiError("Unauthorized", 401);
    }

    // Rotación: crear nuevo refresh y revocar el antiguo
    const { refreshToken: newRefreshToken, tokenRow: newRow } = await this._issueRefreshToken(stored.user_id, meta);

    await refresh_tokens.update(
      { revoked_at: new Date(), replaced_by_token_id: newRow.id },
      { where: { id: stored.id } }
    );

    const user = await users.findByPk(stored.user_id);
    if (!user) throw new ApiError("User not found", 404);

    const accessToken = this._issueAccessToken(user);

    logMensaje("auth.refresh.success", { userId: stored.user_id, oldTokenId: stored.id, newTokenId: newRow.id, ip: meta.ip || null });

    return { accessToken, refreshToken: newRefreshToken };
  }

  async logout(refreshToken, meta = {}) {
    if (!refreshToken) throw new ApiError("Unauthorized", 401);
    validate(refreshSchema, { refreshToken }, { message: `Invalid refresh token data`, details: true });

    const tokenHash = this._hashToken(refreshToken);
    const stored = await refresh_tokens.findOne({ where: { token_hash: tokenHash } });

    if (!stored) return; // idempotente
    if (stored.revoked_at) return;

    await refresh_tokens.update(
      { revoked_at: new Date() },
      { where: { id: stored.id } }
    );

    logMensaje("auth.logout", { userId: stored.user_id, tokenId: stored.id, ip: meta.ip || null });
  }

  async getProfile(userId) {
    idValidator(userId);
    const user = await users.findByPk(userId, {
      attributes: ["id", "username", "email", "avatar_url", "role", "is_active"]
    });

    if (!user) throw new ApiError("User not found", 404);
    return user;
  }

  async updateProfile(userId, data) {
    idValidator(userId);
    validate(updateProfileSchema, data, { message: `Invalid profile data`, details: true });

    const [updated] = await users.update(data, {
      where: { id: userId }
    });

    if (updated === 0) throw new ApiError("User not found", 404);

    return this.getProfile(userId);
  }

  _issueAccessToken(user) {
    return jwt.sign(
      { username: user.username, role: user.role },
      auth.jwtSecret,
      {
        subject: String(user.id),
        expiresIn: auth.jwtExpiresIn,
        issuer: auth.jwtIssuer,
        audience: auth.jwtAudience
      }
    );
  }

  async _issueRefreshToken(userId, meta = {}) {
    const refreshToken = crypto.randomBytes(48).toString("base64url"); // Node 18+
    const token_hash = this._hashToken(refreshToken);

    const expires = new Date(Date.now() + auth.refreshExpiresInDays * 24 * 60 * 60 * 1000);

    const tokenRow = await refresh_tokens.create({
      user_id: userId,
      token_hash,
      expires_at: expires,
      revoked_at: null,
      replaced_by_token_id: null,
      created_by_ip: meta.ip || null,
      user_agent: meta.userAgent || null
    });

    return { refreshToken, tokenRow };
  }

  _hashToken(token) {
    return crypto.createHash("sha256").update(token).digest("hex");
  }
}

module.exports = new AuthService();