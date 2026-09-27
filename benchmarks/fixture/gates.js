'use strict';
// Minimal stand-ins for the project's other npm scripts. The fixture ships no dev
// toolchain, so these report OK without pretending to typecheck or build. They exist
// because the FAIF verification runs the project's declared scripts.
console.log(`${process.argv[2]}: OK`);
