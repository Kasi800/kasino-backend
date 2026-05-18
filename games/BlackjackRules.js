/**
 * @class BlackjackRules
 * @description Centraliza las reglas de negocio y variantes del Blackjack.
 */
class BlackjackRules {
    #config;

    constructor(config = {}) {
        this.#config = {
            payoutRatio: config.payoutRatio || 1.5, // 3:2
            dealerStandsOnSoft17: config.dealerStandsOnSoft17 ?? true,
            ...config
        };
    }

    /**
     * Calcula la puntuación y determina si la mano es "Suave" (Soft).
     * @param {Card[]} cards - Array de cartas a evaluar.
     * @returns {{ total: number, isSoft: boolean, isBust: boolean, isBlackjack: boolean }}
     */
    evaluateCards(cards) {
        let total = 0;
        let aces = 0;

        for (const card of cards) {
            if (["J", "Q", "K"].includes(card.value)) {
                total += 10;
            } else if (card.value === "A") {
                aces += 1;
                total += 11; // Asumimos 11 inicialmente
            } else {
                total += parseInt(card.value, 10);
            }
        }

        // Ajuste de los Ases si nos pasamos de 21
        while (total > 21 && aces > 0) {
            total -= 10; // Convertimos un As de 11 a 1
            aces -= 1;
        }

        const isSoft = aces > 0 && total <= 21;
        const isBust = total > 21;
        const isBlackjack = total === 21 && cards.length === 2;
        return { total, isSoft, isBust, isBlackjack };
    }

    /**
     * Lógica de decisión del crupier.
     * @param {number} handScore - Puntuación de la mano.
     * @param {boolean} isSoft - Indica si la mano es suave.
     * @returns {boolean} - Devuelve false si el dealer debe pedir carta, true si debe plantarse.
     */
    shouldDealerHit(handScore, isSoft) {
        if (handScore < 17) return true;
        // Regla de Soft 17: Si el dealer tiene 17 con un As, ¿pide o se planta?
        if (handScore === 17 && isSoft && !this.#config.dealerStandsOnSoft17) return true;
        return false;
    }

    getPayoutMultiplier(result) {
        const multipliers = {
            "blackjack": this.#config.payoutRatio,
            "win": 1,
            "push": 0,
            "loss": -1,
            "surrender": -0.5
        };
        return multipliers[result] ?? -1;
    }

    canSplit(cards, currentHandsCount) {
        if (cards.length !== 2) return false;
        if (cards[0].value !== cards[1].value) return false;

        const maxSplits = this.#config.maxSplits ?? 3;
        if (currentHandsCount > maxSplits) return false;

        return true;
    }

    canDouble(cards, isFromSplit) {
        if (cards.length !== 2) return false;

        const allowDoubleAfterSplit = this.#config.allowDoubleAfterSplit ?? true;
        if (isFromSplit && !allowDoubleAfterSplit) return false;

        return true;
    }

    canSurrender(cards) {
        if (cards.length !== 2) return false;
        
        const allowSurrender = this.#config.allowSurrender ?? true;
        return allowSurrender;
    }

    get config() { return { ...this.#config }; }
}

module.exports = BlackjackRules;