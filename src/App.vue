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
const t = computed(() => translations[language.value])
const startDateLabel = computed(() => new Intl.DateTimeFormat(language.value, { day: '2-digit', month: 'short' }).format(new Date(year.value, 0, 1)).toUpperCase())
const endDateLabel = computed(() => new Intl.DateTimeFormat(language.value, { day: '2-digit', month: 'short' }).format(new Date(year.value, 11, 31)).toUpperCase())

type DailyQuote = { id: string; text: string; author: string; sourceUrl: string }
const dailyQuote = ref<DailyQuote | null>(null)
const quoteLoading = ref(true)
const quoteTranslations = ref<Partial<Record<Language, string>>>({})
const quoteSources = ref<Partial<Record<Language, string>>>({})
const translationReady = ref(false)
let quoteLoadRequestId = 0

const quoteLanguageCodes: Record<Language, string> = {
  es: 'es', en: 'en', fr: 'fr', pt: 'pt', it: 'it', de: 'de',
  'zh-CN': 'cn', ja: 'jp', ru: 'ru',
}

const displayedQuoteText = computed(() =>
  dailyQuote.value ? quoteTranslations.value[language.value] ?? dailyQuote.value.text : '',
)

const displayedQuoteSource = computed(() =>
  dailyQuote.value ? quoteSources.value[language.value] ?? dailyQuote.value.sourceUrl : '',
)

async function loadLocalizedQuoteVersions(quote: DailyQuote) {
  const languagesToLoad = Object.entries(quoteLanguageCodes) as [Language, string][]
  const results = await Promise.allSettled(languagesToLoad.map(async ([locale, code]) => {
    const url = new URL(`https://behindthequotes.com/api/v1/quotes/${quote.id}`)
    url.searchParams.set('lang', code)
    url.searchParams.set('ref', 'year_countdown')
    const response = await fetch(url)
    if (!response.ok) throw new Error(`Quote unavailable in ${locale}`)
    const data = await response.json()
    const item = data.items?.[0] ?? data.item ?? data
    if (typeof item.title !== 'string' || !item.title.trim()) throw new Error('Localized quote missing')
    return { locale, text: item.title.trim(), sourceUrl: typeof item.url === 'string' ? item.url : quote.sourceUrl }
  }))

  const texts: Partial<Record<Language, string>> = {}
  const sources: Partial<Record<Language, string>> = {}
  for (const result of results) {
    if (result.status === 'fulfilled') {
      texts[result.value.locale] = result.value.text
      sources[result.value.locale] = result.value.sourceUrl
    }
  }
  if (!texts.es) texts.es = quote.text
  if (!sources.es) sources.es = quote.sourceUrl
  quoteTranslations.value = texts
  quoteSources.value = sources
  translationReady.value = true
}

async function loadDailyQuote() {
  const requestId = ++quoteLoadRequestId
  quoteLoading.value = true
  translationReady.value = false
  quoteTranslations.value = {}
  quoteSources.value = {}

  try {
    const url = new URL('https://behindthequotes.com/api/v1/quotes/today')
    url.searchParams.set('lang', 'es')
    url.searchParams.set('ref', 'year_countdown')
    const response = await fetch(url)
    if (!response.ok) throw new Error('Behind the Quotes unavailable')
    const data = await response.json()
    const item = data.items?.find((entry: any) =>
      typeof entry.id === 'string' && typeof entry.title === 'string' && entry.title.trim().length > 12
      && typeof entry.speaker?.name === 'string' && entry.speaker.name.trim(),
    )
    if (!item) throw new Error('No attributed daily quote available')
    const quote: DailyQuote = {
      id: item.id,
      text: item.title.trim(),
      author: item.speaker.name.trim(),
      sourceUrl: item.url,
    }
    if (requestId !== quoteLoadRequestId) return
    dailyQuote.value = quote
    await loadLocalizedQuoteVersions(quote)
  } catch {
    // Wikiquote remains the final fallback when the daily quote API is unavailable.
    try {
      const params = new URLSearchParams({
        action: 'parse',
        page: 'Wikiquote:Frase del día/Frase del día',
        prop: 'text',
        format: 'json',
        formatversion: '2',
        origin: '*',
      })
      const response = await fetch('https://es.wikiquote.org/w/api.php?' + params.toString())
      if (!response.ok) throw new Error('Wikiquote unavailable')
      const data = await response.json()
      const parsed = document.createElement('div')
      parsed.innerHTML = data.parse?.text ?? ''
      parsed.querySelectorAll('sup, .mw-editsection, style, script').forEach((node) => node.remove())
      const rows = Array.from(parsed.querySelectorAll('.mw-parser-output table tr'))
      const selected = rows.map((row) => {
        const cells = Array.from(row.querySelectorAll('td, th'))
        const values = cells.map((cell) => (cell.textContent ?? '').replace(/\\s+/g, ' ').trim())
        const text = (values.find((value) => value.length > 12 && /[«“»”]/.test(value))
          ?? values.find((value) => value.length > 20 && /[.!?…]$/.test(value)) ?? '')
          .replace(/^[«“]+/, '').replace(/[»”]+$/, '').trim()
        const author = values.find((value) => isValidAuthor(value, text)) ?? ''
        const authorLink = Array.from(row.querySelectorAll('a')).find((link) =>
          (link.textContent ?? '').replace(/\\s+/g, ' ').trim() === author,
        ) as HTMLAnchorElement | undefined
        const sourceUrl = authorLink?.getAttribute('href')
          ? new URL(authorLink.getAttribute('href')!, 'https://es.wikiquote.org').toString()
          : 'https://es.wikiquote.org/wiki/Wikiquote:Frase_del_d%C3%ADa/Frase_del_d%C3%ADa'
        return { text, author, sourceUrl }
      }).find((candidate) => candidate.text.length > 12 && isValidAuthor(candidate.author, candidate.text))
      if (!selected) throw new Error('No attributed Wikiquote entry')
      dailyQuote.value = { id: 'wikiquote-daily', ...selected }
      quoteTranslations.value = { es: selected.text }
      quoteSources.value = { es: selected.sourceUrl }
      translationReady.value = true
    } catch {
      dailyQuote.value = null
      translationReady.value = true
    }
  } finally {
    if (requestId === quoteLoadRequestId) quoteLoading.value = false
  }
}

function isValidAuthor(value: string, quoteText: string): boolean {
  const author = value.replace(/\s+/g, ' ').trim()
  if (author.length < 3 || author.length > 90 || author === quoteText) return false
  if (/[«“»”]/.test(author)) return false
  return !/^(autor desconocido|anónimo|anonimo|desconocido|wikiquote|fuente|referencias?|editar)$/i.test(author)
}

async function loadDailyQuote() {
  quoteLoading.value = true
  try {
    const params = new URLSearchParams({
      action: 'parse',
      page: 'Wikiquote:Frase del día/Frase del día',
      prop: 'text',
      format: 'json',
      formatversion: '2',
      origin: '*',
    })
    const response = await fetch('https://es.wikiquote.org/w/api.php?' + params.toString())
    if (!response.ok) throw new Error('Wikiquote no disponible')
    const data = await response.json()
    const parsed = document.createElement('div')
    parsed.innerHTML = data.parse?.text ?? ''
    parsed.querySelectorAll('sup, .mw-editsection, style, script').forEach((node) => node.remove())

    const candidates = Array.from(parsed.querySelectorAll('.mw-parser-output table tr'))
      .map((row) => {
        const cells = Array.from(row.querySelectorAll('td, th'))
        const cellTexts = cells.map((cell) => (cell.textContent ?? '').replace(/\s+/g, ' ').trim())
        const text = (cellTexts.find((value) => value.length > 12 && /[«“»”]/.test(value))
          ?? cellTexts.find((value) => value.length > 20 && /[.!?…]$/.test(value)) ?? '')
          .replace(/^[«“]+/, '').replace(/[»”]+$/, '').trim()
        const author = cellTexts.find((value) => isValidAuthor(value, text)) ?? ''
        const authorLink = Array.from(row.querySelectorAll('a')).find((link) =>
          (link.textContent ?? '').replace(/\s+/g, ' ').trim() === author,
        ) as HTMLAnchorElement | undefined
        const sourceUrl = authorLink?.getAttribute('href')
          ? new URL(authorLink.getAttribute('href')!, 'https://es.wikiquote.org').toString()
          : 'https://es.wikiquote.org/wiki/Wikiquote:Frase_del_d%C3%ADa/Frase_del_d%C3%ADa'
        return { text, author, sourceUrl }
      })
      .filter((candidate) => candidate.text.length > 12 && isValidAuthor(candidate.author, candidate.text))

    const selected = candidates[0]
    if (!selected) throw new Error('No hay una frase con autor identificable')
    dailyQuote.value = selected
  } catch {
    // Segunda fuente online: mantiene las citas atribuidas sin depender de un catálogo local.
    try {
      const fallbackUrl = new URL('https://behindthequotes.com/api/v1/quotes/random')
      fallbackUrl.searchParams.set('lang', 'es')
      fallbackUrl.searchParams.set('count', '1')
      fallbackUrl.searchParams.set('ref', 'year_countdown')
      const fallbackResponse = await fetch(fallbackUrl)
      if (!fallbackResponse.ok) throw new Error('Fuente alternativa no disponible')
      const fallbackData = await fallbackResponse.json()
      const item = fallbackData.items?.find((entry: any) =>
        typeof entry.title === 'string' && entry.title.trim().length > 12
        && typeof entry.speaker?.name === 'string' && isValidAuthor(entry.speaker.name, entry.title),
      )
      if (!item || typeof item.url !== 'string') throw new Error('La fuente alternativa no devolvió una cita atribuida')
      dailyQuote.value = { text: item.title.trim(), author: item.speaker.name.trim(), sourceUrl: item.url }
    } catch {
      dailyQuote.value = null
    }
  } finally {
    quoteLoading.value = false
    void translateDailyQuote()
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
  localStorage.setItem('year-countdown-language', value)
  languageMenuOpen.value = false
  document.documentElement.lang = value
  void translateDailyQuote()
})

watch(theme, (value) => {
  localStorage.setItem('year-countdown-theme', value)
})

onMounted(() => {
  const savedLanguage = localStorage.getItem('year-countdown-language') as Language | null
  if (savedLanguage && savedLanguage in translations) language.value = savedLanguage
  document.documentElement.lang = language.value

  const savedTheme = localStorage.getItem('year-countdown-theme') as ThemeName | null
  if (savedTheme && ['violet', 'ocean', 'rose', 'light'].includes(savedTheme)) {
    theme.value = savedTheme
  }

  void loadDailyQuote()

  clock = setInterval(() => {
    now.value = new Date()
  }, 250)
})

onUnmounted(() => {
  if (clock) clearInterval(clock)
})
</script>

<template>
  <main :class="['page-shell', `theme-${theme}`]">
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
        <p v-else-if="!translationReady" class="quote-status">{{ t.loading }}</p>
        <template v-else-if="translationReady">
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
