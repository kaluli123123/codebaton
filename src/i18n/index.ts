import { en, type Catalog, type MessageKey } from './en.ts';
import { catalogs } from './locales.ts';

export const LOCALES = ['en', 'zh-CN', 'zh-TW', 'ja', 'ko', 'de', 'fr', 'es'] as const;
export type Locale = (typeof LOCALES)[number];
export type Translator = (key: MessageKey, params?: Record<string, string | number>) => string;
export const allCatalogs: Record<Locale, Catalog> = { en, ...catalogs };

export function isLocale(value: string | undefined): value is Locale {
  return LOCALES.includes(value as Locale);
}

/** An unsupported environment default must not prevent normal CLI use. */
export function environmentLocale(value = process.env.CODEBATON_LANG): Locale {
  return isLocale(value) ? value : 'en';
}

/** Read only a recognized language option; honor value positions and the -- delimiter. */
export function requestedLanguage(argv: readonly string[]): string | undefined {
  let selected: string | undefined;
  const stringOptions = new Set(['--platform', '--profile', '--sessions-dir', '--since']);
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]!;
    if (arg === '--') break;
    if (arg.startsWith('--lang=')) selected = arg.slice('--lang='.length);
    else if (arg === '--lang') {
      const value = argv[i + 1];
      if (value !== undefined && !value.startsWith('-')) { selected = value; i++; }
    } else if (stringOptions.has(arg) && argv[i + 1] !== undefined && !argv[i + 1]!.startsWith('-')) i++;
  }
  return selected;
}

export function translator(locale: Locale = 'en'): Translator {
  const catalog = allCatalogs[locale];
  return (key, params = {}) => catalog[key].replace(/\{([A-Za-z][A-Za-z0-9]*)\}/g, (placeholder, name: string) => {
    if (!Object.hasOwn(params, name)) throw new Error(`Missing message parameter: ${key}.${name}`);
    return String(params[name]);
  });
}

export const english = translator();
