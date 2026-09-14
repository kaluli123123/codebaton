import assert from 'node:assert/strict';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { allCatalogs, english, environmentLocale, LOCALES, requestedLanguage, translator } from '../src/i18n/index.ts';
import { en, type MessageKey } from '../src/i18n/en.ts';
import { runInit } from '../src/cli/init.ts';
import { runClaudeInit } from '../src/cli/claude-init.ts';
import { runUsage } from '../src/cli/usage.ts';
import { baton, seedSessions, tmpProject } from './helpers.ts';

const placeholders = (text: string) => [...text.matchAll(/\{([A-Za-z][A-Za-z0-9]*)\}/g)].map((match) => match[1]).sort();

test('all eight catalogs have complete keys, exact parameters and untranslated command syntax', () => {
  for (const locale of LOCALES) {
    const catalog = allCatalogs[locale];
    assert.deepEqual(Object.keys(catalog).sort(), Object.keys(en).sort(), locale);
    for (const key of Object.keys(en) as MessageKey[]) {
      assert.ok(catalog[key].trim(), `${locale}.${key}`);
      assert.deepEqual(placeholders(catalog[key]), placeholders(en[key]), `${locale}.${key}`);
      if (key.startsWith('confirm')) assert.ok(catalog[key].includes('[y/N]'), `${locale}.${key}`);
    }
    for (const flag of ['--lang', '--platform', '--profile', '--global', '--yes', '--dry-run', '--fixed', '--online', '--sessions-dir', '--since', '--json', '--help', '--version']) {
      assert.ok(catalog.help.includes(flag), `${locale}: ${flag}`);
    }
    for (const command of ['init', 'doctor', 'usage', 'clean']) assert.ok(catalog.help.includes(command), `${locale}: ${command}`);
    if (locale !== 'en') {
      assert.notEqual(catalog.help, en.help);
      assert.notEqual(catalog.refuseClean, en.refuseClean);
      assert.notEqual(catalog.claudeRuntimeLimit, en.claudeRuntimeLimit);
    }
  }
});

test('translation interpolates once and preserves arbitrary path content', () => {
  const value = '/tmp/No sessions found/{count}/$&/é';
  for (const locale of LOCALES) assert.ok(translator(locale)('wrote', { count: 1, path: value }).includes(value));
  assert.throws(() => english('wrote', { count: 1 }), /Missing message parameter/);
});

test('language selection honors value positions, explicit flags and the end of options', () => {
  assert.equal(environmentLocale('bad'), 'en');
  assert.equal(environmentLocale('zh-TW'), 'zh-TW');
  assert.equal(requestedLanguage(['--lang', 'de', 'init', '--lang=fr']), 'fr');
  assert.equal(requestedLanguage(['--', '--lang', 'ja']), undefined);
  assert.equal(requestedLanguage(['--profile', '--lang=ja']), 'ja');
  assert.equal(requestedLanguage(['--profile=--lang=ja']), undefined);
  assert.equal(requestedLanguage(['--lang']), undefined);
});

test('all eight help languages, precedence, versions and parser errors', () => {
  const cwd = tmpProject();
  try {
    for (const locale of LOCALES) {
      const result = baton(cwd, ['--help', '--lang', locale], { CODEBATON_LANG: 'bad' });
      assert.equal(result.code, 0, result.err);
      assert.equal(result.out, allCatalogs[locale].help);
      const before = baton(cwd, ['--lang=' + locale, '--help'], { CODEBATON_LANG: 'en' });
      assert.equal(before.out, result.out);
      const malformed = baton(cwd, ['--unknown', '--lang', locale], { CODEBATON_LANG: 'en' });
      assert.equal(malformed.code, 2);
      assert.ok(malformed.err.endsWith(allCatalogs[locale].help));
      assert.ok(malformed.err.includes('--unknown'));
    }
    assert.equal(baton(cwd, ['--help'], { CODEBATON_LANG: 'ja' }).out, allCatalogs.ja.help);
    assert.equal(baton(cwd, ['--help'], { CODEBATON_LANG: 'invalid' }).out, en.help);
    assert.equal(baton(cwd, ['--help', '--lang', 'en'], { CODEBATON_LANG: 'ja' }).out, en.help);
    assert.equal(baton(cwd, ['--lang', 'invalid', '--help']).code, 2);
    assert.equal(baton(cwd, ['--lang']).code, 2);
    assert.equal(baton(cwd, ['--lang=']).code, 2);
    assert.equal(baton(cwd, ['--lang', 'ja', 'unknown']).code, 2);
    assert.equal(baton(cwd, ['--lang', 'ja', 'doctor', 'extra']).code, 2);
    assert.equal(baton(cwd, ['--lang', 'ja', 'clean', '--online']).code, 2);
    assert.equal(baton(cwd, ['--lang', 'ja', 'usage', '--platform', 'claude']).code, 2);
    const version = baton(cwd, ['--lang', 'ja', '--version']);
    assert.equal(version.code, 0);
    assert.match(version.out, /^\d+\.\d+\.\d+\n$/);
    const runtime = baton(cwd, ['init', '--lang', 'ja']);
    assert.equal(runtime.code, 1);
    assert.ok(runtime.err.includes(allCatalogs.ja.noProfile));
  } finally { rmSync(cwd, { recursive: true, force: true }); }
});

function tree(root: string): Record<string, string> {
  const result: Record<string, string> = {};
  function visit(directory: string): void {
    for (const item of readdirSync(directory, { withFileTypes: true })) {
      const file = path.join(directory, item.name);
      if (item.isDirectory()) visit(file);
      else {
        const relative = path.relative(root, file);
        let text = readFileSync(file, 'utf8');
        if (relative.endsWith('fingerprint.json') || relative.endsWith('fingerprints/claude.json')) {
          const value = JSON.parse(text); delete value.generatedAt; text = JSON.stringify(value);
        }
        result[relative] = text;
      }
    }
  }
  visit(root);
  return result;
}

test('every language generates identical artifacts, configuration and ownership hashes for both platforms', async () => {
  const cwd = tmpProject();
  let baseline: Record<string, string> | undefined;
  try {
    for (const locale of LOCALES) {
      const common = { cwd, global: false, yes: true, dryRun: false, version: 'test', t: translator(locale), out: () => {} };
      assert.equal(await runInit({ ...common, profile: 'pro' }), 0);
      assert.equal(await runClaudeInit(common), 0);
      const actual = tree(cwd);
      if (baseline) assert.deepEqual(actual, baseline, locale); else baseline = actual;
      for (const item of readdirSync(cwd)) rmSync(path.join(cwd, item), { recursive: true, force: true });
    }
  } finally { rmSync(cwd, { recursive: true, force: true }); }
});

test('all languages preserve usage JSON, English warnings and persisted snapshots', async () => {
  const cwd = tmpProject();
  try {
    const sessionsDir = seedSessions(cwd);
    mkdirSync(path.join(cwd, '.baton'));
    writeFileSync(path.join(cwd, '.baton', 'prices.json'), '{broken');
    let baseline: unknown;
    for (const locale of LOCALES) {
      let output = '';
      await runUsage({ cwd, sessionsDir, json: true, t: translator(locale), out: (line) => { output = line; } });
      const report = JSON.parse(output);
      assert.ok(report.sessions.length > 0);
      assert.ok(report.warnings.length > 0);
      const snapshot = JSON.parse(readFileSync(path.join(cwd, '.baton', 'usage', report.generatedAt.slice(0, 10) + '.json'), 'utf8'));
      assert.deepEqual(snapshot, report);
      delete report.generatedAt;
      if (baseline) assert.deepEqual(report, baseline, locale); else baseline = report;
    }
  } finally { rmSync(cwd, { recursive: true, force: true }); }
});

test('localized common output keeps refusal and ownership safety for both platforms', () => {
  const cwd = tmpProject();
  try {
    for (const platform of ['codex', 'claude']) {
      const profile = platform === 'codex' ? ['--profile', 'pro'] : [];
      const base = ['--lang', 'fr', '--platform', platform];
      const refusal = baton(cwd, ['init', ...base, ...profile]);
      assert.equal(refusal.code, 1);
      assert.ok(refusal.err.includes(platform === 'codex' ? allCatalogs.fr.refuseWriteNoninteractive : allCatalogs.fr.refuseWrite));
      assert.equal(existsSync(path.join(cwd, '.' + platform)), false);
      const preview = baton(cwd, ['init', ...base, ...profile, '--dry-run']);
      assert.equal(preview.code, 0, preview.err);
      assert.equal(existsSync(path.join(cwd, '.' + platform)), false);
      assert.equal(baton(cwd, ['init', ...base, ...profile, '--yes']).code, 0);
      const doctor = baton(cwd, ['doctor', ...base]);
      assert.equal(doctor.code, 0, doctor.err);
      assert.ok(doctor.out.includes(platform === 'codex' ? allCatalogs.fr.doctorTitle : allCatalogs.fr.claudeDoctorTitle));
      const before = tree(cwd);
      const refuseClean = baton(cwd, ['clean', ...base]);
      assert.equal(refuseClean.code, 1);
      assert.ok(refuseClean.err.includes(allCatalogs.fr.refuseClean));
      assert.deepEqual(tree(cwd), before);
      assert.equal(baton(cwd, ['clean', ...base, '--yes']).code, 0);
    }
  } finally { rmSync(cwd, { recursive: true, force: true }); }
});
