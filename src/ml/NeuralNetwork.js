class NeuralNetwork {
    constructor(inputSize = 16, hidden1 = 32, hidden2 = 16, outputSize = 3) {
        this.inputSize = inputSize;
        this.hidden1 = hidden1;
        this.hidden2 = hidden2;
        this.outputSize = outputSize;
        
        // Xavier initialization
        this.W1 = this._randomMatrix(inputSize, hidden1);
        this.b1 = new Array(hidden1).fill(0);
        this.W2 = this._randomMatrix(hidden1, hidden2);
        this.b2 = new Array(hidden2).fill(0);
        this.W3 = this._randomMatrix(hidden2, outputSize);
        this.b3 = new Array(outputSize).fill(0);
        
        this.trained = false;
    }

    _randomMatrix(rows, cols) {
        const scale = Math.sqrt(2.0 / rows);
        return Array.from({ length: rows }, () => 
            Array.from({ length: cols }, () => (Math.random() * 2 - 1) * scale)
        );
    }

    // ReLU activation
    _relu(x) {
        return x.map(v => Math.max(0, v));
    }

    // Forward pass
    predict(input) {
        // Layer 1
        const z1 = this._matVecMul(this.W1, input, this.b1);
        const a1 = this._relu(z1);
        
        // Layer 2
        const z2 = this._matVecMul(this.W2, a1, this.b2);
        const a2 = this._relu(z2);
        
        // Output (linear)
        const z3 = this._matVecMul(this.W3, a2, this.b3);
        
        return z3; // [insertCost, searchCost, memoryUsage]
    }

    _matVecMul(matrix, vector, bias) {
        return matrix.map((row, i) => 
            row.reduce((sum, w, j) => sum + w * vector[j], 0) + (bias ? bias[i] : 0)
        );
    }

    // Train on (genome, performance) pairs
    train(data, epochs = 100, lr = 0.01) {
        console.log(`[NN] Training on ${data.length} samples...`);
        
        for (let epoch = 0; epoch < epochs; epoch++) {
            let totalLoss = 0;
            
            for (const { genome, performance } of data) {
                const pred = this.predict(genome);
                const error = [
                    pred[0] - performance.insertCost,
                    pred[1] - performance.searchCost,
                    pred[2] - performance.memoryUsage
                ];
                
                totalLoss += error.reduce((s, e) => s + e * e, 0);
                
                // Simple gradient descent on output layer (simplified)
                for (let i = 0; i < this.outputSize; i++) {
                    this.b3[i] -= lr * error[i];
                    for (let j = 0; j < this.hidden2; j++) {
                        this.W3[j][i] -= lr * error[i] * 0.5; // Approximate
                    }
                }
            }
            
            if (epoch % 20 === 0) {
                console.log(`[NN] Epoch ${epoch}, Loss: ${(totalLoss / data.length).toFixed(4)}`);
            }
        }
        
        this.trained = true;
        console.log('[NN] Training complete!');
    }
}

export default NeuralNetwork;