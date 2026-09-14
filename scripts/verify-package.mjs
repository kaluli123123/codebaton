import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, readFileSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const temporary = mkdtempSync(path.join(os.tmpdir(), 'codebaton-package-'));
const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';
function run(command, args, cwd) {
  return execFileSync(command, args, { cwd, encoding: 'utf8', timeout: 120_000,
    env: { ...process.env, CODEBATON_LANG: 'en', CLAUDE_CONFIG_DIR: '' } });
}
try {
  // Build explicitly, then avoid lifecycle chatter in npm's JSON manifest.
  run(npm, ['run', 'build'], root);
  const [manifest] = JSON.parse(run(npm, ['pack', '--ignore-scripts', '--json', '--pack-destination', temporary], root));
  const paths = manifest.files.map((entry) => entry.path);
  for (const required of ['dist/cli/main.js', 'templates/claude/SKILL.md', 'LICENSE', 'THIRD_PARTY_NOTICES.md', 'README.md']) {
    assert.ok(paths.includes(required), `Missing package file: ${required}`);
  }
  for (const locale of ['zh-CN', 'zh-TW', 'ja', 'ko', 'de', 'fr', 'es']) {
    assert.ok(paths.includes(`docs/i18n/README.${locale}.md`), `Missing translated documentation: ${locale}`);
  }
  assert.ok(!paths.some((name) => /^(test|node_modules|src|\.github|\.baton)\//.test(name) || /evidence|implementation-plan|verification\.md|\.jsonl$|(^|\/)\.env/.test(name)), 'Private or development-only content in package');
  const install = path.join(temporary, 'install');
  mkdirSync(install);
  run(npm, ['install', '--prefix', install, '--ignore-scripts', '--no-audit', '--no-fund', path.join(temporary, manifest.filename)], temporary);
  const bin = path.join(install, 'node_modules', 'codebaton', 'dist', 'cli', 'main.js');
  assert.match(run(process.execPath, [bin, '--help'], temporary), /Usage: baton/);
  for (const locale of ['en', 'zh-CN', 'zh-TW', 'ja', 'ko', 'de', 'fr', 'es']) {
    const help = run(process.execPath, [bin, '--lang', locale, '--help'], temporary);
    for (const flag of ['--lang', '--platform', '--dry-run', '--json']) assert.ok(help.includes(flag), `Missing ${flag} in ${locale} help`);
  }
  const pkg = JSON.parse(readFileSync(path.join(root, 'package.json'), 'utf8'));
  assert.equal(run(process.execPath, [bin, '--version'], temporary).trim(), pkg.version);
  const project = path.join(temporary, 'project');
  mkdirSync(project);
  for (const platform of ['codex', 'claude']) {
    run(process.execPath, [bin, 'init', '--platform', platform, ...(platform === 'codex' ? ['--profile', 'pro'] : []), '--yes'], project);
    run(process.execPath, [bin, 'doctor', '--platform', platform], project);
    run(process.execPath, [bin, 'clean', '--platform', platform, '--dry-run'], project);
  }
  console.log(`Package verified: ${manifest.filename}; ${paths.length} files; isolated install and both offline adapters passed.`);
} finally {
  rmSync(temporary, { recursive: true, force: true });
}
