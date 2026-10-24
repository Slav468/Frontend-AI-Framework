const data = require('./core-skills-extract.json');
console.log('Total core skills:', data.length);
const newNames = ['grill-me', 'grill-with-docs', 'find-skills', 'frontend-design'];
newNames.forEach(n => {
  const found = data.find(d => d.name === n);
  console.log(n + ':', found ? 'EXISTS' : 'NEW');
});