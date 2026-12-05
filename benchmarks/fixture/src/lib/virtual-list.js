'use strict';

// Seeded defect (task B11): the whole list is handed back no matter how large
// it is, so every row mounts.
function visibleWindow(items, scrollTop, rowHeight, viewportHeight) {
  return { items, start: 0, total: items.length };
}

module.exports = { visibleWindow };
