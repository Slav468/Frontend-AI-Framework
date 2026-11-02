/** @type {import('eslint').Linter.Config} */
const config = {
    languageOptions: {
        globals: {
            node: true,
        },
        ecmaVersion: 'latest',
        sourceType: 'module',
    },
    rules: {
        indent: ['error', 2],
        'no-trailing-spaces': 'error',
        'eol-last': 'error',
        'comma-dangle': 'error',
        eqeqeq: 'error',
        'no-console': 'warn',
        'no-unused-vars': 'warn',
        quotes: ['error', 'single'],
        semi: ['error', 'always'],
    },
};

module.exports = config;
