const data = require('./core-skills-extract.json');
const cats = {};
data.forEach(d => {
  const rel = d.file.replace('e:/PROJECTS/Frontend-AI-Framework/', '');
  const cat = rel.split('/')[0] || 'root';
  if (!cats[cat]) cats[cat] = [];
  cats[cat].push(d.name);
});
Object.keys(cats).sort().forEach(k => {
  console.log(k + ':' + cats[k].length + 'skills');
});