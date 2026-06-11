class EventEmitter {
  constructor() {
    this.events = [];
    this.timestamp = 0;
  }

  // This is called by the tree when something happens
  emit(type, nodeIds, metadata = {}) {
    const event = {
      type: type,           // what happened
      timestamp: this.timestamp++,  // when
      nodes: nodeIds,       // who was involved
      metadata: metadata    // extra details
    };
    this.events.push(event);
    return event;
  }

  // Get all recorded events
  getEvents() {
    return [...this.events];
  }

  // Clear history
  clear() {
    this.events = [];
    this.timestamp = 0;
  }

  // Pretty print for debugging
  print() {
    console.log("\n=== EVENT STREAM ===");
    this.events.forEach(e => {
      console.log(`[${e.timestamp}] ${e.type.toUpperCase()}: nodes=[${e.nodes.join(", ")}]`, e.metadata);
    });
    console.log("===================\n");
  }
}

export default EventEmitter;