// scripts/test/check-test-count.js - проверка минимального числа тестов
const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const TEST_COUNT_JSON = path.join(__dirname, '..', '..', 'scripts', 'test', 'test-count.json');
const packageJsonPath = path.join(__dirname, '..', '..', 'package.json');

try {
    const countData = JSON.parse(fs.readFileSync(TEST_COUNT_JSON, 'utf8'));
    const minTests = countData.minTests;

    // Запускаем npm test и парсим результат
    const result = execSync('node scripts/test/run-tests.js', {
        encoding: 'utf8',
    });

    // Ищем число прошедших тестов
    const passedMatch = result.match(/(\d+)\s+passed/im);
    const passed = passedMatch ? parseInt(passedMatch[1], 10) : 0;

    if (passed < minTests) {
        console.error(`FAIL: # tests = ${passed}, expected minimum = ${minTests}`);
        process.exit(1);
    } else {
        console.log(`PASS: # tests = ${passed} >= ${minTests}`);
        process.exit(0);
    }
} catch (err) {
    console.error('Error running check-test-count:', err.message);
    process.exit(1);
}
