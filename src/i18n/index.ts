import es from './es'
import en from './en'
import fr from './fr'
import pt from './pt'
import it from './it'
import de from './de'
import zhCN from './zh-CN'
import ja from './ja'
import ru from './ru'

export const languages = [
  { id: 'es', name: 'Español', flag: '🇪🇸' },
  { id: 'en', name: 'English', flag: '🇬🇧' },
  { id: 'fr', name: 'Français', flag: '🇫🇷' },
  { id: 'pt', name: 'Português', flag: '🇵🇹' },
  { id: 'it', name: 'Italiano', flag: '🇮🇹' },
  { id: 'de', name: 'Deutsch', flag: '🇩🇪' },
  { id: 'zh-CN', name: '简体中文', flag: '🇨🇳' },
  { id: 'ja', name: '日本語', flag: '🇯🇵' },
  { id: 'ru', name: 'Русский', flag: '🇷🇺' },
] as const

export const translations = {
  es,
  en,
  fr,
  pt,
  it,
  de,
  'zh-CN': zhCN,
  ja,
  ru,
} as const

export type Language = keyof typeof translations
export type TranslationKey = keyof typeof es
