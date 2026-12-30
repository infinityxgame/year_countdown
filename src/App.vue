<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { quotes } from './data/quotes'

type CountdownPart = {
  value: string
  label: string
}

const now = ref(new Date())
type ThemeName = 'violet' | 'ocean' | 'rose' | 'light'
const theme = ref<ThemeName>('violet')

const languages = [
  { id: 'es', name: 'Español', flag: '🇪🇸' }, { id: 'en', name: 'English', flag: '🇬🇧' },
  { id: 'fr', name: 'Français', flag: '🇫🇷' }, { id: 'pt', name: 'Português', flag: '🇵🇹' },
  { id: 'it', name: 'Italiano', flag: '🇮🇹' }, { id: 'de', name: 'Deutsch', flag: '🇩🇪' },
  { id: 'zh-CN', name: '简体中文', flag: '🇨🇳' }, { id: 'ja', name: '日本語', flag: '🇯🇵' },
  { id: 'ru', name: 'Русский', flag: '🇷🇺' },
] as const
const translations = {"es":{"brand":"YEAR COUNTDOWN","home":"Year Countdown, inicio","language":"Idioma","currentYear":"Año actual","yearCaption":"UN AÑO EN MOVIMIENTO","nextChapter":"EL PRÓXIMO CAPÍTULO COMIENZA EL","months":"MESES","month":"MES","days":"DÍAS","day":"DÍA","hours":"HORAS","minutes":"MINUTOS","seconds":"SEGUNDOS","timer":"Tiempo restante para Año Nuevo","yearProgress":"PROGRESO DEL AÑO","completed":"Año completado","quote":"FRASE DEL DÍA","loading":"Cargando frase…","unavailable":"La frase del día no está disponible en este momento.","themes":"Temas visuales","violet":"Violeta espacial","ocean":"Azul eléctrico","rose":"Rojo carmesí","light":"Claro"},"en":{"brand":"YEAR COUNTDOWN","home":"Year Countdown, home","language":"Language","currentYear":"Current year","yearCaption":"A YEAR IN MOTION","nextChapter":"THE NEXT CHAPTER BEGINS IN","months":"MONTHS","month":"MONTH","days":"DAYS","day":"DAY","hours":"HOURS","minutes":"MINUTES","seconds":"SECONDS","timer":"Time remaining until New Year","yearProgress":"YEAR PROGRESS","completed":"Year completed","quote":"QUOTE OF THE DAY","loading":"Loading quote…","unavailable":"The quote of the day is unavailable right now.","themes":"Visual themes","violet":"Space violet","ocean":"Electric blue","rose":"Crimson red","light":"Light"},"fr":{"brand":"YEAR COUNTDOWN","home":"Year Countdown, accueil","language":"Langue","currentYear":"Année actuelle","yearCaption":"UNE ANNÉE EN MOUVEMENT","nextChapter":"LE PROCHAIN CHAPITRE COMMENCE DANS","months":"MOIS","month":"MOIS","days":"JOURS","day":"JOUR","hours":"HEURES","minutes":"MINUTES","seconds":"SECONDES","timer":"Temps restant jusqu’au Nouvel An","yearProgress":"PROGRESSION DE L’ANNÉE","completed":"Année écoulée","quote":"CITATION DU JOUR","loading":"Chargement de la citation…","unavailable":"La citation du jour n’est pas disponible pour le moment.","themes":"Thèmes visuels","violet":"Violet spatial","ocean":"Bleu électrique","rose":"Rouge cramoisi","light":"Clair"},"pt":{"brand":"YEAR COUNTDOWN","home":"Year Countdown, início","language":"Idioma","currentYear":"Ano atual","yearCaption":"UM ANO EM MOVIMENTO","nextChapter":"O PRÓXIMO CAPÍTULO COMEÇA EM","months":"MESES","month":"MÊS","days":"DIAS","day":"DIA","hours":"HORAS","minutes":"MINUTOS","seconds":"SEGUNDOS","timer":"Tempo restante até o Ano Novo","yearProgress":"PROGRESSO DO ANO","completed":"Ano concluído","quote":"FRASE DO DIA","loading":"Carregando frase…","unavailable":"A frase do dia não está disponível no momento.","themes":"Temas visuais","violet":"Violeta espacial","ocean":"Azul elétrico","rose":"Vermelho carmesim","light":"Claro"},"it":{"brand":"YEAR COUNTDOWN","home":"Year Countdown, inizio","language":"Lingua","currentYear":"Anno attuale","yearCaption":"UN ANNO IN MOVIMENTO","nextChapter":"IL PROSSIMO CAPITOLO INIZIA TRA","months":"MESI","month":"MESE","days":"GIORNI","day":"GIORNO","hours":"ORE","minutes":"MINUTI","seconds":"SECONDI","timer":"Tempo rimanente a Capodanno","yearProgress":"PROGRESSO DELL’ANNO","completed":"Anno completato","quote":"CITAZIONE DEL GIORNO","loading":"Caricamento della citazione…","unavailable":"La citazione del giorno non è al momento disponibile.","themes":"Temi visivi","violet":"Viola spaziale","ocean":"Blu elettrico","rose":"Rosso cremisi","light":"Chiaro"},"de":{"brand":"YEAR COUNTDOWN","home":"Year Countdown, Startseite","language":"Sprache","currentYear":"Aktuelles Jahr","yearCaption":"EIN JAHR IN BEWEGUNG","nextChapter":"DAS NÄCHSTE KAPITEL BEGINNT IN","months":"MONATE","month":"MONAT","days":"TAGE","day":"TAG","hours":"STUNDEN","minutes":"MINUTEN","seconds":"SEKUNDEN","timer":"Verbleibende Zeit bis Neujahr","yearProgress":"JAHRESFORTSCHRITT","completed":"Jahr abgeschlossen","quote":"ZITAT DES TAGES","loading":"Zitat wird geladen…","unavailable":"Das Zitat des Tages ist derzeit nicht verfügbar.","themes":"Visuelle Designs","violet":"Weltraumviolett","ocean":"Elektrisches Blau","rose":"Karmesinrot","light":"Hell"},"zh-CN":{"brand":"YEAR COUNTDOWN","home":"Year Countdown，主页","language":"语言","currentYear":"当前年份","yearCaption":"流动中的一年","nextChapter":"距离新篇章开始还有","months":"个月","month":"个月","days":"天","day":"天","hours":"小时","minutes":"分钟","seconds":"秒","timer":"距离新年还剩","yearProgress":"年度进度","completed":"已完成","quote":"每日一句","loading":"正在加载…","unavailable":"暂时无法获取今日句子。","themes":"视觉主题","violet":"星空紫","ocean":"电光蓝","rose":"深红色","light":"浅色"},"ja":{"brand":"YEAR COUNTDOWN","home":"Year Countdown、ホーム","language":"言語","currentYear":"現在の年","yearCaption":"動き続ける一年","nextChapter":"新しい章の始まりまで","months":"か月","month":"か月","days":"日","day":"日","hours":"時間","minutes":"分","seconds":"秒","timer":"新年までの残り時間","yearProgress":"年間の進捗","completed":"経過","quote":"今日の名言","loading":"名言を読み込み中…","unavailable":"今日の名言を現在取得できません。","themes":"ビジュアルテーマ","violet":"スペースバイオレット","ocean":"エレクトリックブルー","rose":"クリムゾンレッド","light":"ライト"},"ru":{"brand":"YEAR COUNTDOWN","home":"Year Countdown, главная","language":"Язык","currentYear":"Текущий год","yearCaption":"ГОД В ДВИЖЕНИИ","nextChapter":"ДО НАЧАЛА НОВОЙ ГЛАВЫ ОСТАЛОСЬ","months":"МЕСЯЦЕВ","month":"МЕСЯЦ","days":"ДНЕЙ","day":"ДЕНЬ","hours":"ЧАСОВ","minutes":"МИНУТ","seconds":"СЕКУНД","timer":"Осталось до Нового года","yearProgress":"ПРОГРЕСС ГОДА","completed":"Год завершён","quote":"ЦИТАТА ДНЯ","loading":"Загрузка цитаты…","unavailable":"Цитата дня сейчас недоступна.","themes":"Визуальные темы","violet":"Космический фиолетовый","ocean":"Электрический синий","rose":"Малиновый","light":"Светлая"}} as const
type Language = keyof typeof translations
const language = ref<Language>('es')
const languageMenuOpen = ref(false)
const t = computed(() => translations[language.value])
const startDateLabel = computed(() => new Intl.DateTimeFormat(language.value, { day: '2-digit', month: 'short' }).format(new Date(year.value, 0, 1)).toUpperCase())
const endDateLabel = computed(() => new Intl.DateTimeFormat(language.value, { day: '2-digit', month: 'short' }).format(new Date(year.value, 11, 31)).toUpperCase())

type DailyQuote = { text: string; author: string }
const dailyQuote = ref<DailyQuote | null>(null)
const quoteLoading = ref(true)
const quoteError = ref(false)

function getAttributedFallback(): DailyQuote {
  const day = new Date()
  const dayIndex = Math.floor(Date.UTC(day.getFullYear(), day.getMonth(), day.getDate()) / 86_400_000)
  const quote = quotes[((dayIndex % quotes.length) + quotes.length) % quotes.length]
  return { text: quote.text, author: quote.author }
}

function isValidAuthor(value: string, quoteText: string): boolean {
  const author = value.replace(/\\s+/g, ' ').trim()
  if (author.length < 3 || author.length > 90 || author === quoteText) return false
  if (/[«“»”]/.test(author)) return false
  return !/^(autor desconocido|anónimo|anonimo|desconocido|wikiquote|fuente|referencias?|editar)$/i.test(author)
}

async function loadDailyQuote() {
  quoteLoading.value = true
  quoteError.value = false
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
        const cellTexts = cells.map((cell) => (cell.textContent ?? '').replace(/\\s+/g, ' ').trim())
        const text = (cellTexts.find((value) => value.length > 12 && /[«“»”]/.test(value))
          ?? cellTexts.find((value) => value.length > 20 && /[.!?…]$/.test(value)) ?? '')
          .replace(/^[«“]+/, '').replace(/[»”]+$/, '').trim()
        const author = cellTexts.find((value) => isValidAuthor(value, text)) ?? ''
        return { text, author }
      })
      .filter((candidate) => candidate.text.length > 12 && isValidAuthor(candidate.author, candidate.text))

    const selected = candidates[0]
    if (!selected) throw new Error('No hay una frase con autor identificable')
    dailyQuote.value = selected
  } catch {
    // Nunca mostramos citas anónimas: si la fuente diaria no aporta autor,
    // usamos una cita editorial alternativa cuya atribución está definida.
    dailyQuote.value = getAttributedFallback()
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
        <span class="header-year">{{ year }}</span>
        <div class="language-picker">
          <button class="language-trigger" type="button" :aria-label="t.language" :aria-expanded="languageMenuOpen" @click="languageMenuOpen = !languageMenuOpen">
            <span class="language-flag">{{ languages.find((item) => item.id === language)?.flag }}</span>
            <span class="language-code">{{ language }}</span><span class="language-chevron">⌄</span>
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
          <blockquote>{{ dailyQuote.text }}</blockquote>
          <div class="quote-attribution">
            <span class="quote-author">{{ dailyQuote.author }}</span>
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
