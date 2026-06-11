class GenomeEncoder {
    // Extract 16 features from a tree structure
    static encode(tree, treeType = 'AVL') {
        if (!tree || !tree.root) {
            return new Array(16).fill(0);
        }

        const root = tree.root;
        
        // Collect all nodes
        const nodes = [];
        const collect = (n) => {
            if (!n) return;
            nodes.push(n);
            collect(n.left);
            collect(n.right);
        };
        collect(root);

        const totalNodes = nodes.length;
        
        // Calculate depths
        const depths = nodes.map(n => this._getDepth(root, n));
        const maxDepth = Math.max(...depths, 0);
        const avgDepth = depths.reduce((a, b) => a + b, 0) / Math.max(totalNodes, 1);
        
        // Count leaves and internal
        const leaves = nodes.filter(n => !n.left && !n.right).length;
        const internal = totalNodes - leaves;
        
        // Balance metrics
        let balanceSum = 0;
        let leftCount = 0;
        let rightCount = 0;
        
        nodes.forEach(n => {
            const leftHeight = this._getHeight(n.left);
            const rightHeight = this._getHeight(n.right);
            balanceSum += Math.abs(leftHeight - rightHeight);
            if (n.left) leftCount++;
            if (n.right) rightCount++;
        });
        
        const avgBalance = balanceSum / Math.max(totalNodes, 1);
        
        // Red-Black specific
        let redCount = 0;
        nodes.forEach(n => {
            if (n.color === 'RED') redCount++;
        });
        
        // Fullness = how complete the tree is
        const maxNodesAtHeight = Math.pow(2, maxDepth + 1) - 1;
        const fullness = totalNodes / maxNodesAtHeight;
        
        // Skewness: prefer left or right?
        const skewness = (rightCount - leftCount) / Math.max(totalNodes, 1);
        
        // Build genome vector (16 dimensions, all normalized 0-1)
        const genome = [
            Math.min(totalNodes / 50, 1),           // 0: size
            Math.min(maxDepth / 10, 1),             // 1: height
            Math.min(avgBalance / 3, 1),            // 2: balance
            leftCount / Math.max(totalNodes, 1),    // 3: left ratio
            rightCount / Math.max(totalNodes, 1),   // 4: right ratio
            redCount / Math.max(totalNodes, 1),     // 5: red ratio
            leaves / Math.max(totalNodes, 1),       // 6: leaf ratio
            internal / Math.max(totalNodes, 1),       // 7: internal ratio
            Math.min(avgDepth / 5, 1),              // 8: avg depth
            fullness,                                // 9: fullness
            skewness + 0.5,                          // 10: skewness (shifted to 0-1)
            treeType === 'AVL' ? 0 : 1,             // 11: tree type
            0, 0, 0, 0                              // 12-15: reserved for runtime metrics
        ];
        
        return genome.map(v => Math.max(0, Math.min(1, v))); // Clamp 0-1
    }

    static _getDepth(root, target) {
        if (!root) return 0;
        if (root.id === target.id) return 0;
        const left = this._getDepth(root.left, target);
        if (left !== -1) return left + 1;
        const right = this._getDepth(root.right, target);
        if (right !== -1) return right + 1;
        return -1;
    }

    static _getHeight(node) {
        if (!node) return 0;
        return 1 + Math.max(this._getHeight(node.left), this._getHeight(node.right));
    }
}

export default GenomeEncoder;