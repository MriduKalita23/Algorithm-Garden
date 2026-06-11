class BSTNode {
  constructor(value) {
    this.id = `node-${value}-${Math.random().toString(36).slice(2, 7)}`;
    this.value = value;
    this.left = null;
    this.right = null;
    this.height = 1;  // For AVL later
  }
}

export default BSTNode;