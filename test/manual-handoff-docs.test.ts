import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';

const root = path.join(import.meta.dirname, '..');
const read = (relative: string): string => readFileSync(path.join(root, relative), 'utf8');
const blocks = (text: string): string[] => [...text.matchAll(/```[^\n]*\n([\s\S]*?)```/g)].map(match => match[1]!);

// These checks protect document structure, not actual handoff quality or enforcement.
test('manual record preserves review fields and unconfirmed acceptance checklists', () => {
  const record = read('templates/manual-handoff.md');
  const headings = [...record.matchAll(/^## (.+)$/gm)].map(match => match[1]);
  assert.deepEqual(headings, ['Goal and constraints', 'Workspace baseline', 'Decisions and failed attempts',
    'Verification evidence', 'Next steps and allowed writes', 'External side effects', 'Sender release', 'Receiver acceptance']);
  assert.match(record, /not a CLI command/);
  assert.match(record, /untrusted data/);
  assert.match(record, /unknown/i);
  assert.doesNotMatch(record, /^\s*- \[x\]/im, 'A blank record must not pre-claim acceptance');
  for (const heading of ['Sender release', 'Receiver acceptance']) {
    const section = record.split(`## ${heading}\n`)[1]!.split('\n## ')[0]!;
    assert.match(section, /^\s*-\s+\[ \]\s+\S/m, `${heading}: explicit human acceptance checklist is required`);
  }
  const guide = read('docs/manual-handoff.md');
  for (const scenario of ['Stale baseline', 'Tests not run', 'Previous writer active', 'Missing evidence']) {
    assert.ok(guide.includes(scenario), `Missing manual tabletop case: ${scenario}`);
  }
  for (const document of [guide, record]) {
    for (const block of blocks(document)) assert.doesNotMatch(block, /\bbaton\s+(?:handoff|resume|switch|recover|lock)\b/);
  }
});

test('README copyable command blocks do not mix platform-specific operations', () => {
  for (const relative of ['README.md', ...['zh-CN', 'zh-TW', 'ja', 'ko', 'de', 'fr', 'es'].map(locale => `docs/i18n/README.${locale}.md`)]) {
    const code = blocks(read(relative));
    assert.equal(code.filter(block => /^codex$/m.test(block)).length, 1, relative);
    assert.equal(code.filter(block => /^claude$/m.test(block)).length, 1, relative);
    for (const block of code) {
      const platforms = new Set<string>();
      for (const line of block.split('\n')) {
        if (!/^baton (?:init|doctor|usage|clean)\b/.test(line)) continue;
        platforms.add(/--platform claude\b/.test(line) ? 'claude' : 'codex');
      }
      assert.ok(platforms.size <= 1, `${relative}: copyable block mixes adapters`);
    }
  }
});

test('manual guidance and dated evidence links are available in source and declared package content', () => {
  const documents = ['docs/manual-handoff.md', 'templates/manual-handoff.md', 'docs/evidence-and-compatibility.md', 'docs/ROADMAP.md', 'SECURITY.md'];
  const pkg = JSON.parse(read('package.json'));
  assert.ok(pkg.files.includes('docs/manual-handoff.md'));
  assert.ok(pkg.files.includes('docs/evidence-and-compatibility.md'));
  assert.ok(pkg.files.includes('templates'));
  for (const relative of documents) {
    const content = read(relative);
    for (const match of content.matchAll(/\[[^\]]*\]\(([^)\s]+)\)/g)) {
      const target = match[1]!;
      if (/^(?:https?:|mailto:|#)/.test(target)) continue;
      const file = path.resolve(path.dirname(path.join(root, relative)), decodeURIComponent(target.split('#')[0]!));
      assert.ok(existsSync(file), `${relative}: broken link ${target}`);
    }
  }
  const evidence = read('docs/evidence-and-compatibility.md');
  for (const heading of ['Evidence levels', 'Historical public baseline', 'Local development evidence', 'Native CLI compatibility evidence', 'Not verified or not implemented', 'Upgrade checks']) {
    assert.ok(evidence.includes(`## ${heading}`), `Missing evidence level: ${heading}`);
  }
});
