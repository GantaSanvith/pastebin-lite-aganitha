import test from 'node:test';
import assert from 'node:assert/strict';
import { isPositiveInteger } from '../lib/validation.js';

test('accepts positive safe integers', () => {
  assert.equal(isPositiveInteger(1), true);
  assert.equal(isPositiveInteger(3600), true);
});

test('rejects zero, negative, fractional, string, and unsafe values', () => {
  for (const value of [0, -1, 1.5, '10', Number.MAX_SAFE_INTEGER + 1, null, undefined]) {
    assert.equal(isPositiveInteger(value), false);
  }
});
