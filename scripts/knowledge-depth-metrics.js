const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

// All .md files of the repository (git-tracked + untracked, no duplicates).
//
// The .md filter is done in JS, not by piping git output into `grep`. A pipe
// needs a POSIX `grep` on PATH, which exists in Git Bash/WSL but NOT in a plain
// Windows shell — the script died with "'grep' is not recognized" on a Windows
// host. `git` alone is the only external tool here, and it is present wherever
// the framework runs. The rule is unchanged: a path ending in `.md`.
function markdownFiles(args) {
    return execSync(`git ls-files ${args}`, { cwd: '.' })
        .toString()
        .split('\n')
        .map((f) => f.trim())
        .filter((f) => f && f.endsWith('.md'));
}

const tracked = markdownFiles('');
const untracked = markdownFiles('--cached --others --exclude-standard');
const files = [...new Set([...tracked, ...untracked])];

// Тема = первый сегмент пути после docs/ (или 'root' если файл на верхнем уровне)
function topicOf(file) {
    const m = file.match(/^docs\/([^\/]+)/);
    return m ? m[1] : 'root';
}

const groups = {};
files.forEach((f) => {
    const t = topicOf(f);
    if (!groups[t]) groups[t] = [];
    try {
        groups[t].push({ file: f, size: fs.statSync(f).size });
    } catch (e) {
        /* файл недоступен — пропускаем */
    }
});

const rows = Object.entries(groups)
    .map(([topic, items]) => {
        const sizes = items.map((i) => i.size).sort((a, b) => a - b);
        const sum = sizes.reduce((a, b) => a + b, 0);
        const avg = sum / sizes.length;
        const med = sizes[Math.floor(sizes.length / 2)];
        const min = sizes[0];
        const max = sizes[sizes.length - 1];
        return {
            topic,
            count: sizes.length,
            avg,
            med,
            min,
            max,
            sum,
            files: items,
        };
    })
    .sort((a, b) => b.avg - a.avg);

const totalFiles = rows.reduce((a, r) => a + r.count, 0);
const grandTotalBytes = rows.reduce((a, r) => a + r.sum, 0);

// Сборка текста отчёта
let out = '# Глубина знаний — метрика по темам (baseline)\n\n';
out += `Собрано: ${new Date().toISOString().slice(0, 10)} | файлов: ${totalFiles} | суммарно: ${grandTotalBytes.toLocaleString()} байт\n\n`;
out += '| Тема | Файлов | Средний (байт) | Медиана | Мин | Макс | Сумма |\n';
out +=
    '|------------|--------|----------------|---------|---------|---------|-------------------|\n';
rows.forEach((r) => {
    out += `| ${r.topic} | ${r.count} | ${Math.round(r.avg)} | ${r.med} | ${r.min} | ${r.max} | ${r.sum.toLocaleString()} |\n`;
});

out += '\n## Тонкие темы (avg < 1000 байт)\n\n';
const thin = rows.filter((r) => r.avg < 1000);
if (thin.length === 0) {
    out += 'Порог 1000 байт — тонких тем не выявлено.\n';
} else {
    thin.forEach((r) => {
        out += `### ${r.topic} (avg ${Math.round(r.avg)} байт, ${r.count} файлов)\n\n`;
        const sortedFiles = [...r.files].sort((a, b) => b.size - a.size);
        sortedFiles.forEach((f) => {
            out += `- ${f.file} — ${f.size} байт\n`;
        });
        out += '\n';
    });
}

out += '## Примечание\n\n';
out +=
    'Среднее считается по всем .md-файлам в каждой теме (включая результаты eval). ' +
    'Медиана — устойчивая характеристика, не искажаемая большими файлами-исключениями. ' +
    'Порог тонкой темы выставим позже при введении гейта (D1 = только отчёт/baseline, без гейта).\n';

// Путь относительно корня репозитория
const outPath = path.join(__dirname, '..', 'docs', 'knowledge-depth-metrics.md');
fs.writeFileSync(outPath, out, 'utf8');
console.log(`Отчёт записан: ${outPath}`);
console.log(out);
