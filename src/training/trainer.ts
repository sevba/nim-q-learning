import { NimGame, Move } from '../game/NimGame';
import { QLearningAgent } from '../agent/QLearningAgent';

/**
 * Represents a single turn in the game for learning purposes
 */
interface GameTurn {
    state: string;
    action: string;
    player: 0 | 1;
    nextState: string;
    nextLegalMoves: Move[];
    nextNimSum: number;  // Nim-sum after the move (for reward shaping)
    pilesRemaining: number;  // Number of non-empty piles after move
}

/**
 * Training statistics
 */
interface TrainingStats {
    totalGames: number;
    agent1Wins: number;
    agent2Wins: number;
    averageGameLength: number;
    finalEpsilon1: number;
    finalEpsilon2: number;
    finalQTableSize1: number;
    finalQTableSize2: number;
}

/**
 * Train two agents through self-play
 * @param agent1 First Q-learning agent
 * @param agent2 Second Q-learning agent
 * @param numGames Number of games to play
 * @param reportInterval How often to print progress (default: 1000 games)
 * @returns Training statistics
 */
export function trainAgents(
    agent1: QLearningAgent,
    agent2: QLearningAgent,
    numGames: number,
    reportInterval: number = 1000
): TrainingStats {
    console.log('\n🎮 Starting Training...\n');
    console.log(`Total games: ${numGames}`);
    console.log(`Report interval: ${reportInterval}\n`);

    let agent1Wins = 0;
    let agent2Wins = 0;
    let totalMoves = 0;

    const startTime = Date.now();

    for (let gameNum = 1; gameNum <= numGames; gameNum++) {
        // Play one game and learn from it
        // Alternate who starts: even games = agent1 starts, odd games = agent2 starts
        const result = playAndLearn(agent1, agent2, gameNum);

        // Update statistics
        if (result.winningAgent === 1) {
            agent1Wins++;
        } else {
            agent2Wins++;
        }
        totalMoves += result.moveCount;

        // Decay epsilon for both agents
        agent1.decayEpsilon();
        agent2.decayEpsilon();

        // Report progress
        if (gameNum % reportInterval === 0) {
            const elapsed = (Date.now() - startTime) / 1000;
            const gamesPerSecond = gameNum / elapsed;
            const avgGameLength = totalMoves / gameNum;

            console.log(`\n📊 Progress Report - Game ${gameNum}/${numGames}`);
            console.log('─'.repeat(60));
            console.log(`⏱️  Time: ${elapsed.toFixed(1)}s | Speed: ${gamesPerSecond.toFixed(0)} games/s`);
            console.log(`🏆 Agent 1 wins: ${agent1Wins} (${((agent1Wins / gameNum) * 100).toFixed(1)}%)`);
            console.log(`🏆 Agent 2 wins: ${agent2Wins} (${((agent2Wins / gameNum) * 100).toFixed(1)}%)`);
            console.log(`📈 Avg game length: ${avgGameLength.toFixed(1)} moves`);
            console.log(`🎲 Epsilon: Agent1=${agent1.getEpsilon().toFixed(4)} | Agent2=${agent2.getEpsilon().toFixed(4)}`);
            console.log(`🗂️  Q-table: Agent1=${agent1.getQTableSize()} states | Agent2=${agent2.getQTableSize()} states`);
            console.log(`🔄 Updates: Agent1=${agent1.getTotalUpdates()} | Agent2=${agent2.getTotalUpdates()}`);
        }
    }

    const totalTime = (Date.now() - startTime) / 1000;

    // Final report
    console.log('\n\n🎉 Training Complete!\n');
    console.log('═'.repeat(60));
    console.log(`⏱️  Total time: ${totalTime.toFixed(2)}s`);
    console.log(`⚡ Average speed: ${(numGames / totalTime).toFixed(0)} games/s`);
    console.log(`\n🏆 Final Results:`);
    console.log(`   Agent 1: ${agent1Wins} wins (${((agent1Wins / numGames) * 100).toFixed(1)}%)`);
    console.log(`   Agent 2: ${agent2Wins} wins (${((agent2Wins / numGames) * 100).toFixed(1)}%)`);
    console.log(`\n📈 Statistics:`);
    console.log(`   Average game length: ${(totalMoves / numGames).toFixed(1)} moves`);
    console.log(`   Agent 1 Q-table: ${agent1.getQTableSize()} states, ${agent1.getTotalQValues()} Q-values`);
    console.log(`   Agent 2 Q-table: ${agent2.getQTableSize()} states, ${agent2.getTotalQValues()} Q-values`);
    console.log(`   Final epsilon: Agent1=${agent1.getEpsilon().toFixed(4)}, Agent2=${agent2.getEpsilon().toFixed(4)}`);
    console.log('═'.repeat(60));

    return {
        totalGames: numGames,
        agent1Wins,
        agent2Wins,
        averageGameLength: totalMoves / numGames,
        finalEpsilon1: agent1.getEpsilon(),
        finalEpsilon2: agent2.getEpsilon(),
        finalQTableSize1: agent1.getQTableSize(),
        finalQTableSize2: agent2.getQTableSize(),
    };
}

/**
 * Play a single game and update Q-values for both agents
 * @param agent1 First agent
 * @param agent2 Second agent
 * @param gameNumber Game number (used to alternate starting player)
 * @returns Game result with which agent won (1 or 2) and move count
 */
function playAndLearn(
    agent1: QLearningAgent,
    agent2: QLearningAgent,
    gameNumber: number
): { winningAgent: 1 | 2; moveCount: number } {
    const game = new NimGame();

    // Alternate who starts: even games = agent1 (player 0), odd games = agent2 (player 0)
    // This ensures both agents get equal experience from both starting positions
    const agent1StartsFirst = gameNumber % 2 === 0;
    const agents = agent1StartsFirst ? [agent1, agent2] : [agent2, agent1];

    const history: GameTurn[] = [];

    // Play the game
    while (!game.isGameOver()) {
        const currentPlayer = game.getCurrentPlayer();
        const agent = agents[currentPlayer];

        // Record state before move
        const stateBefore = game.getStateKey();

        // Agent chooses and makes move
        const move = agent.chooseAction(game);
        const actionKey = NimGame.moveToString(move);

        game.makeMove(move);

        // Record state after move
        const stateAfter = game.getStateKey();
        const nextLegalMoves = game.isGameOver() ? [] : game.getLegalMoves();
        const nextNimSum = game.getNimSum();
        const pilesRemaining = game.getPiles().filter(p => p > 0).length;

        // Store turn information for learning
        history.push({
            state: stateBefore,
            action: actionKey,
            player: currentPlayer,
            nextState: stateAfter,
            nextLegalMoves,
            nextNimSum,
            pilesRemaining,
        });
    }

    // Determine winner and loser
    const winner = game.getWinner()!;
    const loser = winner === 0 ? 1 : 0;

    // Learn from the game (backwards through history)
    // This allows proper credit assignment
    for (let i = history.length - 1; i >= 0; i--) {
        const turn = history[i];
        const agent = agents[turn.player];

        // Determine reward for this turn
        let reward = 0;

        if (i === history.length - 1) {
            // Last move: player who made it loses (misère rule)
            reward = turn.player === loser ? -1 : 0;
        } else if (i === history.length - 2) {
            // Second-to-last move: player who made it wins
            reward = turn.player === winner ? 1 : 0;
        } else {
            // Intermediate moves: reward shaping based on Nim-sum strategy
            // In standard Nim, leaving opponent with Nim-sum = 0 is a winning move
            // In Misère Nim, same strategy applies except in endgame (all piles <= 1)

            // Check if we're in mid-game (at least one pile has > 1 stones)
            const piles = turn.nextState.split('-').map(Number);
            const maxPile = Math.max(...piles);

            if (maxPile > 1) {
                // Mid-game: standard Nim strategy applies
                if (turn.nextNimSum === 0) {
                    // Good move! Left opponent in losing position
                    reward = 0.5;
                } else {
                    // Suboptimal move - left opponent in winning position
                    reward = 0;
                }
            } else {
                // Endgame (all piles <= 1): Misère strategy differs
                // Count piles with 1 stone
                const onesCount = piles.filter(p => p === 1).length;

                // In Misère endgame, want to leave opponent with odd number of 1s
                if (onesCount % 2 === 1) {
                    reward = 0.5;  // Good endgame position
                } else {
                    reward = 0;
                }
            }
        }

        // Update Q-value
        if (turn.nextLegalMoves.length === 0) {
            // Terminal state
            agent.learnTerminal(turn.state, turn.action, reward);
        } else {
            // Non-terminal state
            agent.learn(turn.state, turn.action, reward, turn.nextState, turn.nextLegalMoves);
        }
    }

    // Determine which actual agent won (not just player position)
    // Since agents array may be swapped, we need to check which agent is at winner position
    const winningAgent = agents[winner] === agent1 ? 1 : 2;

    return {
        winningAgent,
        moveCount: history.length,
    };
}

/**
 * Main training entry point
 */
async function main() {
    console.log('\n╔════════════════════════════════════════════════════════════╗');
    console.log('║         Nim Misère Q-Learning Training System            ║');
    console.log('╚════════════════════════════════════════════════════════════╝\n');

    // Create two agents
    console.log('🤖 Initializing agents...');

    // Training parameters optimized for reward shaping
    const alpha = 0.05;      // Learning rate (lower for stability with reward shaping)
    const gamma = 0.99;      // Discount factor (higher for long-term strategy)
    const epsilon = 1.0;     // Initial exploration rate
    const epsilonDecay = 0.99995;  // Epsilon decay (slower for better exploration)
    const epsilonMin = 0.05;       // Minimum epsilon (maintains 5% exploration)

    const agent1 = new QLearningAgent(alpha, gamma, epsilon, epsilonDecay, epsilonMin);
    const agent2 = new QLearningAgent(alpha, gamma, epsilon, epsilonDecay, epsilonMin);

    console.log('✅ Agents created with parameters:');
    console.log(`   Learning rate (α): ${alpha}`);
    console.log(`   Discount factor (γ): ${gamma}`);
    console.log(`   Initial exploration (ε): ${epsilon}`);
    console.log(`   Epsilon decay: ${epsilonDecay}`);
    console.log(`   Min epsilon: ${epsilonMin}`);
    console.log(`   🎯 Reward Shaping: ENABLED (Nim-sum based)\n`);

    // Training configuration
    const numGames = 5000000;
    const reportInterval = 500000;

    // Train agents
    const stats = trainAgents(agent1, agent2, numGames, reportInterval);

    // Save trained agents
    console.log('\n💾 Saving trained agents...');

    // Save both agents
    agent1.saveToFile('models/agent1.json');
    agent2.saveToFile('models/agent2.json');

    console.log('\n✅ Training complete! You can now play against the trained agents.');
    console.log('   Run: npm run play\n');

    // Display sample Q-values for analysis
    console.log('\n🔍 Sample Q-values from Agent 1:');
    const sampleStates = ['1-3-5-7', '1-3-5-0', '1-3-0-0', '1-0-0-0'];
    for (const state of sampleStates) {
        const qValues = agent1.getStateQValues(state);
        if (qValues.size > 0) {
            console.log(`\n   State [${state}]:`);
            const sortedQValues = Array.from(qValues.entries())
                .sort((a, b) => b[1] - a[1])
                .slice(0, 3); // Show top 3 actions

            sortedQValues.forEach(([action, value]) => {
                const move = NimGame.stringToMove(action);
                console.log(`      Action (pile ${move.pileIndex}, remove ${move.count}): Q=${value.toFixed(4)}`);
            });
        }
    }

    console.log('\n');
}

// Run training if this file is executed directly
if (require.main === module) {
    main().catch(console.error);
}
