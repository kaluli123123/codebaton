#!/usr/bin/env node
import { readFileSync } from 'node:fs';
import { environmentLocale, isLocale, LOCALES, requestedLanguage, translator } from '../i18n/index.ts';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { runInit } from './init.ts';
import { runClean } from './clean.ts';
import { runDoctor } from './doctor.ts';
import { runUsage } from './usage.ts';
import { assertPlatform } from '../platform/claude.ts';
import { runClaudeInit } from './claude-init.ts';
import { runClaudeDoctor } from '../check/claude.ts';
import { runClaudeClean } from './claude-clean.ts';
import { claudeUsageInputError, runClaudeUsage } from './claude-usage.ts';

function version(): string {
  const pkg = JSON.parse(readFileSync(path.join(import.meta.dirname, '..', '..', 'package.json'), 'utf8')) as { version: string };
  return pkg.version;
}

export async function main(argv: string[]): Promise<number> {
  let t = translator(environmentLocale());
  const requested = requestedLanguage(argv);
  if (requested !== undefined) {
    if (!isLocale(requested)) {
      process.stderr.write(`baton: ${t('invalidLanguage', { locale: requested, supported: LOCALES.join(', ') })}\n`);
      return 2;
    }
    t = translator(requested);
  }
  try {
    let parsed;
    try {
      parsed = parseArgs({ args: argv, allowPositionals: true, options: {
        lang: { type: 'string' }, platform: { type: 'string' }, profile: { type: 'string' }, global: { type: 'boolean' },
        yes: { type: 'boolean', short: 'y' }, 'dry-run': { type: 'boolean' },
        fixed: { type: 'boolean' }, online: { type: 'boolean' },
        'sessions-dir': { type: 'string' }, since: { type: 'string' }, json: { type: 'boolean' },
        help: { type: 'boolean', short: 'h' }, version: { type: 'boolean', short: 'V' },
      } });
    } catch (error) {
      process.stderr.write(`baton: ${t('invalidArguments', { detail: (error as Error).message })}\n\n${t('help')}`);
      return 2;
    }
    const { values, positionals } = parsed;
    if (values.version) { process.stdout.write(`${version()}\n`); return 0; }
    const command = positionals[0];
    if (values.help || command === undefined) {
      process.stdout.write(t('help'));
      return command === undefined && !values.help ? 2 : 0;
    }
    const allowed: Record<string, string[]> = {
      init: ['platform', 'profile', 'global', 'yes', 'dry-run'],
      doctor: ['platform', 'global', 'fixed', 'online', 'sessions-dir'],
      usage: ['platform', 'since', 'sessions-dir', 'json'],
      clean: ['platform', 'global', 'yes', 'dry-run'],
    };
    if (!Object.hasOwn(allowed, command)) {
      process.stderr.write(`baton: ${t('unknownCommand', { command })}\n\n${t('help')}`);
      return 2;
    }
    if (positionals.length !== 1) {
      process.stderr.write(`baton: ${t('unexpectedPositionals')}\n`);
      return 2;
    }
    for (const key of Object.keys(values)) {
      if (key !== 'lang' && !allowed[command]!.includes(key)) {
        process.stderr.write(`baton: ${t('invalidOption', { option: key, command })}\n`);
        return 2;
      }
    }
    const platform = assertPlatform(values.platform);
    if (platform === 'claude' && command === 'doctor' && (values.fixed !== undefined || values.online !== undefined || values['sessions-dir'] !== undefined)) {
      process.stderr.write(`baton: ${t('unsupportedClaude')}\n`);
      return 2;
    }
    const common = { t, cwd: process.cwd(), out: (line: string) => process.stdout.write(`${line}\n`) };
    if (platform === 'claude') {
      if (command === 'usage') {
        const options = { ...common, sessionsDir: values['sessions-dir'], since: values.since, json: !!values.json };
        const inputError = claudeUsageInputError(options);
        if (inputError) { process.stderr.write(`baton: ${inputError}\n`); return 2; }
        return await runClaudeUsage(options);
      }
      if (command === 'init') return await runClaudeInit({ ...common, profile: values.profile, global: !!values.global, yes: !!values.yes, dryRun: !!values['dry-run'], version: version() });
      if (command === 'doctor') return await runClaudeDoctor({ ...common, global: !!values.global });
      return await runClaudeClean({ ...common, global: !!values.global, yes: !!values.yes, dryRun: !!values['dry-run'], version: version() });
    }
    if (command === 'init') return await runInit({ ...common, profile: values.profile, global: !!values.global, yes: !!values.yes, dryRun: !!values['dry-run'], version: version() });
    if (command === 'clean') return await runClean({ ...common, global: !!values.global, yes: !!values.yes, dryRun: !!values['dry-run'], version: version() });
    if (command === 'doctor') return await runDoctor({ ...common, global: !!values.global, fixed: !!values.fixed, online: !!values.online, sessionsDir: values['sessions-dir'] });
    return await runUsage({ ...common, since: values.since, sessionsDir: values['sessions-dir'], json: !!values.json });
  } catch (error) {
    process.stderr.write(`baton: ${t('error', { detail: error instanceof Error ? error.message : String(error) })}\n`);
    return 1;
  }
}

main(process.argv.slice(2)).then(
  (code) => process.exit(code),
  (error: unknown) => {
    process.stderr.write(`baton: ${error instanceof Error ? error.message : String(error)}\n`);
    process.exit(1);
  },
);
