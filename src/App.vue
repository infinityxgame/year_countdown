<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { languages, translations, type Language } from './i18n'
import skillsNoteArrow from './images/skills-note-arrow.svg'

type CountdownPart = {
  value: string
  label: string
}

const now = ref(new Date())
type ThemeName = 'violet' | 'ocean' | 'rose' | 'light'
const theme = ref<ThemeName>('violet')
const pullDistance = ref(0)
const pullOffsetX = ref(0)
const pullAngle = ref(0)
const pullActive = ref(false)
const pullHintVisible = ref(true)
let pullHintTimer: ReturnType<typeof setTimeout> | undefined
let pullStartX = 0
let pullStartY = 0
let pullAnimationFrame = 0

const themeCycle: ThemeName[] = ['violet', 'ocean', 'rose', 'light']

// A long, relaxed cord: its endpoint is mathematically tied to the handle center.
// The curve bows gently at rest and trails opposite the pull, like a soft hanging cord.
const pullCordPath = computed(() => {
  const dx = pullOffsetX.value
  const endX = 55 + dx
  const endY = 112 + pullDistance.value
  const direction = dx === 0 ? 1 : Math.sign(dx)
  const bow = Math.min(13, 4 + Math.abs(dx) * 0.13 + Math.abs(pullDistance.value) * 0.035)
  const firstX = 55 - dx * 0.08 - direction * bow * 0.35
  const secondX = endX - dx * 0.16 + direction * bow
  return `M 55 0 C ${firstX} ${endY * 0.34}, ${secondX} ${endY * 0.68}, ${endX} ${endY}`
})

function advanceTheme(): void {
  const currentIndex = themeCycle.indexOf(theme.value)
  theme.value = themeCycle[(currentIndex + 1) % themeCycle.length]
}

function startThemePull(event: PointerEvent): void {
  if (event.button !== 0) return
  event.preventDefault()
  if (pullHintTimer) clearTimeout(pullHintTimer)
  pullHintVisible.value = false
  if (pullAnimationFrame) cancelAnimationFrame(pullAnimationFrame)
  pullStartX = event.clientX
  pullStartY = event.clientY
  pullDistance.value = 0
  pullOffsetX.value = 0
  pullAngle.value = 0
  pullActive.value = true
  ;(event.currentTarget as HTMLButtonElement).setPointerCapture(event.pointerId)
}

function moveThemePull(event: PointerEvent): void {
  if (!pullActive.value) return
  const deltaX = Math.max(-90, Math.min(90, event.clientX - pullStartX))
  const deltaY = Math.max(-28, Math.min(110, event.clientY - pullStartY))
  pullOffsetX.value = deltaX
  pullDistance.value = deltaY
  pullAngle.value = -Math.atan2(deltaX, Math.max(18, 38 + deltaY)) * (180 / Math.PI) * 0.78
}

function animatePullReturn(): void {
  if (pullAnimationFrame) cancelAnimationFrame(pullAnimationFrame)

  // The pull stores tension in the cord. A damped spring releases that
  // tension, producing stronger and longer rebounds for deeper pulls.
  let y = pullDistance.value
  let x = pullOffsetX.value
  let velocityY = 0
  let velocityX = 0
  let previousTime = performance.now()
  const stiffness = 190
  const damping = 13
  const horizontalStiffness = 165
  const horizontalDamping = 14

  const frame = (time: number) => {
    const elapsed = Math.min((time - previousTime) / 1000, 0.032)
    previousTime = time
    const steps = Math.max(1, Math.ceil(elapsed / (1 / 120)))
    const step = elapsed / steps

    for (let i = 0; i < steps; i += 1) {
      velocityY += (-stiffness * y - damping * velocityY) * step
      velocityX += (-horizontalStiffness * x - horizontalDamping * velocityX) * step
      y += velocityY * step
      x += velocityX * step
    }

    pullDistance.value = y
    pullOffsetX.value = x
    pullAngle.value = -Math.atan2(x, Math.max(18, 38 + y)) * (180 / Math.PI) * 0.78

    if (Math.abs(y) > 0.12 || Math.abs(x) > 0.12 || Math.abs(velocityY) > 1 || Math.abs(velocityX) > 1) {
      pullAnimationFrame = requestAnimationFrame(frame)
    } else {
      pullAnimationFrame = 0
      pullDistance.value = 0
      pullOffsetX.value = 0
      pullAngle.value = 0
      if (pullHintTimer) clearTimeout(pullHintTimer)
      pullHintTimer = setTimeout(() => {
        pullHintVisible.value = true
        pullHintTimer = undefined
      }, 1000)
    }
  }

  pullAnimationFrame = requestAnimationFrame(frame)
}
function finishThemePull(): void {
  if (!pullActive.value) return
  const completed = pullDistance.value >= 20 || Math.abs(pullOffsetX.value) >= 30
  pullActive.value = false
  if (completed) advanceTheme()
  animatePullReturn()
}

function cancelThemePull(): void {
  if (!pullActive.value) return
  pullActive.value = false
  animatePullReturn()
}

function handleThemePullClick(event: MouseEvent): void {
  // Native keyboard activation produces detail=0; pointer activation is handled by dragging.
  if (event.detail === 0) {
    if (pullHintTimer) clearTimeout(pullHintTimer)
    pullHintVisible.value = false
    advanceTheme()
    pullHintTimer = setTimeout(() => {
      pullHintVisible.value = true
      pullHintTimer = undefined
    }, 1000)
  }
}

const language = ref<Language>('en')
const languageMenuOpen = ref(false)

const shortcutsOpen = ref(false)
const shortcutTranslations: Record<Language, { title: string; close: string; themes: string; fullscreen: string; help: string; purple: string; blue: string; red: string; white: string; dismiss: string }> = {
  es: { title: 'Atajos de teclado', close: 'Cerrar', themes: 'Cambiar tema', fullscreen: 'Pantalla completa', help: 'Mostrar atajos', purple: 'Morado', blue: 'Azul', red: 'Rojo', white: 'Blanco', dismiss: 'Pulsa ESC o haz clic fuera para cerrar' },
  en: { title: 'Keyboard shortcuts', close: 'Close', themes: 'Change theme', fullscreen: 'Fullscreen', help: 'Show shortcuts', purple: 'Purple', blue: 'Blue', red: 'Red', white: 'White', dismiss: 'Press ESC or click outside to close' },
  fr: { title: 'Raccourcis clavier', close: 'Fermer', themes: 'Changer de thème', fullscreen: 'Plein écran', help: 'Afficher les raccourcis', purple: 'Violet', blue: 'Bleu', red: 'Rouge', white: 'Blanc', dismiss: 'Appuyez sur Échap ou cliquez à l’extérieur pour fermer' },
  pt: { title: 'Atalhos de teclado', close: 'Fechar', themes: 'Mudar tema', fullscreen: 'Tela cheia', help: 'Mostrar atalhos', purple: 'Roxo', blue: 'Azul', red: 'Vermelho', white: 'Branco', dismiss: 'Pressione ESC ou clique fora para fechar' },
  it: { title: 'Scorciatoie da tastiera', close: 'Chiudi', themes: 'Cambia tema', fullscreen: 'Schermo intero', help: 'Mostra scorciatoie', purple: 'Viola', blue: 'Blu', red: 'Rosso', white: 'Bianco', dismiss: 'Premi ESC o fai clic fuori per chiudere' },
  de: { title: 'Tastenkombinationen', close: 'Schließen', themes: 'Design wechseln', fullscreen: 'Vollbild', help: 'Tastenkombinationen anzeigen', purple: 'Violett', blue: 'Blau', red: 'Rot', white: 'Weiß', dismiss: 'Drücke ESC oder klicke außerhalb zum Schließen' },
  'zh-CN': { title: '键盘快捷键', close: '关闭', themes: '切换主题', fullscreen: '全屏', help: '显示快捷键', purple: '紫色', blue: '蓝色', red: '红色', white: '白色', dismiss: '按 ESC 或点击外部关闭' },
  ja: { title: 'キーボードショートカット', close: '閉じる', themes: 'テーマを変更', fullscreen: '全画面表示', help: 'ショートカットを表示', purple: '紫', blue: '青', red: '赤', white: '白', dismiss: 'ESCキーまたは外側をクリックして閉じる' },
  ru: { title: 'Горячие клавиши', close: 'Закрыть', themes: 'Сменить тему', fullscreen: 'Полный экран', help: 'Показать сочетания', purple: 'Фиолетовый', blue: 'Синий', red: 'Красный', white: 'Белый', dismiss: 'Нажмите ESC или щёлкните снаружи, чтобы закрыть' },
}
const shortcuts = computed(() => shortcutTranslations[language.value])

const isFullscreen = ref(false)
const fullscreenLabels: Record<Language, { enter: string; exit: string }> = {
  es: { enter: 'Activar pantalla completa', exit: 'Salir de pantalla completa' },
  en: { enter: 'Enter fullscreen', exit: 'Exit fullscreen' },
  fr: { enter: 'Passer en plein écran', exit: 'Quitter le plein écran' },
  pt: { enter: 'Ativar tela cheia', exit: 'Sair da tela cheia' },
  it: { enter: 'Attiva schermo intero', exit: 'Esci dallo schermo intero' },
  de: { enter: 'Vollbild aktivieren', exit: 'Vollbild beenden' },
  'zh-CN': { enter: '进入全屏', exit: '退出全屏' },
  ja: { enter: '全画面表示', exit: '全画面表示を終了' },
  ru: { enter: 'Включить полный экран', exit: 'Выйти из полного экрана' },
}
const seoMetadata: Record<Language, [string, string]> = {"es":["Year Countdown — Cada segundo cuenta","Descubre cuánto falta para que termine el año. Sigue la cuenta atrás de Año Nuevo y el progreso del año en tiempo real."],"en":["Year Countdown — Every second counts","See how long remains until the year ends. Follow the New Year countdown and live year progress."],"fr":["Year Countdown — Chaque seconde compte","Découvrez le temps restant avant la fin de l’année. Suivez le compte à rebours du Nouvel An et la progression de l’année en direct."],"pt":["Year Countdown — Cada segundo conta","Veja quanto falta para o fim do ano. Acompanhe a contagem regressiva para o Ano Novo e o progresso do ano em tempo real."],"it":["Year Countdown — Ogni secondo conta","Scopri quanto manca alla fine dell’anno. Segui il conto alla rovescia per il nuovo anno e l’avanzamento dell’anno in tempo reale."],"de":["Year Countdown — Jede Sekunde zählt","Sieh, wie viel Zeit bis zum Jahresende bleibt. Verfolge den Countdown bis Neujahr und den Jahresfortschritt in Echtzeit."],"zh-CN":["Year Countdown — 珍惜每一秒","查看距离新年还有多长时间，实时了解新年倒计时和年度进度。"],"ja":["Year Countdown — 一秒一秒を大切に","新年までの残り時間と一年の進捗をリアルタイムで確認できます。"],"ru":["Year Countdown — Каждая секунда на счету","Узнайте, сколько осталось до конца года. Следите за обратным отсчётом до Нового года и прогрессом года в реальном времени."]}
const fullscreenLabel = computed(() => isFullscreen.value ? fullscreenLabels[language.value].exit : fullscreenLabels[language.value].enter)
const fullscreenExitHint: Record<Language, string> = {
  es: 'Para salir de la pantalla completa, presiona ESC',
  en: 'Press ESC to exit fullscreen',
  fr: 'Appuyez sur Échap pour quitter le plein écran',
  pt: 'Pressione ESC para sair da tela cheia',
  it: 'Premi ESC per uscire dallo schermo intero',
  de: 'Drücke ESC, um den Vollbildmodus zu verlassen',
  'zh-CN': '按 ESC 键退出全屏',
  ja: 'ESCキーを押して全画面表示を終了',
  ru: 'Нажмите ESC, чтобы выйти из полноэкранного режима',
}
const t = computed(() => translations[language.value])
const startDateLabel = computed(() => new Intl.DateTimeFormat(language.value, { day: '2-digit', month: 'short' }).format(new Date(year.value, 0, 1)).toUpperCase())
const endDateLabel = computed(() => new Intl.DateTimeFormat(language.value, { day: '2-digit', month: 'short' }).format(new Date(year.value, 11, 31)).toUpperCase())

type DailyQuote = { id: string; text: string; author: string; sourceUrl: string }
const dailyQuote = ref<DailyQuote | null>(null)
const quoteLoading = ref(true)
const quoteTranslations = ref<Partial<Record<Language, string>>>({})
const translationPromises = new Map<string, Promise<void>>()

const displayedQuoteText = computed(() =>
  dailyQuote.value
    ? (language.value === 'es' ? dailyQuote.value.text : quoteTranslations.value[language.value] ?? dailyQuote.value.text)
    : '',
)
const displayedQuoteSource = computed(() => dailyQuote.value?.sourceUrl ?? '')

const translationLanguageCodes: Record<Language, string> = {
  es: 'es', en: 'en', fr: 'fr', pt: 'pt', it: 'it', de: 'de',
  'zh-CN': 'zh-CN', ja: 'ja', ru: 'ru',
}

function quoteCacheKey(quote: DailyQuote, locale: Language): string {
  return `year-countdown-quote:${encodeURIComponent(quote.text)}:${locale}`
}

function readQuoteTranslation(key: string): string | null {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

function saveQuoteTranslation(key: string, value: string): void {
  try {
    localStorage.setItem(key, value)
  } catch {
    // The quote remains usable when browser storage is unavailable.
  }
}

async function translateQuote(quote: DailyQuote, locale: Language): Promise<void> {
  if (locale === 'es' || quoteTranslations.value[locale]) return

  const cacheKey = quoteCacheKey(quote, locale)
  const cached = readQuoteTranslation(cacheKey)
  if (cached) {
    quoteTranslations.value[locale] = cached
    return
  }

  const pending = translationPromises.get(cacheKey)
  if (pending) return pending

  const task = (async () => {
    try {
      const params = new URLSearchParams({
        q: quote.text,
        langpair: `es|${translationLanguageCodes[locale]}`,
      })
      const response = await fetch(`https://api.mymemory.translated.net/get?${params.toString()}`)
      if (!response.ok) throw new Error('Translation request failed')

      const data = await response.json()
      const translated = data.responseData?.translatedText
      if (data.responseStatus !== 200 || typeof translated !== 'string' || !translated.trim()) {
        throw new Error('No translation returned')
      }

      const decoded = translated.replace(/&amp;/g, '&').replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>')
        .trim()
      if (!decoded) return

      quoteTranslations.value[locale] = decoded
      saveQuoteTranslation(cacheKey, decoded)
    } catch {
      // Keep the original Spanish quote visible if translation is unavailable.
    } finally {
      translationPromises.delete(cacheKey)
    }
  })()

  translationPromises.set(cacheKey, task)
  return task
}

function isValidAuthor(value: string, quoteText: string): boolean {
  const author = value.replace(/\s+/g, ' ').trim()
  if (author.length < 3 || author.length > 90 || author === quoteText) return false
  if (/[«“»”]/.test(author)) return false
  return !/^(autor desconocido|anónimo|anonimo|desconocido|wikiquote|fuente|referencias?|editar)$/i.test(author)
}

function extractDailyQuote(html: string): Omit<DailyQuote, 'id'> | null {
  const parsed = document.createElement('div')
  parsed.innerHTML = html
  parsed.querySelectorAll('sup, .mw-editsection, style, script, .reference').forEach((node) => node.remove())

  const root = parsed.querySelector('.mw-parser-output') ?? parsed
  const sourceUrl = 'https://es.wikiquote.org/wiki/Wikiquote:Frase_del_d%C3%ADa/Frase_del_d%C3%ADa'

  // The daily quote is explicitly enclosed by Wikiquote's opening and closing quotation marks.
  // Extract only the text between those marks; never treat the author's biography as a quote.
  const candidates = Array.from(root.querySelectorAll('tr, blockquote, p'))
  for (const candidate of candidates) {
    const rawText = (candidate.textContent ?? '').replace(/\s+/g, ' ').trim()
    const match = rawText.match(/[«“]([^«»“”]{15,700})[»”]/)
    if (!match) continue

    const text = match[1].replace(/\s+/g, ' ').trim()
    const authorLink = Array.from(candidate.querySelectorAll('a')).find((link) =>
      isValidAuthor(link.textContent ?? '', text)
      && !/^(caballero|español)$/i.test((link.textContent ?? '').trim()),
    ) as HTMLAnchorElement | undefined
    if (!authorLink) continue

    const author = (authorLink.textContent ?? '').replace(/\s+/g, ' ').trim()
    const href = authorLink.getAttribute('href')
    return {
      text,
      author,
      sourceUrl: href ? new URL(href, 'https://es.wikiquote.org').toString() : sourceUrl,
    }
  }

  return null
}

let quoteViewRequest = 0

async function prepareQuoteForLanguage(quote: DailyQuote, locale: Language): Promise<void> {
  const request = ++quoteViewRequest
  quoteLoading.value = true
  if (locale !== 'es') await translateQuote(quote, locale)
  if (request === quoteViewRequest && language.value === locale) {
    quoteLoading.value = false
  }
}

async function loadDailyQuote() {
  quoteLoading.value = true
  dailyQuote.value = null
  quoteTranslations.value = {}
  translationPromises.clear()

  try {
    const params = new URLSearchParams({
      action: 'parse',
      page: 'Wikiquote:Frase del día/Frase del día',
      prop: 'text',
      format: 'json',
      formatversion: '2',
      origin: '*',
    })
    const response = await fetch(`https://es.wikiquote.org/w/api.php?${params.toString()}`)
    if (!response.ok) throw new Error('Wikiquote request failed')

    const data = await response.json()
    if (data.error || typeof data.parse?.text !== 'string') {
      throw new Error('Wikiquote did not return page content')
    }

    const selected = extractDailyQuote(data.parse.text)
    if (!selected) throw new Error('No attributed Wikiquote quote found')

    const quote: DailyQuote = { id: 'wikiquote-daily', ...selected }
    dailyQuote.value = quote
    await prepareQuoteForLanguage(quote, language.value)
  } catch {
    dailyQuote.value = null
    quoteLoading.value = false
  }
}

let clock: ReturnType<typeof setInterval> | undefined

const year = computed(() => now.value.getFullYear())
const yearStart = computed(() => new Date(year.value, 0, 1).getTime())
const nextYearStart = computed(() => new Date(year.value + 1, 0, 1).getTime())
const yearProgress = computed(() => {
  const duration = nextYearStart.value - yearStart.value
  return Math.min(1, Math.max(0, (now.value.getTime() - yearStart.value) / duration))
})
const progressPercent = computed(() => yearProgress.value * 100)
const progressLabel = computed(() => progressPercent.value.toFixed(6))


function updateDocumentMetadata(locale: Language): void {
  const [title, description] = seoMetadata[locale]
  document.title = title
  document.documentElement.lang = locale
  const setMeta = (selector: string, attribute: 'name' | 'property', key: string, content: string) => {
    let element = document.head.querySelector<HTMLMetaElement>(selector)
    if (!element) {
      element = document.createElement('meta')
      element.setAttribute(attribute, key)
      document.head.appendChild(element)
    }
    element.content = content
  }
  setMeta('meta[name="description"]', 'name', 'description', description)
  setMeta('meta[property="og:title"]', 'property', 'og:title', title)
  setMeta('meta[property="og:description"]', 'property', 'og:description', description)
  setMeta('meta[name="twitter:title"]', 'name', 'twitter:title', title)
  setMeta('meta[name="twitter:description"]', 'name', 'twitter:description', description)
  setMeta('meta[property="og:locale"]', 'property', 'og:locale', locale === 'zh-CN' ? 'zh_CN' : locale)
  setMeta('meta[property="og:url"]', 'property', 'og:url', window.location.href)
  setMeta('meta[property="og:image"]', 'property', 'og:image', new URL('/og-image.svg', window.location.origin).href)
  setMeta('meta[name="twitter:image"]', 'name', 'twitter:image', new URL('/og-image.svg', window.location.origin).href)
}
async function toggleFullscreen(): Promise<void> {
  try {
    if (document.fullscreenElement) await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
  } catch {
    // Browser denied fullscreen; keep the regular page usable.
  }
}

function handleKeyboardShortcut(event: KeyboardEvent): void {
  if (event.altKey || event.ctrlKey || event.metaKey) return
  const target = event.target
  if (target instanceof HTMLElement && (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName))) return

  if (event.key === 'F1') {
    event.preventDefault()
    shortcutsOpen.value = !shortcutsOpen.value
    languageMenuOpen.value = false
    return
  }
  if (event.key === 'Escape' && shortcutsOpen.value) {
    shortcutsOpen.value = false
    return
  }
  if (event.repeat) return

  const themes: Record<string, ThemeName> = { '1': 'violet', '2': 'ocean', '3': 'rose', '4': 'light' }
  if (themes[event.key]) {
    theme.value = themes[event.key]
    return
  }
  if (event.key.toLowerCase() === 'f') {
    event.preventDefault()
    void toggleFullscreen()
  }
}

function syncFullscreenState(): void {
  isFullscreen.value = Boolean(document.fullscreenElement)
}

function addCalendarMonths(date: Date, amount: number): Date {
  const result = new Date(date)
  const day = result.getDate()
  result.setDate(1)
  result.setMonth(result.getMonth() + amount)
  const lastDay = new Date(result.getFullYear(), result.getMonth() + 1, 0).getDate()
  result.setDate(Math.min(day, lastDay))
  return result
}

const countdown = computed<CountdownPart[]>(() => {
  const target = new Date(year.value + 1, 0, 1)
  let months = (target.getFullYear() - now.value.getFullYear()) * 12
    + target.getMonth() - now.value.getMonth()

  while (months > 0 && addCalendarMonths(now.value, months).getTime() > target.getTime()) {
    months -= 1
  }

  const monthAnchor = addCalendarMonths(now.value, months)
  let remaining = Math.max(0, target.getTime() - monthAnchor.getTime())
  const day = Math.floor(remaining / 86_400_000)
  remaining -= day * 86_400_000
  const hour = Math.floor(remaining / 3_600_000)
  remaining -= hour * 3_600_000
  const minute = Math.floor(remaining / 60_000)
  remaining -= minute * 60_000
  const second = Math.floor(remaining / 1_000)

  return [
    { value: String(months).padStart(2, '0'), label: months === 1 ? t.value.month : t.value.months },
    { value: String(day).padStart(2, '0'), label: day === 1 ? t.value.day : t.value.days },
    { value: String(hour).padStart(2, '0'), label: t.value.hours },
    { value: String(minute).padStart(2, '0'), label: t.value.minutes },
    { value: String(second).padStart(2, '0'), label: t.value.seconds },
  ]
})

const particles = Array.from({ length: 34 }, (_, index) => ({
  id: index,
  left: `${(index * 37 + 11) % 100}%`,
  top: `${(index * 61 + 7) % 100}%`,
  delay: `-${(index % 13) * 1.7}s`,
  duration: `${9 + (index % 8) * 2}s`,
  size: `${index % 5 === 0 ? 3 : 2}px`,
}))

watch(language, (value) => {
  try { localStorage.setItem('year-countdown-language', value) } catch { /* Storage is optional. */ }
  languageMenuOpen.value = false
  updateDocumentMetadata(value)
  if (dailyQuote.value) void prepareQuoteForLanguage(dailyQuote.value, value)
})

watch(theme, (value) => {
  try { localStorage.setItem('year-countdown-theme', value) } catch { /* Storage is optional. */ }
})

function detectBrowserLanguage(): Language {
  const preferences = navigator.languages?.length ? navigator.languages : [navigator.language]
  for (const preference of preferences) {
    const locale = preference.toLowerCase().replace(/_/g, '-')
    if (locale === 'zh' || locale === 'zh-cn' || locale.startsWith('zh-hans')) return 'zh-CN'
    const exact = (Object.keys(translations) as Language[]).find(
      (supported) => supported.toLowerCase() === locale,
    )
    if (exact) return exact
    const base = locale.split('-')[0]
    const matchingLanguage = (Object.keys(translations) as Language[]).find(
      (supported) => supported.toLowerCase() === base,
    )
    if (matchingLanguage) return matchingLanguage
  }
  return 'en'
}

onMounted(() => {
  let savedLanguage: Language | null = null
  let savedTheme: ThemeName | null = null
  try {
    savedLanguage = localStorage.getItem('year-countdown-language') as Language | null
    savedTheme = localStorage.getItem('year-countdown-theme') as ThemeName | null
  } catch { /* Use browser preferences when storage is unavailable. */ }
  language.value = savedLanguage && savedLanguage in translations
    ? savedLanguage
    : detectBrowserLanguage()
  updateDocumentMetadata(language.value)

  const storedTheme = savedTheme
  if (storedTheme && ['violet', 'ocean', 'rose', 'light'].includes(storedTheme)) {
    theme.value = storedTheme
  }

  document.addEventListener('fullscreenchange', syncFullscreenState)
  window.addEventListener('keydown', handleKeyboardShortcut)
  syncFullscreenState()
  void loadDailyQuote()

  clock = setInterval(() => {
    now.value = new Date()
  }, 250)
})

onUnmounted(() => {
  if (clock) clearInterval(clock)
  if (pullHintTimer) clearTimeout(pullHintTimer)
  document.removeEventListener('fullscreenchange', syncFullscreenState)
  window.removeEventListener('keydown', handleKeyboardShortcut)
})
</script>

<template>
  <main :class="['page-shell', `theme-${theme}`, { 'fullscreen-mode': isFullscreen }]">
    <div class="ambient ambient-one" aria-hidden="true"></div>
    <div class="ambient ambient-two" aria-hidden="true"></div>
    <div class="ambient-grid" aria-hidden="true"></div>
    <div class="particles" aria-hidden="true">
      <span
        v-for="particle in particles"
        :key="particle.id"
        class="particle"
        :style="{
          left: particle.left,
          top: particle.top,
          animationDelay: particle.delay,
          animationDuration: particle.duration,
          width: particle.size,
          height: particle.size,
        }"
      ></span>
    </div>

    <header class="topbar">
      <a class="brand" href="#" :aria-label="t.home">
        <span class="brand-mark"><span></span><span></span><span></span></span>
        <span>{{ t.brand.split(' ')[0] }}<span class="brand-light">{{ t.brand.split(' ')[1] }}</span></span>
      </a>
      <div class="header-actions">
        <button
          class="theme-pull-control"
          :class="{ 'is-pulling': pullActive }"
          type="button"
          :aria-label="shortcuts.themes"
          :title="shortcuts.themes"
          :style="{ '--pull-distance': `${pullDistance}px`, '--pull-x': `${pullOffsetX}px`, '--pull-angle': `${pullAngle}deg` }"
          @pointerdown="startThemePull"
          @pointermove="moveThemePull"
          @pointerup="finishThemePull"
          @pointercancel="cancelThemePull"
          @lostpointercapture="cancelThemePull"
          @click="handleThemePullClick"
        >
          <svg class="theme-pull-rope" viewBox="0 0 110 200" aria-hidden="true">
            <path class="theme-pull-rope-shadow" :d="pullCordPath" />
            <path class="theme-pull-rope-line" :d="pullCordPath" />
          </svg>
          <span class="theme-pull-handle" aria-hidden="true"></span>
          <span v-if="pullHintVisible && !pullActive" class="theme-pull-hint" aria-hidden="true">
            <img :src="skillsNoteArrow" alt="" class="theme-pull-hint-arrow">
            <span class="theme-pull-hint-label">{{ t.pullHint }}</span>
          </span>
        </button>
        <button class="shortcuts-trigger" type="button" :aria-label="shortcuts.help" :title="shortcuts.help" @click="shortcutsOpen = true"><span aria-hidden="true">⌨</span></button>
        <button class="fullscreen-trigger" type="button" :aria-label="fullscreenLabel" :title="fullscreenLabel" @click="toggleFullscreen"><span aria-hidden="true">⛶</span></button>
        <div class="language-picker">
          <button class="language-trigger" type="button" :aria-label="t.language" :aria-expanded="languageMenuOpen" @click="languageMenuOpen = !languageMenuOpen">
            <span v-if="language === 'en'" class="language-code language-code-english">EN</span>
            <span v-else class="language-flag">{{ languages.find((item) => item.id === language)?.flag }}</span>
          </button>
          <div v-if="languageMenuOpen" class="language-menu" role="menu" :aria-label="t.language">
            <button v-for="item in languages" :key="item.id" type="button" role="menuitemradio" :aria-checked="language === item.id" :class="['language-option', { selected: language === item.id }]" @click="language = item.id">
              <span class="language-flag">{{ item.flag }}</span><span>{{ item.name }}</span><span v-if="language === item.id" class="language-check">✓</span>
            </button>
          </div>
        </div>
      </div>
    </header>

    <section class="hero"  :aria-label="t.timer">
      <div class="year-lockup">
        <div class="year-number"  :aria-label="t.currentYear">
          <span
            v-for="(digit, index) in String(year)"
            :key="index"
            :class="['year-static', { 'year-highlight': index === 3 }]"
          >{{ digit }}</span>
        </div>

        <nav class="theme-rail" :aria-label="t.themes">
      <button v-for="option in [{ id: 'violet', label: t.violet, color: '#a98bff' }, { id: 'ocean', label: t.ocean, color: '#69baff' }, { id: 'rose', label: t.rose, color: '#ff6687' }, { id: 'light', label: t.light, color: '#f1eff8' }]" :key="option.id" type="button" :class="['theme-dot', { active: theme === option.id }]" :style="{ '--dot-color': option.color }" :aria-label="option.label" :aria-pressed="theme === option.id" @click="theme = option.id as ThemeName"><span></span></button>
    </nav>

        <div class="year-caption">
          <span class="caption-rule"></span>
          <span>{{ t.yearCaption }}</span>
          <span class="caption-rule"></span>
        </div>
      </div>

      <div class="countdown-intro">
        <p class="countdown-kicker">{{ t.nextChapter }}</p>
      </div>

      <div class="countdown-grid" role="timer" :aria-label="t.timer">
        <div v-for="(part, index) in countdown" :key="part.label" class="time-unit">
          <div class="time-value-wrap">
            <span class="time-value">{{ part.value }}</span>
            <span v-if="index < countdown.length - 1" class="time-separator">:</span>
          </div>
          <span class="time-label">{{ part.label }}</span>
        </div>
      </div>

      <section class="year-progress"  :aria-label="t.yearProgress">
        <div class="progress-heading">
          <span>{{ t.yearProgress }}</span>
          <span class="progress-number">{{ progressLabel }}<small>%</small></span>
        </div>
        <div
          class="progress-track"
          role="progressbar"
          :aria-valuenow="Number(progressLabel)"
          aria-valuemin="0"
          aria-valuemax="100"
          :aria-label="`${t.completed}: ${progressLabel}%`"
        >
          <div class="progress-fill" :style="{ width: `${progressPercent}%` }">
            <span class="progress-glow"></span>
          </div>
          <span class="progress-marker" :style="{ left: `${progressPercent}%` }"></span>
        </div>
        <div class="progress-foot">
          <span>{{ startDateLabel }} {{ year }}</span>
          <span>{{ endDateLabel }} {{ year }}</span>
        </div>
      </section>

      <section class="daily-quote"  :aria-label="t.quote">
        <div class="quote-heading"><span class="quote-ornament">“</span> {{ t.quote }}</div>
        <p v-if="quoteLoading" class="quote-status">{{ t.loading }}</p>
        <p v-else-if="!dailyQuote" class="quote-status">{{ t.unavailable }}</p>
        <template v-else>
          <blockquote>{{ displayedQuoteText }}</blockquote>
          <div class="quote-attribution">
            <a class="quote-author" :href="displayedQuoteSource" target="_blank" rel="noopener noreferrer">{{ dailyQuote.author }}</a>
          </div>
        </template>
      </section>
    </section>

    <div v-if="shortcutsOpen" class="shortcuts-overlay" role="presentation" @click.self="shortcutsOpen = false">
      <section class="shortcuts-modal" role="dialog" aria-modal="true" :aria-labelledby="'shortcuts-title'">
        <button class="shortcuts-close" type="button" :aria-label="shortcuts.close" @click="shortcutsOpen = false">×</button>
        <p class="shortcuts-eyebrow">YEAR COUNTDOWN</p>
        <h2 id="shortcuts-title">{{ shortcuts.title }}</h2>
        <div class="shortcut-list">
          <div class="shortcut-row"><span class="shortcut-keys"><kbd>1</kbd></span><span>{{ shortcuts.themes }} · {{ shortcuts.purple }}</span></div>
          <div class="shortcut-row"><span class="shortcut-keys"><kbd>2</kbd></span><span>{{ shortcuts.themes }} · {{ shortcuts.blue }}</span></div>
          <div class="shortcut-row"><span class="shortcut-keys"><kbd>3</kbd></span><span>{{ shortcuts.themes }} · {{ shortcuts.red }}</span></div>
          <div class="shortcut-row"><span class="shortcut-keys"><kbd>4</kbd></span><span>{{ shortcuts.themes }} · {{ shortcuts.white }}</span></div>
          <div class="shortcut-row"><span class="shortcut-keys"><kbd>F</kbd></span><span>{{ shortcuts.fullscreen }}</span></div>
          <div class="shortcut-row"><span class="shortcut-keys"><kbd>F1</kbd></span><span>{{ shortcuts.help }}</span></div>
        </div>
        <p class="shortcuts-dismiss">{{ shortcuts.dismiss }}</p>
      </section>
    </div>

    <footer class="footer">
      <span v-if="isFullscreen" class="fullscreen-exit-hint">{{ fullscreenExitHint[language] }}</span>
      <span class="footer-center"><i></i> {{ year }} <b>—</b> {{ year + 1 }}</span>
    </footer>
  </main>
</template>
