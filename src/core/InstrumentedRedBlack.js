import RBNode from './RBNode.js';

class InstrumentedRedBlack {
  constructor(emitter) {
    this.root = null;
    this.emitter = emitter;
  }

  insert(value) {
    const newNode = this._bstInsert(value);
    if (newNode) {
      this._fixInsert(newNode);
      if (this.root) this.root.color = 'BLACK';
    }
  }

  _bstInsert(value) {
    if (!this.root) {
      const node = new RBNode(value);
      this.emitter.emit('insert', [node.id], { 
        value, color: 'RED', direction: 'root' 
      });
      this.root = node;
      return node;
    }

    let current = this.root;
    let parent = null;

    while (current) {
      this.emitter.emit('compare', [current.id], { 
        currentValue: current.value, targetValue: value 
      });
      
      parent = current;

      if (value < current.value) {
        this.emitter.emit('traverse', [current.id], { 
          direction: 'left', targetValue: value 
        });
        if (current.left) {
          current = current.left;
        } else {
          const node = new RBNode(value);
          node.parent = current;
          current.left = node;
          this.emitter.emit('insert', [current.id, node.id], { 
            value, color: 'RED', direction: 'left', depth: this._getDepth(node) 
          });
          return node;
        }
      } else if (value > current.value) {
        this.emitter.emit('traverse', [current.id], { 
          direction: 'right', targetValue: value 
        });
        if (current.right) {
          current = current.right;
        } else {
          const node = new RBNode(value);
          node.parent = current;
          current.right = node;
          this.emitter.emit('insert', [current.id, node.id], { 
            value, color: 'RED', direction: 'right', depth: this._getDepth(node) 
          });
          return node;
        }
      } else {
        this.emitter.emit('search_hit', [current.id], { 
          value, message: 'Duplicate in RB' 
        });
        return null;
      }
    }
  }

  _getDepth(node) {
    let depth = 0;
    while (node.parent) {
      depth++;
      node = node.parent;
    }
    return depth;
  }

  _fixInsert(node) {
    while (node.parent && node.parent.color === 'RED') {
      const grandparent = node.parent.parent;
      if (!grandparent) break;

      if (node.parent === grandparent.left) {
        // Parent is LEFT child
        const uncle = grandparent.right;

        if (uncle && uncle.color === 'RED') {
          // Case 1: Uncle is RED -> recolor
          this.emitter.emit('recolor', [node.parent.id, uncle.id, grandparent.id], {
            recolors: [
              { nodeId: node.parent.id, newColor: 'BLACK' },
              { nodeId: uncle.id, newColor: 'BLACK' },
              { nodeId: grandparent.id, newColor: 'RED' }
            ],
            reason: 'Uncle is RED'
          });
          node.parent.color = 'BLACK';
          uncle.color = 'BLACK';
          grandparent.color = 'RED';
          node = grandparent;
        } else {
          // Case 2: Uncle is BLACK
          if (node === node.parent.right) {
            // Case 2a: Triangle -> rotate parent left
            this.emitter.emit('rotate', [node.parent.id, node.id], {
              rotationType: 'LR',
              reason: 'Triangle case, uncle BLACK'
            });
            node = node.parent;
            this._rotateLeft(node);
          }

          // Case 2b: Line -> rotate grandparent right
          this.emitter.emit('recolor', [node.parent.id, grandparent.id], {
            recolors: [
              { nodeId: node.parent.id, newColor: 'BLACK' },
              { nodeId: grandparent.id, newColor: 'RED' }
            ],
            reason: 'Line case, uncle BLACK'
          });
          this.emitter.emit('rotate', [grandparent.id, node.parent.id], {
            rotationType: 'LL',
            reason: 'Line case, uncle BLACK'
          });

          node.parent.color = 'BLACK';
          grandparent.color = 'RED';
          this._rotateRight(grandparent);
          break;
        }
      } else {
        // Parent is RIGHT child (mirror)
        const uncle = grandparent.left;

        if (uncle && uncle.color === 'RED') {
          this.emitter.emit('recolor', [node.parent.id, uncle.id, grandparent.id], {
            recolors: [
              { nodeId: node.parent.id, newColor: 'BLACK' },
              { nodeId: uncle.id, newColor: 'BLACK' },
              { nodeId: grandparent.id, newColor: 'RED' }
            ],
            reason: 'Uncle is RED (mirror)'
          });
          node.parent.color = 'BLACK';
          uncle.color = 'BLACK';
          grandparent.color = 'RED';
          node = grandparent;
        } else {
          if (node === node.parent.left) {
            this.emitter.emit('rotate', [node.parent.id, node.id], {
              rotationType: 'RL',
              reason: 'Triangle case, uncle BLACK (mirror)'
            });
            node = node.parent;
            this._rotateRight(node);
          }

          this.emitter.emit('recolor', [node.parent.id, grandparent.id], {
            recolors: [
              { nodeId: node.parent.id, newColor: 'BLACK' },
              { nodeId: grandparent.id, newColor: 'RED' }
            ],
            reason: 'Line case, uncle BLACK (mirror)'
          });
          this.emitter.emit('rotate', [grandparent.id, node.parent.id], {
            rotationType: 'RR',
            reason: 'Line case, uncle BLACK (mirror)'
          });

          node.parent.color = 'BLACK';
          grandparent.color = 'RED';
          this._rotateLeft(grandparent);
          break;
        }
      }
    }
  }

  _rotateLeft(x) {
    const y = x.right;
    x.right = y.left;
    if (y.left) y.left.parent = x;
    
    y.parent = x.parent;
    if (!x.parent) {
      this.root = y;
    } else if (x === x.parent.left) {
      x.parent.left = y;
    } else {
      x.parent.right = y;
    }
    
    y.left = x;
    x.parent = y;
    return y;
  }

  _rotateRight(y) {
    const x = y.left;
    y.left = x.right;
    if (x.right) x.right.parent = y;
    
    x.parent = y.parent;
    if (!y.parent) {
      this.root = x;
    } else if (y === y.parent.left) {
      y.parent.left = x;
    } else {
      y.parent.right = x;
    }
    
    x.right = y;
    y.parent = x;
    return x;
  }
}

export default InstrumentedRedBlack;