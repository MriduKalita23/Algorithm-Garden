# 🌱 Algorithm Garden

A browser-based, living visualization of self-balancing binary search trees — where data structures grow like organisms, sound like music, and evolve like life.


---

## What it does

Algorithm Garden lets you **plant nodes into a tree** and watch the data structure think — comparing, traversing, rotating, and rebalancing itself in real time, synchronized with generative audio feedback. Each algorithmic operation is a distinct event that lights up the canvas and plays a different synth sound.

Two tree types are supported, switchable on the fly:

- **AVL Tree** — height-balanced via LL, RR, LR, and RL rotations
- **Red-Black Tree** — color-balanced via recoloring and structural rotations

Beyond pure visualization, Algorithm Garden includes a **Gene Lab**: a system that encodes tree structure into a genome vector, scores trees on simulated performance metrics, and uses a small from-scratch neural network to predict the performance of crossbred offspring trees — which can then be grown on the canvas.

---

## Features

### Core Visualization
- Real-time animated canvas rendering with smooth node transitions and glow effects
- Color-coded operation events: insert (green), compare (gold), traverse (blue), rotate (red), recolor (magenta)
- Level-order layout algorithm that keeps the tree visually balanced at every step
- Particle effects on rotations and rebalancing events
- Full-window responsive canvas

### Audio Engine
- Web Audio API synthesizer — no audio files, all sounds generated procedurally
- Each operation type has a unique synth voice: rising sine for insert, short blip for compare, soft click for traverse, deep thud for rotate, shimmer for recolor
- Audio unlocks on first user interaction (browser policy compliance)
- Global mute toggle

### Gene Lab (ML Layer)
- **Genome encoding** — trees are serialized into a 16-dimensional float vector capturing height, balance factor distribution, node count, rotation history, and color ratios
- **Performance simulation** — insert cost, search cost, and memory usage are analytically estimated from tree shape
- **Neural network** — a 3-layer feedforward net (16 → 32 → 16 → 3) with Xavier initialization, ReLU activations, and gradient descent, trained on-the-fly as you save genomes
- **Crossbreeding** — select two saved genomes, blend them with ±5% random mutation, and get a fitness-scored offspring prediction; grow the offspring as an actual tree

### Controls
| Action | How |
|---|---|
| Insert a node | Type a value (1–100) and click **Plant Node** or press Enter |
| Random insert | **🎲 Random** button |
| Clear tree | **🗑️ Clear** button |
| Switch tree type | **AVL Mode / Red-Black Mode** toggle |
| Toggle audio | **🔊 Sound** button |
| Save a genome | **🧬 Save Genome** (snapshots current tree) |
| Crossbreed | Select two genome cards in the Gene Lab → **🔥 Crossbreed** |
| Grow offspring | After crossbreeding → **🌱 Grow This Tree** |

---

## Architecture

```
algorithm-garden/
├── index.html                  # Single-page app shell + all CSS
├── server.js                   # Minimal static file server (Node.js)
├── package.json
└── src/
    ├── app.js                  # AlgorithmGarden — main controller
    ├── core/
    │   ├── BSTNode.js          # BST node with UUID, height field
    │   ├── EventEmitter.js     # Lightweight pub/sub for operation events
    │   ├── InstrumentedBST.js  # Base BST with event emission on every operation
    │   ├── InstrumentedAVL.js  # AVL tree extending BST (4-case rotation)
    │   ├── InstrumentedRedBlack.js  # Red-Black tree with fix-insert and recoloring
    │   └── RBNode.js           # RB node with color and parent pointer
    ├── visual/
    │   └── TreeVisualizer.js   # Canvas renderer, layout engine, particle system
    ├── audio/
    │   └── GardenAudio.js      # Web Audio API synth engine
    └── ml/
        ├── GeneLab.js          # Genome save/load, crossbreeding, training orchestration
        ├── GenomeEncoder.js    # Tree → float[16] encoding
        ├── PerformanceSimulator.js  # Analytical cost estimation
        └── NeuralNetwork.js    # From-scratch 3-layer MLP with backprop
```

### Event-Driven Design

The trees don't talk to the visualizer directly. Instead, every algorithmic decision — a comparison, a traversal step, a rotation — emits a named event via `EventEmitter`. `AlgorithmGarden` collects these events after each insert and replays them with `setTimeout` delays (200ms apart), so the canvas and audio animate each step in sequence rather than showing only the final state.

```
tree.insert(value)
  → emitter.emit('compare', ...)
  → emitter.emit('traverse', ...)
  → emitter.emit('rotate', ...)
  → emitter.emit('insert', ...)

app.processEvents(events)
  → setTimeout × N  →  visualizer.onCompare / onRotate / addNode
                    →  audio.playCompare / playRotate / playInsert
```

---

## Getting Started

### Option 1 — Open directly (no server needed for most browsers)

```bash
unzip algorithm-garden.zip
open algorithm-garden/index.html
```

> Note: Some browsers block ES module imports from `file://`. If nothing loads, use Option 2.

### Option 2 — Local server

```bash
cd algorithm-garden
node server.js
# Open http://localhost:3000
```

No npm install required — zero external dependencies.

---

## Running Tests

```bash
node src/test.js
```

Tests exercise BST insert, AVL rotation correctness, and RB tree color invariants from the command line (no browser needed).

---

## Technical Notes

**AVL rotations** — All four cases (LL, RR, LR, RL) are fully implemented. Balance factor is recalculated bottom-up on every insert path. Each rotation emits a `rotate` event before restructuring, so the visualizer can highlight the pivot before the layout updates.

**Red-Black fix-insert** — The standard 3-case fix (uncle red → recolor propagate; uncle black triangle → rotate into line; uncle black line → rotate root) runs iteratively up the tree with parent pointers. Each recoloring step emits a `recolor` event with a list of affected node IDs and their new colors.

**Neural network** — The network is intentionally tiny (< 10k parameters). It uses only output-layer gradient descent (not full backprop through all layers) as a deliberate simplification — the point is to demonstrate the concept of learned fitness prediction, not to achieve high accuracy. The network auto-trains once 10 or more genomes have been saved.

**Canvas layout** — `syncFromTree` does a full level-order traversal after every insert to recompute target positions for all nodes. Nodes lerp toward their targets each frame, giving smooth repositioning after rotations change the tree's shape.

---

## Possible Extensions

- Deletion with animated restructuring
- Search / find operation with path highlighting
- B-Tree or Splay Tree modes
- Export tree snapshot as SVG
- Full backpropagation through all layers in the neural net
- Genome persistence via localStorage

---
