import en from '../translations/en.json'
import es from '../translations/es.json'
import ptBR from '../translations/pt-BR.json'

export type Locale = 'pt-BR' | 'en' | 'es'

export const locales: Array<{ id: Locale; label: string }> = [
  { id: 'pt-BR', label: 'Português' },
  { id: 'en', label: 'English' },
  { id: 'es', label: 'Español' },
]

type TranslationValue = string | Record<string, string>
type Dictionary = Record<string, TranslationValue>

const dictionaries: Record<Locale, Dictionary> = {
  'pt-BR': ptBR as unknown as Dictionary,
  en: en as unknown as Dictionary,
  es: es as unknown as Dictionary,
}

const STORAGE_KEY = 'fordev-locale'

function isLocale(value: unknown): value is Locale {
  return value === 'pt-BR' || value === 'en' || value === 'es'
}

function detectLocale(): Locale {
  if (typeof window === 'undefined') return 'pt-BR'

  try {
    const saved = window.localStorage.getItem(STORAGE_KEY)
    if (isLocale(saved)) return saved
  } catch {
    // localStorage unavailable (restricted private mode)
  }

  const browserLanguage = (navigator.languages?.[0] ?? navigator.language ?? '').toLowerCase()
  if (browserLanguage.startsWith('en')) return 'en'
  if (browserLanguage.startsWith('es')) return 'es'
  return 'pt-BR'
}

export const i18nState = $state<{ locale: Locale }>({ locale: detectLocale() })

export function setLocale(locale: Locale) {
  i18nState.locale = locale
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(STORAGE_KEY, locale)
    } catch {
      // localStorage unavailable (restricted private mode)
    }
  }
  if (typeof document !== 'undefined') {
    document.documentElement.lang = locale
  }
}

export const t = translate

export function translate(key: string, params?: Record<string, string | number>): string {
  const dict = dictionaries[i18nState.locale] ?? dictionaries['pt-BR']
  const fallback = dictionaries['pt-BR']
  const value = dict[key]
  const text = typeof value === 'string' ? value : fallback[key]
  if (typeof text !== 'string') return key
  if (!params) return text

  return text.replace(/\{(\w+)\}/g, (match, name: string) => {
    const replacement = params[name]
    return replacement === undefined ? match : String(replacement)
  })
}

function mapLabel(
  locale: Locale,
  mapKey: 'categoryNames' | 'categoryDescriptions' | 'subcategoryNames',
  key: string,
): string {
  const dict = dictionaries[locale] ?? dictionaries['pt-BR']
  const map = dict[mapKey]
  if (map && typeof map === 'object' && typeof map[key] === 'string') return map[key]
  const fallback = dictionaries['pt-BR'][mapKey]
  if (fallback && typeof fallback === 'object' && typeof fallback[key] === 'string') {
    return fallback[key]
  }
  return key
}

export function categoryLabel(name: string): string {
  return mapLabel(i18nState.locale, 'categoryNames', name)
}

export function categoryDescription(name: string): string {
  return mapLabel(i18nState.locale, 'categoryDescriptions', name)
}

export function subcategoryLabel(name: string): string {
  return mapLabel(i18nState.locale, 'subcategoryNames', name)
}

export function internalToolName(id: string): string {
  return translate(`internal.parent.${id}.name`)
}

export function internalToolDescription(id: string): string {
  return translate(`internal.parent.${id}.description`)
}

export function internalSubToolName(id: string): string {
  return translate(`internal.sub.${id}.name`)
}

export function internalSubToolDescription(id: string): string {
  return translate(`internal.sub.${id}.description`)
}
