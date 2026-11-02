// scripts/dev.js — zero-dependency local dev server for the FAIF dashboard.
// Usage: npm run dev
// Opens http://localhost:3000/ in the default browser.

const http = require('http');
const fs = require('fs');
const path = require('path');
const { exec, spawn } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const PORT = Number(process.env.PORT) || 3000;
const REPORT_PATH = path.join(ROOT, 'docs', 'coverage-report.html');

function openBrowser(url) {
    const plat = process.platform;
    const cmd =
        plat === 'win32'
            ? `start "" "${url}"`
            : plat === 'darwin'
              ? `open "${url}"`
              : `xdg-open "${url}"`;
    exec(cmd);
}

const MIME = {
    '.html': 'text/html; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.js': 'application/javascript; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.png': 'image/png',
    '.svg': 'image/svg+xml',
    '.ico': 'image/x-icon',
};

const server = http.createServer((req, res) => {
    let urlPath = req.url.split('?')[0];

    if (urlPath === '/' || urlPath === '/coverage-report') {
        urlPath = '/coverage-report.html';
    }

    const filePath = path.join(ROOT, 'docs', path.basename(urlPath));

    // Security: only serve files from docs/
    if (!filePath.startsWith(path.join(ROOT, 'docs'))) {
        res.writeHead(403);
        res.end('Forbidden');
        return;
    }

    if (!fs.existsSync(filePath)) {
        res.writeHead(404);
        res.end(
            `Not found: ${path.basename(urlPath)}\n\nRun 'npm run coverage:html' first to generate the dashboard.`,
        );
        return;
    }

    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME[ext] || 'text/plain; charset=utf-8';

    res.writeHead(200, { 'Content-Type': contentType });
    fs.createReadStream(filePath).pipe(res);
});

server.listen(PORT, () => {
    const url = `http://localhost:${PORT}/`;
    console.log(`\n  📊 FAIF Coverage Dashboard\n  → ${url}\n  → ${REPORT_PATH}\n`);
    if (process.env.FAIF_NO_OPEN_BROWSER !== '1') openBrowser(url);
});

// Graceful shutdown
process.on('SIGINT', () => {
    console.log('\nServer stopped.');
    server.close();
    process.exit(0);
});
