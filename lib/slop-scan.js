'use strict';
// slop-scan.js — find generic AI patterns in a build's patch before it's committed (bin/idea-build.js), the way
// secret-scan.js finds credentials. The build gets one repair round with these line notes; what's left goes in the
// PR, and type escapes still left after the repair keep the PR from merging itself (lib/autonomy.js).
//
// The same rules as RepoHQ's factory judge (factory/lib/anti-slop.ts there), from the AI factory upgrade spec's
// second round (2026-12-20): Dex Horthy's "12 Rules for a Software Factory That Doesn't Ship Slop", the anti-slop
// rule lists of miqdadbadjuber/anti-slop and the No AI Slop Manifesto, restated as checks rather than copied.

const CODE_FILE = /\.(?:[cm]?[jt]sx?|mts|cts|vue|svelte)$/;
const TS_FILE = /\.(?:[cm]?tsx?|mts|cts)$/;
const UI_FILE = /\.(?:[jt]sx|vue|svelte|html|astro|mdx)$/;
const TEST_FILE = /(^|\/)(__tests__|tests?|e2e)\/|\.(test|spec)\.[cm]?[jt]sx?$/;
const COMMENT_ONLY = /^\s*(\/\/|\/?\*|#|<!--|\{\s*\/\*)/;

/** `@ts-ignore` and `@ts-nocheck` always; `@ts-expect-error` only when it gives no reason. */
const SUPPRESSION = /@ts-(?:ignore|nocheck)\b|@ts-expect-error(?!\s*(?:-|:)?\s*\S{3,})/;
const ANY = /\bas\s+any\b|<any>\s*[\w(]|:\s*any\b(?!\w)|\bany\[\]|Array<any>|Record<string,\s*any>/;
const JUSTIFIED = /(?:\/\/|\/\*)\s*(?:any|reason|why|safety|because)\b\s*[:-]?\s*\S{3,}/i;

const CHATTY = new RegExp(String.raw`^\s*(?:\/\/|\/?\*|#)\s*(?:` + [
  'initiali[sz]e (?:the |a |an )?\\w+',
  'import (?:the |necessary |required )?(?:modules|dependencies|libraries|packages|react|components)',
  'define (?:the |a |an )?(?:function|variable|constant|component|interface|type|props)',
  'create (?:a |an |the )?new \\w+',
  'set (?:the |up the )?(?:variable|state|value)',
  'return (?:the )?(?:result|value|response|component|data|jsx)',
  'call (?:the )?(?:function|api|method)',
  '(?:loop|iterate) (?:through|over) (?:the |each |all )?\\w+',
  'increment (?:the )?\\w+',
  'check if (?:the )?\\w+ (?:is|exists)',
  'get (?:the )?(?:data|value|result|response)',
  'export (?:the )?(?:component|function|module|default)',
  'main (?:function|component|logic)',
  'helper function',
  'end of (?:function|file|component|loop)',
  '(?:render|return) (?:the )?(?:ui|jsx|component|markup)',
].join('|') + String.raw`)\b`, 'i');
const BANNER = /^\s*(?:\/\/|\/\*|#)\s*[=\-*#~]{5,}/;

const CLICHE_COPY = new RegExp([
  'welcome to the future of', 'supercharge your', 'unlock the (?:power|potential) of', 'revolutioni[sz]e (?:the way|your)',
  'take your \\w+ to the next level', 'seamless(?:ly)? integrat', 'next[- ]gen(?:eration)? \\w+ platform', 'game[- ]chang(?:er|ing)',
  'cutting[- ]edge solution', 'empower(?:s|ing)? (?:you|your|teams|businesses) to', 'elevate your', 'lorem ipsum',
  'your (?:company|brand) name here', 'trusted by (?:thousands|millions|leading)',
].join('|'), 'i');
const STOCK_GRADIENT = /\bbg-gradient-to-[a-z]{1,2}\b[^"'`]*\bfrom-(?:purple|violet|indigo|fuchsia|pink|blue)-\d{2,3}\b/;
const STOCK_CARD = /(?=.*\brounded-(?:xl|2xl|3xl)\b)(?=.*\bshadow-(?:md|lg|xl|2xl)\b)(?=.*\bborder-(?:gray|slate|zinc|neutral)-(?:100|200|300)\b)/;

/** How many of a kind a build may add before it counts: one chatty comment or one gradient is fine. */
const THRESHOLDS = { 'chatty comment': 3, 'stock gradient': 2, 'stock card': 3 };
/** Kinds that keep a PR from merging itself if the repair round leaves them. */
const BLOCKING = new Set(['TypeScript suppression', 'any without a reason']);

/** Added lines of a unified diff with their file and new line number (pure). */
function addedLines(patch) {
  const out = [];
  let file = null;
  let line = 0;
  for (const raw of String(patch).split('\n')) {
    const header = raw.match(/^diff --git a\/.+? b\/(.+)$/);
    if (header) { file = header[1]; continue; }
    if (raw.startsWith('+++ ') || raw.startsWith('--- ')) continue;
    const hunk = raw.match(/^@@ -\d+(?:,\d+)? \+(\d+)(?:,\d+)? @@/);
    if (hunk) { line = Number(hunk[1]); continue; }
    if (raw.startsWith('+')) { out.push({ file, line, text: raw.slice(1) }); line++; }
    else if (!raw.startsWith('-') && !raw.startsWith('\\')) line++;
  }
  return out;
}

/**
 * Generic AI patterns the patch adds (pure): [{file, line, kind, text, blocking}]. Kinds under a THRESHOLD only
 * count once the patch adds that many; tests are left alone except for suppressions.
 */
function scanPatch(patch) {
  const lines = addedLines(patch);
  const raw = [];
  for (let i = 0; i < lines.length; i++) {
    const { file, line, text } = lines[i];
    if (!file) continue;
    const add = (kind) => raw.push({ file, line, kind, text: text.trim().slice(0, 100), blocking: BLOCKING.has(kind) });
    if (TS_FILE.test(file) && SUPPRESSION.test(text)) { add('TypeScript suppression'); continue; }
    if (TEST_FILE.test(file)) continue;
    const comment = COMMENT_ONLY.test(text);
    if (CODE_FILE.test(file) && !file.endsWith('.d.ts') && !comment && ANY.test(text)) {
      const prev = lines[i - 1];
      if (!JUSTIFIED.test(text) && !(prev && prev.file === file && JUSTIFIED.test(prev.text))) add('any without a reason');
    }
    if (CODE_FILE.test(file) && (CHATTY.test(text) || BANNER.test(text))) add('chatty comment');
    if (UI_FILE.test(file) && !comment) {
      if (CLICHE_COPY.test(text)) add('stock marketing copy');
      if (STOCK_GRADIENT.test(text)) add('stock gradient');
      if (STOCK_CARD.test(text)) add('stock card');
    }
  }
  return raw.filter((f) => raw.filter((g) => g.kind === f.kind).length >= (THRESHOLDS[f.kind] || 1));
}

/** "app/page.tsx:12 stock marketing copy: <h1>Supercharge…", one per line, at most `max` (pure). */
function formatFindings(findings, max = 20) {
  const lines = findings.slice(0, max).map((f) => `${f.file}:${f.line} ${f.kind}: ${f.text}`);
  if (findings.length > max) lines.push(`… and ${findings.length - max} more`);
  return lines.join('\n');
}

/** What the builder gets for its one repair round (pure). */
function craftRepairPrompt(findings) {
  return `The pipeline's anti-slop check found generic AI patterns in your changes. Fix each one and change nothing else:
- TypeScript suppression: remove it and fix the type error underneath; if it truly can't be fixed, use \`@ts-expect-error <why>\`.
- any without a reason: give it a real type; if \`any\` is genuinely right, add \`// any: <why>\` on that line.
- chatty comment: delete comments that restate the code or separate sections; keep ones that explain why.
- stock marketing copy: say what the product does, in the buyer's words.
- stock gradient or stock card: use the product's own colours and components (DESIGN.md if there is one), and give the layout its own hierarchy instead of identical cards.
Then run \`npm test\` again and keep it passing. Findings (file:line kind: line):
${formatFindings(findings, 40)}`;
}

module.exports = { scanPatch, formatFindings, craftRepairPrompt, addedLines, BLOCKING, THRESHOLDS };
