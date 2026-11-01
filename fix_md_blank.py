import os

files = [
    r'skills/accessibility/mobile.md',
    r'skills/behavior/review-cycle.md',
    r'skills/git/cherry-pick.md',
    r'skills/markdown/structure.md',
    r'skills/performance/instrumentation.md',
    r'skills/seo/migration.md',
]

for filename in files:
    filepath = os.path.join('skills', filename)
    with open(filepath, 'r', encoding='utf-8') as fh:
        lines = fh.readlines()
    
    # Insert blank line before heading at line 8 (index 7)
    if len(lines) > 7 and lines[7].strip() and not lines[7].startswith('#'):
        if lines[6].strip() != '':
            lines.insert(7, '\n')
            with open(filepath, 'w', encoding='utf-8') as fh:
                fh.writelines(lines)
            print('Fixed: ' + filename)
        else:
            print('Already OK: ' + filename)
    else:
        print('Already OK: ' + filename)

print('\nTotal fixed: ' + str(fixed))