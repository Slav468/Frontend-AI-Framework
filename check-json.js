const data = require('./core-skills-extract.json');
console.log('Total skills:', data.length);
const targetNames = ['Grill Me', 'Grill With Docs', 'Find Skills', 'Frontend Design'];
console.log('Checking for target skills:');
targetNames.forEach(n => {
  const found = data.find(d => d.name === n);
  console.log('  ' + n + ':', found ? 'FOUND in ' + found.category : 'NOT FOUND');
});
// Show last few
console.log('\\nLast 5 skills:');
data.slice(-5).forEach(s => console.log(' - ' + s.name));