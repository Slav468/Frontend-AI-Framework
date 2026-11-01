import os

files = [
    r'accessibility/mobile.md',
    r'behavior/review-cycle.md',
    r'git/cherry-pick.md',
    r'markdown/structure.md',
    r'performance/instrumentation.md',
    r'seo/migration.md',
]

fixed = 0

for filename in files:
    filepath = os.path.join('skills', filename)
    with open(filepath, 'r', encoding='utf-8') as fh:
        lines = fh.readlines()
    
    # Insert blank line before heading at line 8 (index 7)
    if len(lines) > 7 and lines[7].strip() and not lines[7].startswith('#'):
        # Check if line 8 already has a blank line above it
        if lines[6].strip() != '':
            lines.insert(7, '\n')
            with open(filepath, 'w', encoding='utf-8') as fh:
                fh.writelines(lines)
            fixed += 1
            print('Fixed: ' + filename)
        else:
            print('Already OK: ' + filename)
    else:
        print('Already OK: ' + filename)

print('\nTotal fixed: ' + str(fixed))