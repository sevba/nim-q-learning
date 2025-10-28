# Nim Misère Q-Learning Agent

## Project Overview
A reinforcement learning agent that learns to play Nim Misère (reverse Nim) through self-play using Q-Learning algorithm. Built in TypeScript with no external ML libraries.

## Game Rules: Nim Misère
- Start with 4 piles of stones: [1, 3, 5, 7]
- Players alternate turns
- On each turn, remove any number of stones (≥1) from a single pile
- **The player who takes the LAST stone LOSES** (misère variant)

## Architecture

### Core Components

```
nim-q-learning/
├── src/
│   ├── game/
│   │   └── NimGame.ts          # Game state and rules
│   ├── agent/
│   │   └── QLearningAgent.ts   # Q-learning implementation
│   ├── training/
│   │   └── trainer.ts          # Self-play training loop
│   └── demo/
│       └── play.ts             # Human vs Agent demo
├── tsconfig.json
├── package.json
└── CLAUDE.md
```

## Implementation Plan

### 1. NimGame Class (`src/game/NimGame.ts`)

**State Representation:**
- `piles: number[]` - Current state of stone piles
- `currentPlayer: 0 | 1` - Whose turn it is

**Key Methods:**
- `constructor(piles?: number[])` - Initialize with default [1,3,5,7] or custom piles
- `getLegalMoves(): Move[]` - Returns all valid moves from current state
- `makeMove(move: Move): void` - Execute a move
- `isGameOver(): boolean` - Check if game has ended
- `getWinner(): 0 | 1 | null` - Determine winner (player who did NOT take last stone)
- `clone(): NimGame` - Deep copy for simulation
- `getStateKey(): string` - Convert state to unique string for Q-table lookup
- `reset(): void` - Reset game to initial state

**Move Interface:**
```typescript
interface Move {
  pileIndex: number;  // Which pile to take from (0-3)
  count: number;      // How many stones to take (1 to piles[pileIndex])
}
```

**State Key Format:**
- String representation: `"1-3-5-7"` (pile sizes joined by hyphen)
- Used as key in Q-table Map

### 2. QLearningAgent Class (`src/agent/QLearningAgent.ts`)

**Q-Learning Parameters:**
- `alpha (α) = 0.1` - Learning rate
- `gamma (γ) = 0.9` - Discount factor
- `epsilon (ε) = 1.0` - Exploration rate (starts at 100%)
- `epsilonDecay = 0.9995` - Decay rate per game
- `epsilonMin = 0.01` - Minimum exploration rate

**Data Structures:**
- `qTable: Map<string, Map<string, number>>` - Q-values for state-action pairs
  - Outer key: state (e.g., "1-3-5-7")
  - Inner key: action (e.g., "0-1" for pile 0, remove 1 stone)
  - Value: Q-value (expected reward)

**Key Methods:**
- `constructor(alpha, gamma, epsilon, epsilonDecay, epsilonMin)`
- `getQValue(state: string, action: string): number` - Retrieve Q-value (default 0)
- `setQValue(state: string, action: string, value: number): void` - Update Q-value
- `chooseAction(game: NimGame): Move` - Epsilon-greedy action selection
- `learn(state: string, action: string, reward: number, nextState: string, legalMoves: Move[]): void`
- `decayEpsilon(): void` - Reduce exploration rate

**Q-Learning Update Formula:**
```
Q(s,a) ← Q(s,a) + α[r + γ·max_a' Q(s',a') - Q(s,a)]

where:
  s = current state
  a = action taken
  r = reward received
  s' = next state
  a' = possible actions from s'
  α = learning rate
  γ = discount factor
```

**Reward Structure:**
- Win: +1
- Loss: -1
- Intermediate moves: 0 (neutral)

**Action Selection (Epsilon-Greedy):**
```
With probability ε: Choose random legal move (exploration)
With probability (1-ε): Choose move with highest Q-value (exploitation)
```

### 3. Training Loop (`src/training/trainer.ts`)

**Training Process:**
```typescript
function trainAgents(
  agent1: QLearningAgent,
  agent2: QLearningAgent,
  numGames: number
): TrainingStats
```

**Self-Play Algorithm:**
1. Initialize two agents (or use same agent playing both sides)
2. For each game:
   - Reset game state
   - Alternate turns between agents
   - Track state-action pairs for each agent
   - When game ends:
     - Assign rewards: winner (+1), loser (-1)
     - Perform Q-learning updates for both agents (backwards through game)
   - Decay epsilon for both agents
3. Track statistics (win rates, games played, etc.)

**Learning Through History:**
- Store each turn as: `{state, action, player}`
- After game ends, update Q-values in reverse order
- This allows credit assignment to earlier moves

**Statistics Tracking:**
- Total games played
- Win rate for each agent
- Average game length
- Q-table size growth
- Epsilon decay progress

**Console Output:**
```
Training Progress:
Game 1000/10000 | Agent1 Wins: 523 (52.3%) | Agent2 Wins: 477 (47.7%)
Epsilon: 0.823 | Q-table size: 1247 states | Avg game length: 8.3 moves
```

### 4. Demo Mode (`src/demo/play.ts`)

**Human vs Agent Gameplay:**
- Display current game state (piles)
- Prompt human for move (pile index and count)
- Show agent's move with brief explanation
- Determine winner and display result

**Interface:**
```
=== Nim Misère ===
Current piles: [1, 3, 5, 7]

Your turn!
Choose pile (0-3): 3
How many stones? (1-7): 3

You removed 3 stones from pile 3.
New state: [1, 3, 5, 4]

Agent's turn...
Agent removed 2 stones from pile 2.
New state: [1, 3, 3, 4]

Your turn!
...
```

## Implementation Strategy

### Phase 1: Core Game Logic
1. Create `NimGame` class with all game rules
2. Test game mechanics manually
3. Verify legal move generation and win conditions

### Phase 2: Q-Learning Agent
1. Implement basic Q-table structure
2. Add epsilon-greedy action selection
3. Implement Q-learning update formula
4. Test agent against random player

### Phase 3: Training System
1. Build self-play training loop
2. Add statistics tracking
3. Implement console visualization
4. Train for increasing game counts (1K, 10K, 100K)

### Phase 4: Demo & Validation
1. Create human vs agent interface
2. Validate agent has learned optimal strategies
3. Test edge cases and performance

## Expected Learning Outcomes

After training, the agent should learn:
1. **Nim-Sum Strategy**: Optimal play involves XOR of pile sizes
2. **Endgame Tactics**: Leave opponent with specific losing positions
3. **Misère-Specific Rules**: Different from standard Nim (take last stone loses)

## Technical Decisions

### Why Map for Q-Table?
- Dynamic size (grows as states are explored)
- Fast lookup O(1)
- Easy serialization for saving/loading models
- No need for fixed-size array

### Why String State Keys?
- Simple and readable: "1-3-5-7"
- Easy to hash and compare
- Compact representation
- Human-debuggable

### Why Two Agents in Training?
- Allows asymmetric learning (different strategies)
- More realistic training environment
- Can compare agent performance
- Option to have one agent as benchmark

## Performance Expectations

- **Training Speed**: ~10,000 games/second (TypeScript)
- **Convergence**: Optimal play around 50,000-100,000 games
- **Q-Table Size**: ~2,000-5,000 unique states
- **Win Rate**: Should stabilize around 50% in self-play

## Next Steps

1. ✅ Create project structure
2. ✅ Set up TypeScript configuration
3. → Implement `NimGame` class
4. → Implement `QLearningAgent` class
5. → Build training loop
6. → Create demo mode
7. → Train and validate agent performance

## Future Enhancements

- Save/load trained models (JSON serialization)
- Different pile configurations
- Visualize Q-values for debugging
- Web-based UI with React
- Compare against minimax algorithm
- Tournament mode (multiple agents competing)
