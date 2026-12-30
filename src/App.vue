<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { languages, translations, type Language } from './i18n'

type CountdownPart = {
  value: string
  label: string
}

const now = ref(new Date())
type ThemeName = 'violet' | 'ocean' | 'rose' | 'light'
const theme = ref<ThemeName>('violet')

const language = ref<Language>('es')
const languageMenuOpen = ref(false)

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
const seoMetadata: Record<Language, { title: string; description: string }> = {"es":["Year Countdown — Cada segundo cuenta","Descubre cuánto falta para que termine el año. Sigue la cuenta atrás de Año Nuevo y el progreso del año en tiempo real."],"en":["Year Countdown — Every second counts","See how long remains until the year ends. Follow the New Year countdown and live year progress."],"fr":["Year Countdown — Chaque seconde compte","Découvrez le temps restant avant la fin de l’année. Suivez le compte à rebours du Nouvel An et la progression de l’année en direct."],"pt":["Year Countdown — Cada segundo conta","Veja quanto falta para o fim do ano. Acompanhe a contagem regressiva para o Ano Novo e o progresso do ano em tempo real."],"it":["Year Countdown — Ogni secondo conta","Scopri quanto manca alla fine dell’anno. Segui il conto alla rovescia per il nuovo anno e l’avanzamento dell’anno in tempo reale."],"de":["Year Countdown — Jede Sekunde zählt","Sieh, wie viel Zeit bis zum Jahresende bleibt. Verfolge den Countdown bis Neujahr und den Jahresfortschritt in Echtzeit."],"zh-CN":["Year Countdown — 珍惜每一秒","查看距离新年还有多长时间，实时了解新年倒计时和年度进度。"],"ja":["Year Countdown — 一秒一秒を大切に","新年までの残り時間と一年の進捗をリアルタイムで確認できます。"],"ru":["Year Countdown — Каждая секунда на счету","Узнайте, сколько осталось до конца года. Следите за обратным отсчётом до Нового года и прогрессом года в реальном времени."]}
const fullscreenLabel = computed(() => isFullscreen.value ? fullscreenLabels[language.value].exit : fullscreenLabels[language.value].enter)
const dayPhase = computed(() => {
  const hour = now.value.getHours()
  if (hour >= 5 && hour < 9) return 'dawn'
  if (hour >= 9 && hour < 17) return 'day'
  if (hour >= 17 && hour < 21) return 'sunset'
  return 'night'
})
const ambientStyle = computed(() => {
  const palettes = {
    dawn: { primary: '#c47c9c', secondary: '#e2a66f', opacity: '.19' },
    day: { primary: '#527fbd', secondary: '#55aaa5', opacity: '.13' },
    sunset: { primary: '#d27650', secondary: '#a44e78', opacity: '.20' },
    night: { primary: '#704bd4', secondary: '#3157a9', opacity: '.16' },
  }
  const palette = palettes[dayPhase.value]
  return { '--ambient-primary': palette.primary, '--ambient-secondary': palette.secondary, '--ambient-opacity': palette.opacity }
})
const t = computed(() => translations[language.value])
const startDateLabel = computed(() => new Intl.DateTimeFormat(language.value, { day: '2-digit', month: 'short' }).format(new Date(year.value, 0, 1)).toUpperCase())
const endDateLabel = computed(() => new Intl.DateTimeFormat(language.value, { day: '2-digit', month: 'short' }).format(new Date(year.value, 11, 31)).toUpperCase())

type DailyQuote = { id: string; text: string; author: string; sourceUrl: string }
const dailyQuote = ref<DailyQuote | null>(null)
const quoteLoading = ref(true)
const quoteTranslations = ref<Partial<Record<Language, string>>>({})
const translationPromises = new Map<string, Promise<void>>()

const displayedQuoteText = computed(() =>
  dailyQuote.value ? quoteTranslations.value[language.value] ?? dailyQuote.value.text : '',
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
    if (language.value !== 'es') void translateQuote(quote, language.value)
  } catch {
    dailyQuote.value = null
  } finally {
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
  document.head.querySelectorAll('link[data-hreflang]').forEach(link => link.remove())
  const locales: Record<Language, string> = { es: 'es', en: 'en', fr: 'fr', pt: 'pt', it: 'it', de: 'de', 'zh-CN': 'zh-CN', ja: 'ja', ru: 'ru' }
  for (const [id, hreflang] of Object.entries(locales)) {
    const link = document.createElement('link')
    link.rel = 'alternate'
    link.hreflang = hreflang
    link.href = window.location.href
    link.dataset.hreflang = id
    document.head.appendChild(link)
  }
  const fallback = document.createElement('link')
  fallback.rel = 'alternate'
  fallback.hreflang = 'x-default'
  fallback.href = window.location.href
  fallback.dataset.hreflang = 'x-default'
  document.head.appendChild(fallback)
}
async function toggleFullscreen(): Promise<void> {
  try {
    if (document.fullscreenElement) await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
  } catch {
    // Browser denied fullscreen; keep the regular page usable.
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
  if (dailyQuote.value) void translateQuote(dailyQuote.value, value)
})

watch(theme, (value) => {
  try { localStorage.setItem('year-countdown-theme', value) } catch { /* Storage is optional. */ }
})

onMounted(() => {
  let savedLanguage: Language | null = null
  let savedTheme: ThemeName | null = null
  try {
    savedLanguage = localStorage.getItem('year-countdown-language') as Language | null
    savedTheme = localStorage.getItem('year-countdown-theme') as ThemeName | null
  } catch { /* Use defaults when storage is unavailable. */ }
  if (savedLanguage && savedLanguage in translations) language.value = savedLanguage
  updateDocumentMetadata(language.value)

  const storedTheme = savedTheme
  if (storedTheme && ['violet', 'ocean', 'rose', 'light'].includes(storedTheme)) {
    theme.value = storedTheme
  }

  document.addEventListener('fullscreenchange', syncFullscreenState)
  syncFullscreenState()
  void loadDailyQuote()

  clock = setInterval(() => {
    now.value = new Date()
  }, 250)
})

onUnmounted(() => {
  if (clock) clearInterval(clock)
  document.removeEventListener('fullscreenchange', syncFullscreenState)
})
</script>

<template>
  <main :class="['page-shell', `theme-${theme}`, `time-${dayPhase}`, { 'fullscreen-mode': isFullscreen }]" :style="ambientStyle">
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

    <nav class="theme-rail" :aria-label="t.themes">
      <button v-for="option in [{ id: 'violet', label: t.violet, color: '#a98bff' }, { id: 'ocean', label: t.ocean, color: '#69baff' }, { id: 'rose', label: t.rose, color: '#ff6687' }, { id: 'light', label: t.light, color: '#f1eff8' }]" :key="option.id" type="button" :class="['theme-dot', { active: theme === option.id }]" :style="{ '--dot-color': option.color }" :aria-label="option.label" :aria-pressed="theme === option.id" @click="theme = option.id as ThemeName"><span></span></button>
    </nav>

    <footer class="footer">
      <span class="footer-center"><i></i> {{ year }} <b>—</b> {{ year + 1 }}</span>
    </footer>
  </main>
</template>
