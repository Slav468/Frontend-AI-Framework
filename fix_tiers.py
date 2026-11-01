#!/usr/bin/env python3
import os, re

skills_dir = r"e:\PROJECTS\Frontend-AI-Framework\skills"
count = 0

for root, dirs, files in os.walk(skills_dir):
    for f in files:
        if not f.endswith('.md'):
            continue
        filepath = os.path.join(root, f)
        with open(filepath, 'r', encoding='utf-8') as fh:
            content = fh.read()
        
        # Fix tier: "core" -> tier: core and tier: "extended" -> tier: extended
        # The fmcheck regex captures \S+ which includes quotes, so we need to strip them
        original = content
        # Replace tier: "core" with tier: core (remove surrounding quotes)
        content = re.sub(r'tier:\s*"core"', 'tier: core', content)
        content = re.sub(r'tier:\s*"extended"', 'tier: extended', content)
        
        if content != original:
            with open(filepath, 'w', encoding='utf-8') as fh:
                fh.write(content)
            count += 1

print(f'Fixed {count} files')