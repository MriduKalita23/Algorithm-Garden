class PerformanceSimulator {
    // Simulate workloads and return performance metrics
    static simulate(tree, treeType) {
        if (!tree || !tree.root) {
            return { insertCost: 0, searchCost: 0, memoryUsage: 0 };
        }

        const values = [];
        const collect = (n) => {
            if (!n) return;
            values.push(n.value);
            collect(n.left);
            collect(n.right);
        };
        collect(tree.root);

        // Simulate searches (average cost = depth)
        let searchCost = 0;
        const searchCount = Math.min(values.length * 3, 50);
        for (let i = 0; i < searchCount; i++) {
            const target = values[Math.floor(Math.random() * values.length)];
            searchCost += this._simulateSearch(tree.root, target);
        }
        searchCost /= searchCount;

        // Simulate inserts (cost to find position + rebalance)
        let insertCost = 0;
        const insertCount = 20;
        for (let i = 0; i < insertCount; i++) {
            const newVal = Math.floor(Math.random() * 200) + 1;
            insertCost += this._simulateInsertCost(tree.root, newVal, treeType);
        }
        insertCost /= insertCount;

        // Memory = nodes * overhead per node
        const memoryUsage = values.length * (treeType === 'AVL' ? 1.0 : 1.3); // RB needs color bit

        return {
            insertCost: Math.min(insertCost / 10, 1),
            searchCost: Math.min(searchCost / 10, 1),
            memoryUsage: Math.min(memoryUsage / 50, 1)
        };
    }

    static _simulateSearch(node, target, depth = 0) {
        if (!node) return depth;
        if (node.value === target) return depth + 1;
        if (target < node.value) return this._simulateSearch(node.left, target, depth + 1);
        return this._simulateSearch(node.right, target, depth + 1);
    }

    static _simulateInsertCost(node, target, treeType, depth = 0) {
        if (!node) return depth + 1;
        if (target === node.value) return depth + 1;
        
        const nextDepth = depth + 1;
        let cost = nextDepth;
        
        if (target < node.value) {
            cost += this._simulateInsertCost(node.left, target, treeType, nextDepth);
        } else {
            cost += this._simulateInsertCost(node.right, target, treeType, nextDepth);
        }
        
        // RB has extra rebalancing cost
        if (treeType === 'RB' && depth < 3) cost *= 1.2;
        
        return cost;
    }
}

export default PerformanceSimulator;