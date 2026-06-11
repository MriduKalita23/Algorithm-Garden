import BSTNode from './BSTNode.js';

class InstrumentedBST {
  constructor(emitter) {
    this.root = null;
    this.emitter = emitter;
  }

  // Public: insert a number
  insert(value) {
    this.root = this._insertNode(this.root, value, null, 'root');
  }

  // Private: recursive insertion
  _insertNode(node, value, parent, direction) {
    // BASE CASE: Found empty spot, create new node
    if (node === null) {
      const newNode = new BSTNode(value);
      
      // SHOUT: "I created a new node!"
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

    // COMPARE: Look at current node
    this.emitter.emit('compare', [node.id], {
      currentValue: node.value,
      targetValue: value,
      depth: node.height
    });

    // DECIDE: Go left or right?
    if (value < node.value) {
      // TRAVERSE: Going left
      this.emitter.emit('traverse', [node.id], {
        direction: 'left',
        targetValue: value
      });
      
      node.left = this._insertNode(node.left, value, node, 'left');
      
    } else if (value > node.value) {
      // TRAVERSE: Going right
      this.emitter.emit('traverse', [node.id], {
        direction: 'right',
        targetValue: value
      });
      
      node.right = this._insertNode(node.right, value, node, 'right');
      
    } else {
      // Duplicate found
      this.emitter.emit('search_hit', [node.id], {
        value: value,
        message: 'Duplicate value, not inserted'
      });
    }

    return node;
  }

  // Search for a value (for testing)
  search(value) {
    return this._searchNode(this.root, value);
  }

  _searchNode(node, value) {
    if (node === null) {
      return null;
    }

    this.emitter.emit('compare', [node.id], {
      currentValue: node.value,
      targetValue: value
    });

    if (value === node.value) {
      this.emitter.emit('search_hit', [node.id], { value });
      return node;
    }

    if (value < node.value) {
      this.emitter.emit('traverse', [node.id], { direction: 'left' });
      return this._searchNode(node.left, value);
    } else {
      this.emitter.emit('traverse', [node.id], { direction: 'right' });
      return this._searchNode(node.right, value);
    }
  }
}

export default InstrumentedBST;