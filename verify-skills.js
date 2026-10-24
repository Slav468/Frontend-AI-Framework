const data = require('./core-skills-extract.json');
const lastFive = data.slice(-5);
console.log('Last 5 skills:');
lastFive.forEach(s => console.log(' - ' + s.name));
const newSkills = ['grill-me', 'grill-with-docs', 'find-skills', 'frontend-design'];
console.log('\\nChecking for new skills:');
newSkills.forEach(n => {
  const found = data.find(d => d.name === n);
  console.log('  ' + n + ':', found ? 'FOUND - ' + found.category : 'NOT FOUND');
});
console.log('\\nTotal skills:', data.length);