/**
 * @class Player
 * @description
 * Representa la identidad de un usuario y gestiona su bankroll genérico,
 * independiente de cualquier juego concreto.
 */
class Player {

  /**
   * Identificador único del jugador.
   * @type {number}
   * @private
   */
  #id;

  /**
   * Nombre de usuario del jugador.
   * @type {string}
   * @private
   */
  #username;

  /**
   * Balance actual del jugador.
   * @type {number}
   * @private
   */
  #balance;

  /**
   * Crea una instancia de un jugador.
   *
   * @param {number} id - Identificador único del jugador.
   * @param {string} username - Nombre de usuario.
   * @param {number} [initialBalance=0] - Balance inicial.
   *
   * @throws {Error} Si faltan datos obligatorios o el balance es negativo.
   */
  constructor(id, username, initialBalance = 0) {
    if (!id || !username) {
      throw new Error("ID y username son obligatorios.");
    }
    if (initialBalance < 0) {
      throw new Error("El balance inicial no puede ser negativo.");
    }

    this.#id = id;
    this.#username = username;
    this.#balance = initialBalance;
  }

  /** @returns {number} ID del jugador. */
  get id() {
    return this.#id;
  }

  /** @returns {string} Nombre de usuario. */
  get username() {
    return this.#username;
  }

  /** @returns {number} Balance actual del jugador. */
  get balance() {
    return this.#balance;
  }

  /**
   * Deduce fondos del balance del jugador.
   *
   * @param {number} amount - Cantidad a deducir.
   * @throws {Error} Si el monto es inválido o hay fondos insuficientes.
   */
  deductFunds(amount) {
    if (amount <= 0) {
      throw new Error("El monto a deducir debe ser mayor a 0.");
    }
    if (amount > this.#balance) {
      throw new Error("Fondos insuficientes.");
    }
    this.#balance -= amount;
  }

  /**
   * Añade fondos al balance del jugador.
   *
   * @param {number} amount - Cantidad a añadir.
   * @throws {Error} Si el monto no es válido.
   */
  addFunds(amount) {
    if (typeof amount !== "number" || isNaN(amount) || amount <= 0) {
      throw new Error("El monto a añadir debe ser un número positivo válido.");
    }
    this.#balance += amount;
  }

  /**
   * Serializa el jugador para uso externo (API).
   *
   * @returns {{ id: number, username: string, balance: number }}
   */
  toJSON() {
    return {
      id: this.#id,
      username: this.#username,
      balance: this.#balance
    };
  }

  /**
   * Serializa el jugador para persistencia.
   *
   * @returns {Object}
   */
  toInternalState() {
    return this.toJSON();
  }

  /**
   * Reconstruye un Player desde estado persistido.
   *
   * @param {Object} data
   * @returns {Player}
   */
  static fromInternalState(data) {
    if (!data || typeof data.id !== "number") {
      throw new Error("Datos inválidos para hidratar Player.");
    }
    return new Player(data.id, data.username, data.balance);
  }
}

module.exports = Player;