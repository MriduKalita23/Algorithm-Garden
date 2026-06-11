import InstrumentedBST from './InstrumentedBST.js';
import BSTNode from './BSTNode.js';

class InstrumentedAVL extends InstrumentedBST {
  constructor(emitter) {
    super(emitter);
  }

  // Override insert to add balancing
  insert(value) {
    this.root = this._insertAndBalance(this.root, value, null, 'root');
  }

  _insertAndBalance(node, value, parent, direction) {
    // 1. Normal BST insert
    if (node === null) {
      const newNode = new BSTNode(value);
      this.emitter.emit('insert',
        parent ? [parent.id, newNode.id] : [newNode.id],
        {
          value: value,
          depth: parent ? parent.height + 1 : 0,
          direction: direction
        }
      );
      return newNode;
    }

    this.emitter.emit('compare', [node.id], {
      currentValue: node.value,
      targetValue: value
    });

    if (value < node.value) {
      this.emitter.emit('traverse', [node.id], { direction: 'left' });
      node.left = this._insertAndBalance(node.left, value, node, 'left');
    } else if (value > node.value) {
      this.emitter.emit('traverse', [node.id], { direction: 'right' });
      node.right = this._insertAndBalance(node.right, value, node, 'right');
    } else {
      this.emitter.emit('search_hit', [node.id], {
        value: value,
        message: 'Duplicate in AVL'
      });
      return node;
    }

    // 2. Update height
    node.height = 1 + Math.max(
      this._getHeight(node.left),
      this._getHeight(node.right)
    );

    // 3. Get balance factor
    const balance = this._getBalance(node);

    // 4. If unbalanced, there are 4 cases

    // Left Left Case
    if (balance > 1 && value < node.left.value) {
      this.emitter.emit('rotate', [node.id, node.left.id], {
        rotationType: 'LL',
        reason: 'Left subtree too heavy',
        pivot: node.id,
        newRoot: node.left.id
      });
      return this._rotateRight(node);
    }

    // Right Right Case
    if (balance < -1 && value > node.right.value) {
      this.emitter.emit('rotate', [node.id, node.right.id], {
        rotationType: 'RR',
        reason: 'Right subtree too heavy',
        pivot: node.id,
        newRoot: node.right.id
      });
      return this._rotateLeft(node);
    }

    // Left Right Case
    if (balance > 1 && value > node.left.value) {
      this.emitter.emit('rotate', [node.id, node.left.id, node.left.right.id], {
        rotationType: 'LR',
        reason: 'Left-Right imbalance',
        pivot: node.id
      });
      node.left = this._rotateLeft(node.left);
      return this._rotateRight(node);
    }

    // Right Left Case
    if (balance < -1 && value < node.right.value) {
      this.emitter.emit('rotate', [node.id, node.right.id, node.right.left.id], {
        rotationType: 'RL',
        reason: 'Right-Left imbalance',
        pivot: node.id
      });
      node.right = this._rotateRight(node.right);
      return this._rotateLeft(node);
    }

    // If balanced, just rebalance event
    if (Math.abs(balance) <= 1) {
      this.emitter.emit('rebalance', [node.id], {
        height: node.height,
        balanceFactor: balance,
        status: 'balanced'
      });
    }

    return node;
  }

  // Helper: Get height safely
  _getHeight(node) {
    return node ? node.height : 0;
  }

  // Helper: Get balance factor
  _getBalance(node) {
    return this._getHeight(node.left) - this._getHeight(node.right);
  }

  // Rotate right (for LL imbalance)
  _rotateRight(y) {
    const x = y.left;
    const T2 = x.right;

    // Perform rotation
    x.right = y;
    y.left = T2;

    // Update heights
    y.height = 1 + Math.max(this._getHeight(y.left), this._getHeight(y.right));
    x.height = 1 + Math.max(this._getHeight(x.left), this._getHeight(x.right));

    // Emit rebalance complete
    this.emitter.emit('rebalance', [x.id, y.id], {
      rotationComplete: true,
      newRoot: x.id,
      oldRoot: y.id
    });

    return x;
  }

  // Rotate left (for RR imbalance)
  _rotateLeft(x) {
    const y = x.right;
    const T2 = y.left;

    // Perform rotation
    y.left = x;
    x.right = T2;

    // Update heights
    x.height = 1 + Math.max(this._getHeight(x.left), this._getHeight(x.right));
    y.height = 1 + Math.max(this._getHeight(y.left), this._getHeight(y.right));

    this.emitter.emit('rebalance', [y.id, x.id], {
      rotationComplete: true,
      newRoot: y.id,
      oldRoot: x.id
    });

    return y;
  }
}

export default InstrumentedAVL;