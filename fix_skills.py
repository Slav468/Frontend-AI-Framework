#!/usr/bin/env python3
import os, re, json

skills_dir = r"e:\PROJECTS\Frontend-AI-Framework\skills"
fixed = 0

for root, dirs, files in os.walk(skills_dir):
    for f in files:
        if not f.endswith('.md'):
            continue
        filepath = os.path.join(root, f)
        with open(filepath, 'r', encoding='utf-8') as fh:
            content = fh.read()
        
        # Check if frontmatter has name and description
        # Parse frontmatter
        fm_start = content.find('---\n')
        fm_end = content.find('\n---\n', fm_start + 3)
        if fm_start == -1 or fm_end == -1:
            continue
        
        fm_content = content[fm_start+3:fm_end]
        
        has_name = bool(re.search(r'^name:', fm_content, re.MULTILINE))
        has_desc = bool(re.search(r'^description:\s*\S', fm_content, re.MULTILINE))
        
        if not has_name or not has_desc:
            # Add name and description based on the file path/name
            # Extract a name from the file path or use a generic name
            basename = os.path.basename(filepath).replace('.md', '')
            
            # Add name and description to the frontmatter
            # Insert after the tier line
            new_fm = re.sub(
                r'(tier:\s*\S+)',
                r'\1\nname: ' + basename.replace('-', ' ').replace('_', ' ').title(),
                fm_content, count=1
            )
            new_fm = re.sub(
                r'(tier:\s*\S+)',
                r'\1\ndescription: A skill for ' + basename.replace('-', ' ').replace('_', ' ').lower() + '.',
                new_fm, count=1
            )
            
            # Replace the frontmatter in the full content
            new_content = content[:fm_start] + '---\n' + new_fm + '\n---\n' + content[fm_end+3:]
            
            with open(filepath, 'w', encoding='utf-8') as fh:
                fh.write(new_content)
            fixed += 1

print(f'Fixed {fixed} files')