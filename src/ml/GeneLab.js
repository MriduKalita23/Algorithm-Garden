import GenomeEncoder from './GenomeEncoder.js';
import PerformanceSimulator from './PerformanceSimulator.js';
import NeuralNetwork from './NeuralNetwork.js';

class GeneLab {
    constructor() {
        this.savedGenomes = []; // { name, genome, treeType, performance, treeSnapshot }
        this.neuralNet = new NeuralNetwork();
        this.trainingData = [];
    }

    // Extract genome from current tree
    extractGenome(tree, treeType) {
        const genome = GenomeEncoder.encode(tree, treeType);
        const performance = PerformanceSimulator.simulate(tree, treeType);
        
        // Store training data
        this.trainingData.push({ genome, performance });
        
        // Auto-train if we have enough data
        if (this.trainingData.length >= 10 && !this.neuralNet.trained) {
            this.neuralNet.train(this.trainingData, 50);
        }
        
        return { genome, performance };
    }

    // Save a genome with a name
    saveGenome(name, tree, treeType) {
        const { genome, performance } = this.extractGenome(tree, treeType);
        
        // Create a simple snapshot of tree structure (values only)
        const snapshot = [];
        const collect = (n) => {
            if (!n) return;
            snapshot.push({ value: n.value, color: n.color, left: n.left?.value, right: n.right?.value });
            collect(n.left);
            collect(n.right);
        };
        collect(tree.root);
        
        const entry = {
            id: `genome-${Date.now()}`,
            name,
            genome,
            treeType,
            performance,
            snapshot,
            timestamp: Date.now()
        };
        
        this.savedGenomes.push(entry);
        return entry;
    }

    // Crossbreed two genomes
    crossbreed(parent1Id, parent2Id) {
        const p1 = this.savedGenomes.find(g => g.id === parent1Id);
        const p2 = this.savedGenomes.find(g => g.id === parent2Id);
        
        if (!p1 || !p2) return null;
        
        // Average the genomes (with some mutation)
        const childGenome = p1.genome.map((g, i) => {
            const blend = (g + p2.genome[i]) / 2;
            const mutation = (Math.random() - 0.5) * 0.1; // ±5% mutation
            return Math.max(0, Math.min(1, blend + mutation));
        });
        
        // Predict offspring performance
        let predictedPerformance;
        if (this.neuralNet.trained) {
            predictedPerformance = this.neuralNet.predict(childGenome);
        } else {
            // Fallback: average parents
            predictedPerformance = [
                (p1.performance.insertCost + p2.performance.insertCost) / 2,
                (p1.performance.searchCost + p2.performance.searchCost) / 2,
                (p1.performance.memoryUsage + p2.performance.memoryUsage) / 2
            ];
        }
        
        return {
            parent1: p1,
            parent2: p2,
            genome: childGenome,
            predictedInsert: predictedPerformance[0],
            predictedSearch: predictedPerformance[1],
            predictedMemory: predictedPerformance[2],
            fitness: this._calculateFitness(predictedPerformance)
        };
    }

    _calculateFitness(perf) {
        // Lower is better for costs, so invert
        return (1 - perf[0]) * 0.4 + (1 - perf[1]) * 0.4 + (1 - perf[2]) * 0.2;
    }

    getSavedGenomes() {
        return this.savedGenomes;
    }

    deleteGenome(id) {
        this.savedGenomes = this.savedGenomes.filter(g => g.id !== id);
    }
}

export default GeneLab;