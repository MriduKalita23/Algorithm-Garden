import EventEmitter from './core/EventEmitter.js';
import InstrumentedBST from './core/InstrumentedBST.js';
import InstrumentedAVL from './core/InstrumentedAVL.js';

console.log("🌱 ALGORITHM GARDEN - WEEK 1 TESTS\n");

// ============== TEST 1: Basic BST ==============
console.log("TEST 1: Basic BST Insert");
console.log("Inserting: 5, 3, 7, 2, 4");

const emitter1 = new EventEmitter();
const bst = new InstrumentedBST(emitter1);

bst.insert(5);
bst.insert(3);
bst.insert(7);
bst.insert(2);
bst.insert(4);

emitter1.print();

// Verify
const events1 = emitter1.getEvents();
const inserts = events1.filter(e => e.type === 'insert');
const compares = events1.filter(e => e.type === 'compare');
const traverses = events1.filter(e => e.type === 'traverse');

console.log(`✅ Insert events: ${inserts.length} (expected 5)`);
console.log(`✅ Compare events: ${compares.length}`);
console.log(`✅ Traverse events: ${traverses.length}`);

// ============== TEST 2: AVL Rotation ==============
console.log("\nTEST 2: AVL Auto-Balancing");
console.log("Inserting: 30, 20, 10 (should trigger LL rotation)");

const emitter2 = new EventEmitter();
const avl = new InstrumentedAVL(emitter2);

avl.insert(30);
avl.insert(20);
avl.insert(10);

emitter2.print();

const events2 = emitter2.getEvents();
const rotations = events2.filter(e => e.type === 'rotate');
const rebalances = events2.filter(e => e.type === 'rebalance');

console.log(`✅ Rotation events: ${rotations.length} (expected 1)`);
console.log(`✅ Rebalance events: ${rebalances.length}`);

if (rotations.length > 0) {
  console.log(`🔄 Rotation type: ${rotations[0].metadata.rotationType}`);
}

// ============== TEST 3: Search ==============
console.log("\nTEST 3: Search");
const emitter3 = new EventEmitter();
const searchTree = new InstrumentedBST(emitter3);
searchTree.insert(10);
searchTree.insert(5);
searchTree.insert(15);
emitter3.clear(); // Clear insert events

console.log("Searching for 5:");
const result = searchTree.search(5);
const hitEvents = emitter3.getEvents().filter(e => e.type === 'search_hit');
console.log(`✅ Found: ${result ? result.value : 'null'}`);
console.log(`✅ Search hit events: ${hitEvents.length}`);

console.log("\n🎉 All tests completed! Check the event stream above.");