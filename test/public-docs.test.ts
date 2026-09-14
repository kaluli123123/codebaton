import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';

const root = path.join(import.meta.dirname, '..');
const locales = ['zh-CN', 'zh-TW', 'ja', 'ko', 'de', 'fr', 'es'];
function codeBlocks(text: string): string[] {
  return [...text.matchAll(/```[^\n]*\n([\s\S]*?)```/g)].map((match) => match[1]!.trim());
}

test('all eight README introductions keep executable examples and valid local links', () => {
  const canonical = readFileSync(path.join(root, 'README.md'), 'utf8');
  const paths = ['README.md', ...locales.map((locale) => `docs/i18n/README.${locale}.md`)];
  for (const relative of paths) {
    const file = path.join(root, relative);
    const text = readFileSync(file, 'utf8');
    assert.ok(text.length > 2000, `${relative} is a complete introduction, not a placeholder`);
    assert.deepEqual(codeBlocks(text), codeBlocks(canonical), `${relative}: commands/config must not change in translation`);
    for (const code of ['--lang', 'CODEBATON_LANG', 'platforms.claude', '--fixed', '--online', '[y/N]']) {
      assert.ok(text.includes(code), `${relative}: missing contract ${code}`);
    }
    for (const match of text.matchAll(/\[[^\]]*\]\(([^)\s]+)\)/g)) {
      const target = match[1]!;
      if (/^(?:https?:|mailto:|#)/.test(target)) continue;
      const destination = path.resolve(path.dirname(file), decodeURIComponent(target.split('#')[0]!));
      assert.ok(existsSync(destination), `${relative}: broken link ${target}`);
    }
    assert.ok(!text.includes('/Users/') && !text.includes('/private/tmp/'), `${relative}: no workstation paths`);
  }
});
