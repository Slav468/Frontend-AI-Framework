// URL slugs for product pages.
'use strict';

// BUG (seeded): truncates blindly, so a long title can end in a separator.
function slugify(title) {
    const base = String(title)
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');
    return base.slice(0, 40);
}

module.exports = { slugify };
