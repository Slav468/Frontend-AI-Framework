'use strict';

// Seeded defect (task B7): whichever request resolves last overwrites the
// shared value, so a slow earlier request can clobber a fresher one.
function createSearch(impl) {
  const state = { value: undefined };
  return {
    async search(term) {
      const results = await impl(term);
      state.value = results;
      return results;
    },
    value() {
      return state.value;
    },
  };
}

module.exports = { createSearch };
