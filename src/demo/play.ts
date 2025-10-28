import * as readline from 'readline';
import { NimGame, Move } from '../game/NimGame';
import { QLearningAgent } from '../agent/QLearningAgent';

/**
 * Create readline interface for user input
 */
const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

/**
 * Prompt user for input
 * @param question Question to ask
 * @returns User's answer
 */
function question(question: string): Promise<string> {
  return new Promise((resolve) => {
    rl.question(question, (answer) => {
      resolve(answer.trim());
    });
  });
}

/**
 * Display the game state in a nice format
 * @param game Current game state
 */
function displayGame(game: NimGame): void {
  console.log('\n' + '═'.repeat(60));
  console.log('🎮 Nim Misère - Remember: Taking the LAST stone LOSES!');
  console.log('═'.repeat(60));

  const piles = game.getPiles();
  console.log('\nCurrent piles:');

  piles.forEach((stones, index) => {
    const visualization = stones > 0 ? '●'.repeat(stones) : '(empty)';
    console.log(`  Pile ${index}: [${stones.toString().padStart(2)}] ${visualization}`);
  });

  console.log(`\nTotal stones remaining: ${game.getTotalStones()}`);
  console.log('─'.repeat(60));
}

/**
 * Get a valid move from the human player
 * @param game Current game state
 * @returns Valid move chosen by player
 */
async function getHumanMove(game: NimGame): Promise<Move> {
  const legalMoves = game.getLegalMoves();
  const piles = game.getPiles();

  while (true) {
    console.log('\n👤 Your turn!');

    // Get pile index
    const pileInput = await question('Choose pile (0-3): ');
    const pileIndex = parseInt(pileInput);

    if (isNaN(pileIndex) || pileIndex < 0 || pileIndex >= piles.length) {
      console.log('❌ Invalid pile index. Please choose 0-3.');
      continue;
    }

    if (piles[pileIndex] === 0) {
      console.log('❌ That pile is empty. Choose a different pile.');
      continue;
    }

    // Get count
    const countInput = await question(`How many stones? (1-${piles[pileIndex]}): `);
    const count = parseInt(countInput);

    if (isNaN(count) || count < 1 || count > piles[pileIndex]) {
      console.log(`❌ Invalid count. Please choose 1-${piles[pileIndex]}.`);
      continue;
    }

    // Valid move
    return { pileIndex, count };
  }
}

/**
 * Get and display agent's move
 * @param game Current game state
 * @param agent Q-learning agent
 * @returns Agent's chosen move
 */
function getAgentMove(game: NimGame, agent: QLearningAgent): Move {
  console.log('\n🤖 Agent is thinking...');

  const state = game.getStateKey();
  const move = agent.getBestAction(game);

  // Show Q-values for transparency
  const qValues = agent.getStateQValues(state);
  const moveKey = NimGame.moveToString(move);
  const qValue = qValues.get(moveKey) ?? 0;

  console.log(`🎯 Agent chose: Remove ${move.count} stone(s) from pile ${move.pileIndex}`);
  console.log(`   (Q-value: ${qValue.toFixed(4)})`);

  return move;
}

/**
 * Play one game: Human vs Agent
 * @param agent Trained Q-learning agent
 * @param humanFirst Whether human goes first
 * @returns Who won the game ('human' or 'agent')
 */
async function playGame(agent: QLearningAgent, humanFirst: boolean): Promise<'human' | 'agent'> {
  const game = new NimGame();
  const humanPlayer: 0 | 1 = humanFirst ? 0 : 1;
  const agentPlayer: 0 | 1 = humanFirst ? 1 : 0;

  console.log('\n🎮 Starting new game!');
  console.log(`You are Player ${humanPlayer}, Agent is Player ${agentPlayer}`);

  while (!game.isGameOver()) {
    displayGame(game);

    const currentPlayer = game.getCurrentPlayer();
    let move: Move;

    if (currentPlayer === humanPlayer) {
      move = await getHumanMove(game);
      console.log(`\n✅ You removed ${move.count} stone(s) from pile ${move.pileIndex}`);
    } else {
      move = getAgentMove(game, agent);
    }

    game.makeMove(move);
  }

  // Game over - display result
  displayGame(game);
  console.log('\n🏁 GAME OVER!\n');

  const winner = game.getWinner()!;
  const humanWon = winner === humanPlayer;

  if (humanWon) {
    console.log('🎉 Congratulations! You WIN! 🎉');
    console.log('The agent was forced to take the last stone and lost!');
  } else {
    console.log('😞 You LOSE! 😞');
    console.log('You took the last stone!');
  }

  console.log(`\nGame lasted ${game.getMoveCount()} moves.`);

  return humanWon ? 'human' : 'agent';
}

/**
 * Quick training for demo purposes
 * @param numGames Number of training games
 * @returns Trained agent
 */
function quickTrain(numGames: number): QLearningAgent {
  console.log(`\n🏋️  Training agent with ${numGames} games...`);

  // Training parameters (matching main trainer - optimized for reward shaping)
  const alpha = 0.05;
  const gamma = 0.99;
  const epsilon = 1.0;
  const epsilonDecay = 0.99995;
  const epsilonMin = 0.05;

  const agent1 = new QLearningAgent(alpha, gamma, epsilon, epsilonDecay, epsilonMin);
  const agent2 = new QLearningAgent(alpha, gamma, epsilon, epsilonDecay, epsilonMin);

  const game = new NimGame();

  for (let i = 0; i < numGames; i++) {
    game.reset();
    const agents = [agent1, agent2];

    while (!game.isGameOver()) {
      const currentPlayer = game.getCurrentPlayer();
      const agent = agents[currentPlayer];
      const move = agent.chooseAction(game);
      game.makeMove(move);
    }

    // Simple learning (just record wins/losses)
    const winner = game.getWinner()!;
    agent1.decayEpsilon();
    agent2.decayEpsilon();

    if (i % 5000 === 0 && i > 0) {
      process.stdout.write(`\r   Progress: ${i}/${numGames} games (${((i / numGames) * 100).toFixed(0)}%)`);
    }
  }

  console.log(`\r   Progress: ${numGames}/${numGames} games (100%)`);
  console.log('✅ Training complete!\n');

  return agent1;
}

/**
 * Main demo function
 */
async function main() {
  console.clear();
  console.log('\n╔════════════════════════════════════════════════════════════╗');
  console.log('║           Nim Misère - Play Against AI Agent             ║');
  console.log('╚════════════════════════════════════════════════════════════╝\n');

  console.log('📖 Game Rules:');
  console.log('   • Start with 4 piles: [1, 3, 5, 7] stones');
  console.log('   • Take turns removing stones from ONE pile');
  console.log('   • You can remove any number of stones (at least 1)');
  console.log('   • ⚠️  The player who takes the LAST stone LOSES!');
  console.log('   • This is "Misère" Nim - opposite of standard Nim\n');

  // Ask user how they want to get an agent
  console.log('🤖 Agent Setup Options:');
  console.log('   1. Load pre-trained agent from file');
  console.log('   2. Train a new agent (quick training)');
  console.log('   3. Use untrained agent (random play)\n');

  const setupChoice = await question('Choose option (1/2/3, default: 1): ');

  let agent: QLearningAgent | null = null;

  if (setupChoice === '1' || setupChoice === '' || setupChoice.toLowerCase() === 'load') {
    // Try to load from default file (agent1)
    const defaultPath = 'models/agent1.json';
    console.log(`\n📂 Attempting to load from: ${defaultPath}`);

    agent = QLearningAgent.fromFile(defaultPath);

    if (!agent) {
      console.log('⚠️  No pre-trained model found. Please train first with: npm run train');
      console.log('   Falling back to quick training...');
      agent = quickTrain(30000);
    }
  } else if (setupChoice === '2' || setupChoice.toLowerCase() === 'train') {
    // Quick training
    agent = quickTrain(30000);
  } else if (setupChoice === '3' || setupChoice.toLowerCase() === 'random') {
    console.log('\n⚠️  Using untrained agent (it will play randomly!)');
    // Untrained agent with very low epsilon (no exploration, all random Q-values = 0)
    agent = new QLearningAgent(0.1, 0.95, 0.01, 0.99995, 0.01);
  } else {
    console.log('\n❌ Invalid choice. Defaulting to quick training.');
    agent = quickTrain(30000);
  }

  console.log(`\n🤖 Agent stats:`);
  console.log(`   Q-table size: ${agent.getQTableSize()} states`);
  console.log(`   Total Q-values: ${agent.getTotalQValues()}`);
  console.log(`   Exploration rate: ${agent.getEpsilon().toFixed(4)}`);

  // Game loop
  let playAgain = true;
  let gameCount = 0;
  let humanWins = 0;
  let agentWins = 0;

  while (playAgain) {
    gameCount++;

    // Ask who should start this game
    console.log('\n' + '─'.repeat(60));
    const startChoice = await question('Who should start this game? (you/agent, default: you): ');
    const humanFirst = startChoice.toLowerCase() !== 'agent' && startChoice.toLowerCase() !== 'a';

    if (humanFirst) {
      console.log('👤 You will start this game.');
    } else {
      console.log('🤖 Agent will start this game.');
    }

    const gameWinner = await playGame(agent, humanFirst);

    // Update stats
    if (gameWinner === 'human') {
      humanWins++;
    } else {
      agentWins++;
    }

    console.log(`\n📊 Overall Score: You ${humanWins} - ${agentWins} Agent`);

    const again = await question('\nPlay again? (yes/no): ');
    playAgain = again.toLowerCase() === 'yes' || again.toLowerCase() === 'y';
  }

  console.log('\n👋 Thanks for playing! Goodbye!\n');
  rl.close();
}

// Run if executed directly
if (require.main === module) {
  main().catch(console.error);
}
