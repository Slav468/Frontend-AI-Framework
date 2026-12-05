'use strict';

// Seeded defect (task B9): the requested page is trusted. page=0 produces a
// negative window; a page past the end silently yields empty results.
function paginate(items, page, perPage) {
  const start = (page - 1) * perPage;
  return { items: items.slice(start, start + perPage), page, perPage, total: items.length };
}

module.exports = { paginate };
