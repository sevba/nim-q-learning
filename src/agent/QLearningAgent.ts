import { NimGame, Move } from '../game/NimGame';
import * as fs from 'fs';
import * as path from 'path';

/**
 * Q-Learning Agent that learns to play Nim Misère through reinforcement learning
 *
 * Q-Learning Formula:
 * Q(s,a) ← Q(s,a) + α[r + γ·max_a' Q(s',a') - Q(s,a)]
 *
 * where:
 *   s = current state
 *   a = action taken
 *   r = reward received
 *   s' = next state
 *   α = learning rate (alpha)
 *   γ = discount factor (gamma)
 */
export class QLearningAgent {
    // Q-table: Map<stateKey, Map<actionKey, qValue>>
    private qTable: Map<string, Map<string, number>>;

    // Learning parameters
    private alpha: number;      // Learning rate (how much to update Q-values)
    private gamma: number;      // Discount factor (importance of future rewards)
    private epsilon: number;    // Exploration rate (probability of random action)
    private epsilonDecay: number;
    private epsilonMin: number;

    // Statistics
    private totalUpdates: number;

    /**
     * Create a new Q-Learning agent
     * @param alpha Learning rate (default: 0.1)
     * @param gamma Discount factor (default: 0.9)
     * @param epsilon Initial exploration rate (default: 1.0)
     * @param epsilonDecay Exploration decay rate (default: 0.9995)
     * @param epsilonMin Minimum exploration rate (default: 0.01)
     */
    constructor(
        alpha: number = 0.1,
        gamma: number = 0.9,
        epsilon: number = 1.0,
        epsilonDecay: number = 0.9995,
        epsilonMin: number = 0.01
    ) {
        this.qTable = new Map();
        this.alpha = alpha;
        this.gamma = gamma;
        this.epsilon = epsilon;
        this.epsilonDecay = epsilonDecay;
        this.epsilonMin = epsilonMin;
        this.totalUpdates = 0;
    }

    /**
     * Get Q-value for a state-action pair
     * @param state State key
     * @param action Action key
     * @returns Q-value (default 0 if not seen before)
     */
    getQValue(state: string, action: string): number {
        if (!this.qTable.has(state)) {
            return 0;
        }

        const actionMap = this.qTable.get(state)!;
        return actionMap.get(action) ?? 0;
    }

    /**
     * Set Q-value for a state-action pair
     * @param state State key
     * @param action Action key
     * @param value Q-value to set
     */
    setQValue(state: string, action: string, value: number): void {
        if (!this.qTable.has(state)) {
            this.qTable.set(state, new Map());
        }

        const actionMap = this.qTable.get(state)!;
        actionMap.set(action, value);
    }

    /**
     * Choose an action using epsilon-greedy strategy
     * @param game Current game state
     * @returns Selected move
     */
    chooseAction(game: NimGame): Move {
        const legalMoves = game.getLegalMoves();

        if (legalMoves.length === 0) {
            throw new Error('No legal moves available');
        }

        // Epsilon-greedy: explore with probability epsilon
        if (Math.random() < this.epsilon) {
            // Exploration: choose random move
            const randomIndex = Math.floor(Math.random() * legalMoves.length);
            return legalMoves[randomIndex];
        }

        // Exploitation: choose best move based on Q-values
        const state = game.getStateKey();
        let bestMove = legalMoves[0];
        let bestQValue = this.getQValue(state, NimGame.moveToString(bestMove));

        for (let i = 1; i < legalMoves.length; i++) {
            const move = legalMoves[i];
            const qValue = this.getQValue(state, NimGame.moveToString(move));

            if (qValue > bestQValue) {
                bestQValue = qValue;
                bestMove = move;
            }
        }

        return bestMove;
    }

    /**
     * Get the best move (greedy, no exploration)
     * Used for evaluation and demo mode
     * @param game Current game state
     * @returns Best move according to Q-values
     */
    getBestAction(game: NimGame): Move {
        const legalMoves = game.getLegalMoves();

        if (legalMoves.length === 0) {
            throw new Error('No legal moves available');
        }

        const state = game.getStateKey();
        let bestMove = legalMoves[0];
        let bestQValue = this.getQValue(state, NimGame.moveToString(bestMove));

        for (let i = 1; i < legalMoves.length; i++) {
            const move = legalMoves[i];
            const qValue = this.getQValue(state, NimGame.moveToString(move));

            if (qValue > bestQValue) {
                bestQValue = qValue;
                bestMove = move;
            }
        }

        return bestMove;
    }

    /**
     * Get maximum Q-value for a given state
     * @param state State key
     * @param legalMoves Legal moves from this state
     * @returns Maximum Q-value (0 if no Q-values exist)
     */
    private getMaxQValue(state: string, legalMoves: Move[]): number {
        if (legalMoves.length === 0) {
            return 0;
        }

        let maxQValue = this.getQValue(state, NimGame.moveToString(legalMoves[0]));

        for (let i = 1; i < legalMoves.length; i++) {
            const qValue = this.getQValue(state, NimGame.moveToString(legalMoves[i]));
            maxQValue = Math.max(maxQValue, qValue);
        }

        return maxQValue;
    }

    /**
     * Update Q-value using Q-learning formula
     *
     * Q(s,a) ← Q(s,a) + α[r + γ·max_a' Q(s',a') - Q(s,a)]
     *
     * @param state Current state key
     * @param action Action taken
     * @param reward Reward received
     * @param nextState Next state key
     * @param nextLegalMoves Legal moves from next state
     */
    learn(
        state: string,
        action: string,
        reward: number,
        nextState: string,
        nextLegalMoves: Move[]
    ): void {
        // Current Q-value
        const currentQ = this.getQValue(state, action);

        // Maximum Q-value for next state
        const maxNextQ = this.getMaxQValue(nextState, nextLegalMoves);

        // Q-learning update
        // Q(s,a) ← Q(s,a) + α[r + γ·max_a' Q(s',a') - Q(s,a)]
        const newQ = currentQ + this.alpha * (reward + this.gamma * maxNextQ - currentQ);

        // Update Q-table
        this.setQValue(state, action, newQ);
        this.totalUpdates++;
    }

    /**
     * Update Q-value for terminal state (game over)
     * @param state Terminal state key
     * @param action Action that led to terminal state
     * @param reward Final reward
     */
    learnTerminal(state: string, action: string, reward: number): void {
        const currentQ = this.getQValue(state, action);
        // For terminal states, there is no next state, so maxNextQ = 0
        const newQ = currentQ + this.alpha * (reward - currentQ);
        this.setQValue(state, action, newQ);
        this.totalUpdates++;
    }

    /**
     * Decay epsilon (reduce exploration over time)
     */
    decayEpsilon(): void {
        this.epsilon = Math.max(this.epsilonMin, this.epsilon * this.epsilonDecay);
    }

    /**
     * Get current epsilon value
     * @returns Current exploration rate
     */
    getEpsilon(): number {
        return this.epsilon;
    }

    /**
     * Get Q-table size (number of unique states seen)
     * @returns Number of states in Q-table
     */
    getQTableSize(): number {
        return this.qTable.size;
    }

    /**
     * Get total number of state-action pairs
     * @returns Total number of Q-values stored
     */
    getTotalQValues(): number {
        let total = 0;
        for (const actionMap of this.qTable.values()) {
            total += actionMap.size;
        }
        return total;
    }

    /**
     * Get total number of Q-value updates performed
     * @returns Update count
     */
    getTotalUpdates(): number {
        return this.totalUpdates;
    }

    /**
     * Get all Q-values for a specific state
     * @param state State key
     * @returns Map of action → Q-value
     */
    getStateQValues(state: string): Map<string, number> {
        return this.qTable.get(state) ?? new Map();
    }

    /**
     * Reset epsilon to initial value (for retraining)
     * @param epsilon New epsilon value
     */
    resetEpsilon(epsilon: number = 1.0): void {
        this.epsilon = epsilon;
    }

    /**
     * Get agent statistics
     * @returns Object with agent stats
     */
    getStats() {
        return {
            epsilon: this.epsilon,
            qTableSize: this.getQTableSize(),
            totalQValues: this.getTotalQValues(),
            totalUpdates: this.totalUpdates,
            alpha: this.alpha,
            gamma: this.gamma,
        };
    }

    /**
     * Export Q-table to JSON
     * @returns Serialized Q-table
     */
    exportQTable(): string {
        const data = {
            qTable: Array.from(this.qTable.entries()).map(([state, actionMap]) => ({
                state,
                actions: Array.from(actionMap.entries()).map(([action, qValue]) => ({
                    action,
                    qValue,
                })),
            })),
            params: {
                alpha: this.alpha,
                gamma: this.gamma,
                epsilon: this.epsilon,
                epsilonDecay: this.epsilonDecay,
                epsilonMin: this.epsilonMin,
            },
            stats: {
                totalUpdates: this.totalUpdates,
            },
        };

        return JSON.stringify(data, null, 2);
    }

    /**
     * Import Q-table from JSON
     * @param json Serialized Q-table
     */
    importQTable(json: string): void {
        const data = JSON.parse(json);

        // Clear existing Q-table
        this.qTable.clear();

        // Import Q-values
        for (const { state, actions } of data.qTable) {
            const actionMap = new Map<string, number>();
            for (const { action, qValue } of actions) {
                actionMap.set(action, qValue);
            }
            this.qTable.set(state, actionMap);
        }

        // Import parameters (optional)
        if (data.params) {
            this.alpha = data.params.alpha;
            this.gamma = data.params.gamma;
            this.epsilon = data.params.epsilon;
            this.epsilonDecay = data.params.epsilonDecay;
            this.epsilonMin = data.params.epsilonMin;
        }

        // Import stats (optional)
        if (data.stats) {
            this.totalUpdates = data.stats.totalUpdates;
        }
    }

    /**
     * Save Q-table to a file
     * @param filePath Path to save the Q-table (relative or absolute)
     * @param createDir Whether to create the directory if it doesn't exist (default: true)
     */
    saveToFile(filePath: string, createDir: boolean = true): void {
        try {
            // Ensure directory exists
            if (createDir) {
                const dir = path.dirname(filePath);
                if (!fs.existsSync(dir)) {
                    fs.mkdirSync(dir, { recursive: true });
                }
            }

            // Export Q-table to JSON
            const json = this.exportQTable();

            // Write to file
            fs.writeFileSync(filePath, json, 'utf-8');

            console.log(`💾 Q-table saved to: ${filePath}`);
            console.log(`   States: ${this.getQTableSize()}`);
            console.log(`   Q-values: ${this.getTotalQValues()}`);
        } catch (error) {
            console.error(`❌ Error saving Q-table to ${filePath}:`, error);
            throw error;
        }
    }

    /**
     * Load Q-table from a file
     * @param filePath Path to the saved Q-table file
     * @returns True if successfully loaded, false otherwise
     */
    loadFromFile(filePath: string): boolean {
        try {
            // Check if file exists
            if (!fs.existsSync(filePath)) {
                console.error(`❌ File not found: ${filePath}`);
                return false;
            }

            // Read file
            const json = fs.readFileSync(filePath, 'utf-8');

            // Import Q-table
            this.importQTable(json);

            console.log(`✅ Q-table loaded from: ${filePath}`);
            console.log(`   States: ${this.getQTableSize()}`);
            console.log(`   Q-values: ${this.getTotalQValues()}`);
            console.log(`   Epsilon: ${this.epsilon.toFixed(4)}`);

            return true;
        } catch (error) {
            console.error(`❌ Error loading Q-table from ${filePath}:`, error);
            return false;
        }
    }

    /**
     * Static method to create an agent from a saved file
     * @param filePath Path to the saved Q-table file
     * @returns New agent with loaded Q-table, or null if loading failed
     */
    static fromFile(filePath: string): QLearningAgent | null {
        const agent = new QLearningAgent();

        if (agent.loadFromFile(filePath)) {
            return agent;
        }

        return null;
    }
}
