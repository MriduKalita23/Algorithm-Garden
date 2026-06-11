class RBNode {
  constructor(value) {
    this.id = `node-${value}-${Math.random().toString(36).slice(2, 7)}`;
    this.value = value;
    this.left = null;
    this.right = null;
    this.parent = null;
    this.color = 'RED'; // Every new node is RED
  }
}

export default RBNode;