'use strict';

// Seeded defect (task B12): every store shares one module-level object, so a
// write through one store is readable through another.
const state = Object.create(null);

function createStore() {
  return {
    set(key, value) {
      state[key] = value;
    },
    get(key) {
      return state[key];
    },
  };
}

module.exports = { createStore };
