import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, mkdirSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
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
  for (const required of ['dist/cli/main.js', 'templates/claude/SKILL.md', 'templates/manual-handoff.md', 'docs/manual-handoff.md', 'docs/evidence-and-compatibility.md', 'LICENSE', 'THIRD_PARTY_NOTICES.md', 'README.md']) {
    assert.ok(paths.includes(required), `Missing package file: ${required}`);
  }
  for (const locale of ['zh-CN', 'zh-TW', 'ja', 'ko', 'de', 'fr', 'es']) {
    assert.ok(paths.includes(`docs/i18n/README.${locale}.md`), `Missing translated documentation: ${locale}`);
  }
  assert.ok(!paths.some((name) => name !== 'docs/evidence-and-compatibility.md' && (/^(test|node_modules|src|\.github|\.baton)\//.test(name) || /evidence|implementation-plan|verification\.md|\.jsonl$|(^|\/)\.env/.test(name))), 'Private or development-only content in package');
  const install = path.join(temporary, 'install');
  mkdirSync(install);
  run(npm, ['install', '--offline', '--prefix', install, '--ignore-scripts', '--no-audit', '--no-fund', path.join(temporary, manifest.filename)], temporary);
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
  const logs = path.join(temporary, 'transcripts');
  mkdirSync(logs);
  const counters = { input_tokens: 3, output_tokens: 5, cache_creation_input_tokens: 7, cache_read_input_tokens: 11 };
  const record = {
    type: 'assistant', sessionId: 'private-session-sentinel', requestId: 'private-request-sentinel',
    cwd: realpathSync(project), isSidechain: false,
    message: { id: 'private-message-sentinel', type: 'message', role: 'assistant', model: 'sonnet', usage: counters,
      content: [{ type: 'text', text: 'private-body-sentinel' }] },
  };
  writeFileSync(path.join(logs, 'synthetic.jsonl'), [
    { ...record, uuid: 'private-row-one' }, { ...record, uuid: 'private-row-two' },
  ].map((row) => JSON.stringify(row)).join('\n') + '\n');
  let baseline;
  for (const locale of ['en', 'zh-CN', 'zh-TW', 'ja', 'ko', 'de', 'fr', 'es']) {
    const output = run(process.execPath, [bin, 'usage', '--platform', 'claude', '--sessions-dir', logs, '--json', '--lang', locale], project);
    const report = JSON.parse(output);
    assert.equal(report.platform, 'claude');
    assert.equal(report.coverage, 'partial');
    assert.deepEqual(report.counters, counters);
    for (const secret of ['private-', logs, realpathSync(project)]) assert.ok(!output.includes(secret), 'Private metadata leaked');
    if (baseline !== undefined) assert.equal(output, baseline, 'Claude JSON must not vary by locale');
    baseline = output;
  }
  assert.equal(existsSync(path.join(project, '.baton', 'usage')), false, 'Claude inspection must not create snapshots');
  console.log(`Package verified: ${manifest.filename}; ${paths.length} files; isolated install, both offline adapters, and eight-locale Claude observed counters passed.`);
} finally {
  rmSync(temporary, { recursive: true, force: true });
}
