// backend/games/RouletteRules.js
/**
 * @class RouletteRules
 * @description Reglas de negocio para Ruleta Europea (0-36).
 */
class RouletteRules {
  #config;

  constructor(config = {}) {
    let redArray = [1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36];

    if (Array.isArray(config.redNumbers) && config.redNumbers.length > 0) {
      redArray = config.redNumbers;
    }

    this.#config = {
      // Multiplicadores sugeridos (beneficio neto). Ajustables sin tocar código.
      payouts: {
        straight: 35,   // número exacto
        color: 1,       // rojo/negro
        evenOdd: 1,     // par/impar
        highLow: 1,     // 1-18 / 19-36
        dozen: 2,       // 1-12, 13-24, 25-36
        column: 2       // columna 1/2/3
      },
      ...config,
      redNumbers: new Set(redArray)
    };
  }

  get config() {
    // GameTable.toInternalState usa this.rules.config.
    // Aquí devolvemos un clon serializable (Set -> Array)
    return {
      ...this.#config,
      redNumbers: Array.from(this.#config.redNumbers),
    };
  }

  static fromConfig(config = {}) {
    // Permite hidratar Set desde Array
    const redNumbers = config.redNumbers instanceof Set
      ? config.redNumbers
      : new Set(Array.isArray(config.redNumbers) ? config.redNumbers : undefined);

    return new RouletteRules({ ...config, redNumbers });
  }

  isValidNumber(n) {
    return Number.isInteger(n) && n >= 0 && n <= 36;
  }

  getColor(n) {
    if (!this.isValidNumber(n)) return null;
    if (n === 0) return "GREEN";
    return this.#config.redNumbers.has(n) ? "RED" : "BLACK";
  }

  /**
   * Valida estructura de apuesta.
   * @param {Object} bet
   * @returns {void} (lanza error si inválida)
   */
  validateBet(bet) {
    if (!bet || typeof bet !== "object") throw new Error("Apuesta inválida.");
    const { type, amount } = bet;
    if (typeof type !== "string") throw new Error("Apuesta inválida: type requerido.");
    if (typeof amount !== "number" || isNaN(amount) || amount <= 0) throw new Error("Apuesta inválida: amount > 0 requerido.");

    // Validación por tipo
    switch (type) {
      case "straight": {
        if (!this.isValidNumber(bet.number)) throw new Error("straight requiere number 0..36.");
        break;
      }
      case "color": {
        if (!["RED", "BLACK"].includes(bet.color)) throw new Error("color requiere 'RED' o 'BLACK'.");
        break;
      }
      case "evenOdd": {
        if (!["EVEN", "ODD"].includes(bet.parity)) throw new Error("evenOdd requiere 'EVEN' o 'ODD'.");
        break;
      }
      case "highLow": {
        if (!["LOW", "HIGH"].includes(bet.range)) throw new Error("highLow requiere 'LOW' o 'HIGH'.");
        break;
      }
      case "dozen": {
        if (![1,2,3].includes(bet.dozen)) throw new Error("dozen requiere 1, 2 o 3.");
        break;
      }
      case "column": {
        if (![1,2,3].includes(bet.column)) throw new Error("column requiere 1, 2 o 3.");
        break;
      }
      default:
        throw new Error(`Tipo de apuesta no soportado: ${type}`);
    }
  }

  /**
   * Determina si una apuesta gana.
   * @param {Object} bet
   * @param {number} winningNumber
   */
  isWinningBet(bet, winningNumber) {
    if (!this.isValidNumber(winningNumber)) throw new Error("winningNumber inválido.");
    if (winningNumber === 0) {
      // En esta implementación mínima: 0 solo gana en straight(0)
      return bet.type === "straight" && bet.number === 0;
    }

    switch (bet.type) {
      case "straight":
        return bet.number === winningNumber;

      case "color":
        return this.getColor(winningNumber) === bet.color;

      case "evenOdd":
        return bet.parity === (winningNumber % 2 === 0 ? "EVEN" : "ODD");

      case "highLow":
        return bet.range === (winningNumber <= 18 ? "LOW" : "HIGH");

      case "dozen":
        if (bet.dozen === 1) return winningNumber >= 1 && winningNumber <= 12;
        if (bet.dozen === 2) return winningNumber >= 13 && winningNumber <= 24;
        return winningNumber >= 25 && winningNumber <= 36;

      case "column":
        // Columnas típicas: 1=(1,4,7..), 2=(2,5,8..), 3=(3,6,9..)
        return ((winningNumber - bet.column) % 3) === 0;

      default:
        return false;
    }
  }

  /**
   * Calcula ganancia neta (beneficio) según config.
   * - Si gana: amount * payoutMultiplier
   * - Si pierde: -amount
   */
  computeNetResult(bet, winningNumber) {
    this.validateBet(bet);
    const win = this.isWinningBet(bet, winningNumber);

    if (!win) return { win: false, net: -bet.amount, payoutMultiplier: -1 };

    const payoutTable = this.#config.payouts || {};
    const multiplier = payoutTable[bet.type];
    if (typeof multiplier !== "number") {
      throw new Error(`No hay payout configurado para tipo ${bet.type}`);
    }
    return { win: true, net: bet.amount * multiplier, payoutMultiplier: multiplier };
  }
}

module.exports = RouletteRules;