import json

with open('package.json', 'r') as f:
    pkg = json.load(f)

# Add validation-intel.js and evidence.js to validate chain
current = pkg['scripts']['validate']
if 'node scripts/validation-intel.js' not in current:
    current = current.replace(
        'node scripts/usage-sync-check.js',
        'node scripts/usage-sync-check.js && node scripts/validation-intel.js'
    )
if 'node scripts/evidence.js' not in current:
    current = current.replace(
        'node scripts/usage-sync-check.js && node scripts/validation-intel.js',
        'node scripts/usage-sync-check.js && node scripts/validation-intel.js && node scripts/evidence.js'
    )

pkg['scripts']['validate'] = current
open('package.json', 'w', encoding='utf-8').write(json.dumps(pkg, indent=2) + '\n')
print('Fixed package.json')