const fs = require('fs');
const path = require('path');

const dir = 'e:/PROJECTS/Frontend-AI-Framework/skills';
const coreSkills = [];

function walkDir(d) {
  const entries = fs.readdirSync(d, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(d, entry.name);
    if (entry.isDirectory()) walkDir(fullPath);
    else if (entry.name.endsWith('.md')) {
      const content = fs.readFileSync(fullPath, 'utf-8');
      const normalizedContent = content.replace(/\r/g, '');
      let frontmatter;

      const fmMatch = normalizedContent.match(/^---\n([\s\S]*?)^---/m);
      if (fmMatch) {
        frontmatter = fmMatch[1];
      } else {
        const fallbackMatch = normalizedContent.match(/^---\n([\s\S]*?)-{3}/);
        if (fallbackMatch) {
          frontmatter = fallbackMatch[1];
        }
      }

      if (frontmatter) {
        // DEBUG: log frontmatter
        // console.log('=== FRONTMATTER ===');
        // console.log(frontmatter);
        // console.log('=== END FRONTMATTER ===');

        const nameMatch = frontmatter.match(/^name: (.+)$/m);
        const descMatch = frontmatter.match(/^description: (.+)$/m);
        const tierMatch = frontmatter.match(/^tier: (.+)$/m);
        let tags = [];
        const tagsIndex = frontmatter.indexOf('tags:');
        if (tagsIndex !== -1) {
          let afterTags = frontmatter.substring(tagsIndex + 'tags:'.length);
          // Remove leading newline if present
          if (afterTags.startsWith('\n')) {
            afterTags = afterTags.substring(1);
          }
          // DEBUG
          // console.log('afterTags:', JSON.stringify(afterTags));
          const tagLines = afterTags.match(/^\s*-\s*(.+)$/gm);
          // DEBUG
          // console.log('tagLines:', tagLines);
          if (tagLines) {
            tags = tagLines.map(t => t.trim().replace(/^- /, '')).filter(t => t);
          }
        }

        if (nameMatch && tierMatch && tierMatch[1].trim() === 'core') {
          coreSkills.push({
            file: fullPath,
            name: nameMatch[1].trim(),
            description: (descMatch ? descMatch[1].trim() : '').replace(/\n/g, ' ').trim(),
            tags: tags
          });
        }
      }
    }
  }
}

walkDir(dir);

console.log('Total core skills:', coreSkills.length);
coreSkills.slice(0, 5).forEach(s => console.log(s.name, '->', JSON.stringify(s.tags)));

const fs2 = require('fs');
fs2.writeFileSync('e:/PROJECTS/Frontend-AI-Framework/core-skills-extract.json', JSON.stringify(coreSkills, null, 2));
console.log('Saved to core-skills-extract.json');
