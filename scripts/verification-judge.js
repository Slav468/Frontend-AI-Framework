// Provider-agnostic LLM judge adapter for Verification Engine v2.
// OpenAI is supported via the Responses API when OPENAI_API_KEY is present.
// The deterministic verification result remains authoritative for hard failures.

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const CONFIG = JSON.parse(
    fs.readFileSync(path.join(ROOT, 'config', 'verification-v2.json'), 'utf8'),
);

function extractText(data) {
    if (typeof data?.output_text === 'string') return data.output_text;
    const chunks = [];
    for (const item of data?.output || []) {
        for (const content of item?.content || []) {
            if (typeof content?.text === 'string') chunks.push(content.text);
        }
    }
    return chunks.join('\n');
}

function parseJson(text) {
    const cleaned = String(text || '')
        .replace(/^```json\s*/i, '')
        .replace(/```$/i, '')
        .trim();
    try {
        return JSON.parse(cleaned);
    } catch {}
    const start = cleaned.indexOf('{');
    const end = cleaned.lastIndexOf('}');
    if (start >= 0 && end > start) return JSON.parse(cleaned.slice(start, end + 1));
    throw new Error('LLM judge returned invalid JSON');
}

function normalizeJudge(raw) {
    const verdict = ['PASS', 'REWORK', 'INSUFFICIENT_EVIDENCE'].includes(raw?.verdict)
        ? raw.verdict
        : 'INSUFFICIENT_EVIDENCE';
    const score = Number(raw?.score);
    return {
        verdict,
        score: Number.isFinite(score) ? Math.max(0, Math.min(10, score)) : 0,
        requirements: Array.isArray(raw?.requirements) ? raw.requirements : [],
        issues: Array.isArray(raw?.issues) ? raw.issues : [],
        reasoning_summary: String(raw?.reasoning_summary || '').slice(0, 2000),
    };
}

function buildPrompt(input) {
    return `You are the Verification Judge for a frontend AI coding framework.
Evaluate only the evidence supplied below. Do not invent repository facts.
A deterministic FAIL is authoritative and cannot be upgraded to PASS.
Return JSON only with this schema:
{"verdict":"PASS|REWORK|INSUFFICIENT_EVIDENCE","score":0,"requirements":[],"issues":[],"reasoning_summary":"short explanation"}

TASK:\n${input.task || '(not supplied)'}

DETERMINISTIC VERIFICATION:\n${JSON.stringify(input.verification || {}, null, 2)}

REPOSITORY FACTS:\n${JSON.stringify(input.repository || {}, null, 2)}

DIFF:\n${String(input.diff || '(not supplied)').slice(0, CONFIG.judge.maxDiffChars)}

IMPLEMENTATION CONSTRAINTS:\n${JSON.stringify(input.constraints || {}, null, 2)}

SELF-REVIEW:\n${JSON.stringify(input.selfReview || {}, null, 2)}

Judge whether the implementation satisfies the task, is consistent with the supplied project evidence, and is reasonably minimal. Distinguish missing evidence from an actual defect.`;
}

async function judgeOpenAI(input, options = {}) {
    const apiKey = options.apiKey || process.env.OPENAI_API_KEY;
    if (!apiKey) throw new Error('OPENAI_API_KEY is required for the OpenAI judge');
    const model =
        options.model || process.env.FAIF_JUDGE_MODEL || CONFIG.judge.model || 'gpt-5.6-luna';
    const body = {
        model,
        input: buildPrompt(input),
        text: { format: { type: 'json_object' } },
    };
    const response = await fetch(options.endpoint || 'https://api.openai.com/v1/responses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
        body: JSON.stringify(body),
    });
    const text = await response.text();
    if (!response.ok)
        throw new Error(`OpenAI judge HTTP ${response.status}: ${text.slice(0, 500)}`);
    const data = JSON.parse(text);
    return normalizeJudge(parseJson(extractText(data)));
}

async function judge(input, options = {}) {
    const provider = options.provider || CONFIG.judge.provider;
    if (provider === 'openai') return judgeOpenAI(input, options);
    throw new Error(`Unsupported judge provider: ${provider || 'none'}`);
}

module.exports = { judge, judgeOpenAI, normalizeJudge, buildPrompt };
