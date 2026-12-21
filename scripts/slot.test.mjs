import assert from 'node:assert';import {slot} from './slot.mjs';
assert.equal(slot(8,[9,16]),null);assert.equal(slot(9,[9,16]),9);assert.equal(slot(14,[9,16]),9);
assert.equal(slot(16,[9,16]),16);assert.equal(slot(23,[16,9]),16);console.log('ok');
