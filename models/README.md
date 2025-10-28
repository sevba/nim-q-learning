# Trained Models Directory

This directory stores trained Q-learning agent models in JSON format.

## Files

- `agent1.json` - Trained agent 1 (default for demo)
- `agent2.json` - Trained agent 2

## Usage

### Training and Saving
Run the training script to generate new models:
```bash
npm run train
```

This will automatically save both trained agents to this directory.

### Loading in Demo
The demo (play.ts) will automatically load `agent1.json` when you choose option 1:
```bash
npm run play
```

### Manual Save/Load
You can programmatically save and load models:

```typescript
import { QLearningAgent } from './agent/QLearningAgent';

// Save a model
const agent = new QLearningAgent();
agent.saveToFile('models/my-agent.json');

// Load a model
const loadedAgent = QLearningAgent.fromFile('models/my-agent.json');

// Or load into existing agent
agent.loadFromFile('models/my-agent.json');
```

## File Format

Models are saved as JSON with the following structure:
```json
{
  "qTable": [
    {
      "state": "1-3-5-7",
      "actions": [
        { "action": "0-1", "qValue": 0.523 },
        { "action": "1-2", "qValue": -0.231 }
      ]
    }
  ],
  "params": {
    "alpha": 0.1,
    "gamma": 0.9,
    "epsilon": 0.01,
    "epsilonDecay": 0.9995,
    "epsilonMin": 0.01
  },
  "stats": {
    "totalUpdates": 125000
  }
}
```

## Notes

- Model files (*.json) are ignored by git
- Train first with `npm run train` before running the demo
- Models typically range from 100KB to 1MB depending on training duration
