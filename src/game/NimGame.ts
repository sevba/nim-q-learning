/**
 * Represents a move in the Nim game
 */
export interface Move {
    pileIndex: number;  // Which pile to take from (0-3)
    count: number;      // How many stones to take (1 to piles[pileIndex])
}

/**
 * NimGame - Implements Nim Misère rules
 *
 * Rules:
 * - Start with piles of stones (default: [1, 3, 5, 7])
 * - Players alternate turns
 * - On each turn, remove any number of stones (≥1) from a single pile
 * - The player who takes the LAST stone LOSES (misère variant)
 */
export class NimGame {
    private piles: number[];
    private currentPlayer: 0 | 1;
    private readonly initialPiles: number[];
    private moveHistory: Move[];

    /**
     * Create a new Nim game
     * @param piles Initial pile configuration (default: [1, 3, 5, 7])
     */
    constructor(piles: number[] = [1, 3, 5, 7]) {
        this.initialPiles = [...piles];
        this.piles = [...piles];
        this.currentPlayer = 0;
        this.moveHistory = [];
    }

    /**
     * Get all legal moves from the current state
     * @returns Array of valid moves
     */
    getLegalMoves(): Move[] {
        const moves: Move[] = [];

        for (let pileIndex = 0; pileIndex < this.piles.length; pileIndex++) {
            const pileSize = this.piles[pileIndex];
            // Can take 1 to pileSize stones from this pile
            for (let count = 1; count <= pileSize; count++) {
                moves.push({ pileIndex, count });
            }
        }

        return moves;
    }

    /**
     * Execute a move
     * @param move The move to execute
     * @throws Error if move is illegal
     */
    makeMove(move: Move): void {
        // Validate move
        if (move.pileIndex < 0 || move.pileIndex >= this.piles.length) {
            throw new Error(`Invalid pile index: ${move.pileIndex}`);
        }

        if (move.count < 1 || move.count > this.piles[move.pileIndex]) {
            throw new Error(
                `Invalid count: ${move.count} (pile ${move.pileIndex} has ${this.piles[move.pileIndex]} stones)`
            );
        }

        // Execute move
        this.piles[move.pileIndex] -= move.count;
        this.moveHistory.push(move);

        // Switch player
        this.currentPlayer = this.currentPlayer === 0 ? 1 : 0;
    }

    /**
     * Check if the game is over (all piles are empty)
     * @returns true if game has ended
     */
    isGameOver(): boolean {
        return this.piles.every(pile => pile === 0);
    }

    /**
     * Get the winner of the game
     * In Nim Misère, the player who did NOT take the last stone wins
     * @returns Winner (0 or 1) or null if game is not over
     */
    getWinner(): 0 | 1 | null {
        if (!this.isGameOver()) {
            return null;
        }

        // The current player is the one who just took their turn
        // Since we switched players after the last move, currentPlayer is the one who DIDN'T take the last stone
        // So the winner is the current player
        return this.currentPlayer;
    }

    /**
     * Get the loser of the game (the player who took the last stone)
     * @returns Loser (0 or 1) or null if game is not over
     */
    getLoser(): 0 | 1 | null {
        const winner = this.getWinner();
        if (winner === null) {
            return null;
        }
        return winner === 0 ? 1 : 0;
    }

    /**
     * Create a deep copy of the game state
     * @returns A new NimGame instance with the same state
     */
    clone(): NimGame {
        const cloned = new NimGame([...this.initialPiles]);
        cloned.piles = [...this.piles];
        cloned.currentPlayer = this.currentPlayer;
        cloned.moveHistory = [...this.moveHistory];
        return cloned;
    }

    /**
     * Get a unique string representation of the current state
     * Used as key in Q-table
     * @returns State key (e.g., "1-3-5-7")
     */
    getStateKey(): string {
        return this.piles.join('-');
    }

    /**
     * Reset the game to initial state
     */
    reset(): void {
        this.piles = [...this.initialPiles];
        this.currentPlayer = 0;
        this.moveHistory = [];
    }

    /**
     * Get current player
     * @returns Current player (0 or 1)
     */
    getCurrentPlayer(): 0 | 1 {
        return this.currentPlayer;
    }

    /**
     * Get current pile state
     * @returns Copy of current piles array
     */
    getPiles(): number[] {
        return [...this.piles];
    }

    /**
     * Get total number of stones remaining
     * @returns Sum of all piles
     */
    getTotalStones(): number {
        return this.piles.reduce((sum, pile) => sum + pile, 0);
    }

    /**
     * Get move history
     * @returns Copy of move history
     */
    getMoveHistory(): Move[] {
        return [...this.moveHistory];
    }

    /**
     * Get number of moves played
     * @returns Move count
     */
    getMoveCount(): number {
        return this.moveHistory.length;
    }

    /**
     * Convert move to string representation
     * @param move Move to convert
     * @returns String like "0-3" (pile 0, remove 3 stones)
     */
    static moveToString(move: Move): string {
        return `${move.pileIndex}-${move.count}`;
    }

    /**
     * Convert string back to move
     * @param moveStr String representation of move
     * @returns Move object
     */
    static stringToMove(moveStr: string): Move {
        const [pileIndex, count] = moveStr.split('-').map(Number);
        return { pileIndex, count };
    }

    /**
     * Display the current game state in a human-readable format
     * @returns String representation of the game
     */
    toString(): string {
        let result = '\n=== Nim Misère ===\n';
        result += `Current Player: ${this.currentPlayer}\n`;
        result += 'Piles:\n';

        this.piles.forEach((stones, index) => {
            const visualization = '●'.repeat(stones) || '(empty)';
            result += `  Pile ${index}: [${stones}] ${visualization}\n`;
        });

        result += `Total stones: ${this.getTotalStones()}\n`;
        result += `Moves played: ${this.getMoveCount()}\n`;

        if (this.isGameOver()) {
            const winner = this.getWinner();
            result += `\n🎉 Game Over! Player ${winner} wins!\n`;
        }

        return result;
    }

    /**
     * Calculate Nim-sum (XOR of all pile sizes)
     * Used for optimal strategy analysis
     * @returns XOR of all pile sizes
     */
    getNimSum(): number {
        return this.piles.reduce((xor, pile) => xor ^ pile, 0);
    }
}
