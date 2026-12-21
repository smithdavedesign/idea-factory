const test = require('node:test');
const assert = require('node:assert/strict');
// Throwaway: proves the required Tests check blocks a red PR. Never merge.
test('deliberately failing', () => { assert.equal(1, 2); });
