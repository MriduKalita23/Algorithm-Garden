import EventEmitter from './core/EventEmitter.js';
import InstrumentedBST from './core/InstrumentedBST.js';
import InstrumentedAVL from './core/InstrumentedAVL.js';
import InstrumentedRedBlack from './core/InstrumentedRedBlack.js';
import TreeVisualizer from './visual/TreeVisualizer.js';
import GardenAudio from './audio/GardenAudio.js';
import GeneLab from './ml/GeneLab.js';

class AlgorithmGarden {
    constructor() {
        this.visualizer = new TreeVisualizer('garden');
        this.audio = new GardenAudio();
        this.geneLab = new GeneLab();
        this.useAVL = true;
        this.selectedGenomes = [];
        this.resetTree();
        this.setupControls();
    }

    resetTree() {
        this.emitter = new EventEmitter();
        if (this.useAVL) {
            this.tree = new InstrumentedAVL(this.emitter);
        } else {
            this.tree = new InstrumentedRedBlack(this.emitter);
        }
        this.visualizer.clear();
    }

    setupControls() {
        const insertBtn = document.getElementById('insertBtn');
        const randomBtn = document.getElementById('randomBtn');
        const clearBtn = document.getElementById('clearBtn');
        const muteBtn = document.getElementById('muteBtn');
        const treeToggle = document.getElementById('treeToggle');
        const saveGenomeBtn = document.getElementById('saveGenomeBtn');
        const breedBtn = document.getElementById('breedBtn');
        const valueInput = document.getElementById('valueInput');
        const treeTypeLabel = document.getElementById('treeType');

        document.addEventListener('click', () => {
            this.audio.init();
        }, { once: true });

        insertBtn.addEventListener('click', () => {
            const value = parseInt(valueInput.value);
            if (isNaN(value)) return;
            this.plantNode(value);
            valueInput.value = '';
            valueInput.focus();
        });

        valueInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') insertBtn.click();
        });

        randomBtn.addEventListener('click', () => {
            this.plantNode(Math.floor(Math.random() * 100) + 1);
        });

        clearBtn.addEventListener('click', () => {
            this.resetTree();
            this.visualizer.setLastEvent('Cleared');
        });

        muteBtn.addEventListener('click', () => {
            const isMuted = this.audio.toggleMute();
            muteBtn.textContent = isMuted ? '🔇 Muted' : '🔊 Sound';
            muteBtn.style.background = isMuted ? '#ff4444' : '#2a2a3a';
        });

        treeToggle.addEventListener('click', () => {
            this.useAVL = !this.useAVL;
            treeToggle.textContent = this.useAVL ? 'AVL Mode' : 'Red-Black Mode';
            treeTypeLabel.textContent = this.useAVL ? 'AVL Tree' : 'Red-Black Tree';
            this.resetTree();
            this.visualizer.setLastEvent(`Switched to ${this.useAVL ? 'AVL' : 'Red-Black'}`);
        });

        saveGenomeBtn.addEventListener('click', () => {
            if (!this.tree.root) {
                this.visualizer.setLastEvent('No tree to save!');
                return;
            }
            const name = `Tree-${this.geneLab.getSavedGenomes().length + 1}`;
            const entry = this.geneLab.saveGenome(name, this.tree, this.useAVL ? 'AVL' : 'RB');
            this.renderGenomeList();
            this.visualizer.setLastEvent(`Genome saved: ${name}`);
            console.log(`[Genome] Saved ${name}`, entry.performance);
        });

        breedBtn.addEventListener('click', () => {
            if (this.selectedGenomes.length !== 2) return;
            const offspring = this.geneLab.crossbreed(this.selectedGenomes[0], this.selectedGenomes[1]);
            if (offspring) {
                this.renderOffspringPreview(offspring);
                this.visualizer.setLastEvent(`Offspring fitness: ${(offspring.fitness * 100).toFixed(1)}%`);
            }
        });
    }

    plantNode(value) {
        this.emitter.clear();
        this.tree.insert(value);
        const events = this.emitter.getEvents();
        this.processEvents(events, value);
    }

    processEvents(events, insertedValue) {
        events.forEach((event, index) => {
            setTimeout(() => {
                this.handleEvent(event);
            }, index * 200);
        });

        setTimeout(() => {
            this.visualizer.syncFromTree(this.tree.root);
            this.visualizer.setLastEvent(`Done: ${insertedValue}`);
        }, events.length * 200 + 100);
    }

    handleEvent(event) {
        switch (event.type) {
            case 'insert':
                const [parentId, nodeId] = event.nodes.length > 1 ? 
                    [event.nodes[0], event.nodes[1]] : [null, event.nodes[0]];
                this.visualizer.addNode(
                    nodeId,
                    event.metadata.value,
                    parentId,
                    event.metadata.depth || 0,
                    event.metadata.direction
                );
                this.audio.playInsert();
                this.visualizer.setLastEvent(`Insert ${event.metadata.value}`);
                break;

            case 'compare':
                this.visualizer.onCompare(event.nodes[0]);
                this.audio.playCompare();
                this.visualizer.setLastEvent(`Compare ${event.metadata.targetValue}`);
                break;

            case 'traverse':
                this.visualizer.onTraverse(event.nodes[0], event.metadata.direction);
                this.audio.playTraverse();
                this.visualizer.setLastEvent(`Go ${event.metadata.direction}`);
                break;

            case 'rotate':
                const [pivotId, newRootId] = event.nodes;
                this.visualizer.onRotate(pivotId, newRootId);
                this.audio.playRotate();
                this.visualizer.setLastEvent(`ROTATE ${event.metadata.rotationType}!`);
                break;

            case 'recolor':
                this.visualizer.onRecolor(event.metadata.recolors);
                this.audio.playRecolor();
                this.visualizer.setLastEvent('Recoloring...');
                break;

            case 'rebalance':
                this.visualizer.setLastEvent('Rebalancing...');
                break;

            case 'search_hit':
                this.visualizer.onCompare(event.nodes[0]);
                this.visualizer.setLastEvent(`Found ${event.metadata.value}!`);
                break;
        }
    }

    renderGenomeList() {
        const list = document.getElementById('genomeList');
        const genomes = this.geneLab.getSavedGenomes();
        
        list.innerHTML = genomes.map(g => `
            <div class="genome-card ${this.selectedGenomes.includes(g.id) ? 'selected' : ''}" 
                 data-id="${g.id}">
                <div class="genome-name">${g.name} (${g.treeType})</div>
                <div class="genome-stats">
                    Nodes: ${g.snapshot.length} | 
                    Insert: ${(g.performance.insertCost * 100).toFixed(0)}% | 
                    Search: ${(g.performance.searchCost * 100).toFixed(0)}%
                </div>
                <div class="genome-fitness">
                    Memory: ${(g.performance.memoryUsage * 100).toFixed(0)}%
                </div>
            </div>
        `).join('');

        // Add click handlers
        list.querySelectorAll('.genome-card').forEach(card => {
            card.addEventListener('click', () => {
                const id = card.dataset.id;
                if (this.selectedGenomes.includes(id)) {
                    this.selectedGenomes = this.selectedGenomes.filter(gid => gid !== id);
                } else if (this.selectedGenomes.length < 2) {
                    this.selectedGenomes.push(id);
                } else {
                    // Replace oldest selection
                    this.selectedGenomes.shift();
                    this.selectedGenomes.push(id);
                }
                this.renderGenomeList();
                document.getElementById('breedBtn').style.display = 
                    this.selectedGenomes.length === 2 ? 'block' : 'none';
            });
        });
    }

    renderOffspringPreview(offspring) {
        const preview = document.getElementById('offspringPreview');
        preview.innerHTML = `
            <div class="offspring-preview">
                <h3>🔥 Offspring Prediction</h3>
                <div>Insert Cost: ${(offspring.predictedInsert * 100).toFixed(1)}%</div>
                <div>Search Cost: ${(offspring.predictedSearch * 100).toFixed(1)}%</div>
                <div>Memory: ${(offspring.predictedMemory * 100).toFixed(1)}%</div>
                <div style="color: #00ff88; margin-top: 4px;">
                    Fitness: ${(offspring.fitness * 100).toFixed(1)}%
                </div>
                <button id="growOffspringBtn" style="margin-top: 6px; background: #ff8800; color: #fff; border: none; padding: 4px 8px; border-radius: 4px; font-size: 10px; cursor: pointer;">
                    🌱 Grow This Tree
                </button>
            </div>
        `;

        document.getElementById('growOffspringBtn').addEventListener('click', () => {
            this.growOffspring(offspring);
        });
    }

    growOffspring(offspring) {
        // Generate a tree based on offspring genome characteristics
        this.resetTree();
        const targetSize = Math.floor(offspring.genome[0] * 30) + 5; // 5-35 nodes
        
        // Generate values that create a balanced-ish tree
        const values = [];
        for (let i = 0; i < targetSize; i++) {
            values.push(Math.floor(Math.random() * 100) + 1);
        }
        values.sort((a, b) => a - b);
        
        // Insert median first for balance, then others
        const insertOrder = [];
        const medianInsert = (arr) => {
            if (arr.length === 0) return;
            const mid = Math.floor(arr.length / 2);
            insertOrder.push(arr[mid]);
            medianInsert(arr.slice(0, mid));
            medianInsert(arr.slice(mid + 1));
        };
        medianInsert(values);

        // Plant all nodes with delays
        insertOrder.forEach((val, i) => {
            setTimeout(() => this.plantNode(val), i * 300);
        });

        this.visualizer.setLastEvent('Growing offspring...');
    }
}

window.addEventListener('DOMContentLoaded', () => {
    new AlgorithmGarden();
});