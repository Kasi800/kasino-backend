/*
 * authController.js - Controlador para autenticación
 */
const authService = require("../services/authService");

function getMeta(req) {
  return {
    ip: req.ip,
    userAgent: req.headers["user-agent"] || null
  };
}

function readRefreshToken(req) {
  // 1) Header custom (opcional) 2) Body 3) Cookie
  return (
    req.body?.refreshToken ||
    req.headers["x-refresh-token"] ||
    req.cookies?.refreshToken ||
    null
  );
}

class AuthController {
  async register(req, res) {
    const meta = getMeta(req);
    const result = await authService.register(req.body, meta);

    // Opcional: cookie HttpOnly (recomendado en navegador)
    res.cookie?.("refreshToken", result.refreshToken, {
      httpOnly: true,
      secure: req.secure || req.headers["x-forwarded-proto"] === "https",
      sameSite: "strict",
      path: "/api/auth",
      maxAge: 1000 * 60 * 60 * 24 * 7
    });

    return res.status(201).json({ ok: true, data: result, message: "User registered correctly" });
  }

  async login(req, res) {
    const meta = getMeta(req);
    const result = await authService.login(req.body, meta);

    res.cookie?.("refreshToken", result.refreshToken, {
      httpOnly: true,
      secure: req.secure || req.headers["x-forwarded-proto"] === "https",
      sameSite: "strict",
      path: "/api/auth",
      maxAge: 1000 * 60 * 60 * 24 * 7
    });

    return res.status(200).json({ ok: true, data: result, message: "Login successful" });
  }

  async refresh(req, res) {
    const meta = getMeta(req);
    const refreshToken = readRefreshToken(req);

    const result = await authService.refresh(refreshToken, meta);

    // Rotación: actualizar cookie con el nuevo refresh
    res.cookie?.("refreshToken", result.refreshToken, {
      httpOnly: true,
      secure: req.secure || req.headers["x-forwarded-proto"] === "https",
      sameSite: "strict",
      path: "/api/auth",
      maxAge: 1000 * 60 * 60 * 24 * 7
    });

    return res.status(200).json({ ok: true, data: result, message: "Token refreshed correctly" });
  }

  async logout(req, res) {
    const meta = getMeta(req);
    const refreshToken = readRefreshToken(req);

    await authService.logout(refreshToken, meta);

    // limpiar cookie si existe
    res.clearCookie?.("refreshToken", { path: "/api/auth" });

    return res.status(204).send();
  }

  async me(req, res) {
    const user = await authService.getProfile(req.user.id);
    return res.status(200).json({
      ok: true,
      data: user,
      message: "Profile recovered correctly"
    });
  }

  async updateMe(req, res) {
    const updated = await authService.updateProfile(req.user.id, req.body);
    return res.status(200).json({
      ok: true,
      data: updated,
      message: "Profile updated correctly"
    });
  }
}

module.exports = new AuthController();