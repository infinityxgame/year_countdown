<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'

type CountdownPart = {
  value: string
  label: string
}

const now = ref(new Date())
type ThemeName = 'violet' | 'ocean' | 'rose' | 'light'
const theme = ref<ThemeName>('violet')

type DailyQuote = { text: string; author: string; work: string; sourceUrl: string }
const dailyQuote = ref<DailyQuote | null>(null)
const quoteLoading = ref(true)
const quoteError = ref(false)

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
    const rows = Array.from(parsed.querySelectorAll('.mw-parser-output table tr'))
    const quoteRow = rows.find((row) => /[«“]/.test(row.textContent ?? ''))
    const cells = quoteRow ? Array.from(quoteRow.querySelectorAll('td, th')) : []
    const cellTexts = cells.map((cell) => (cell.textContent ?? '').replace(/\\s+/g, ' ').trim())
    const text = (cellTexts.find((value) => value.length > 12 && /[«“»”]/.test(value))
      ?? cellTexts.find((value) => value.length > 20) ?? '')
      .replace(/^[«“]+/, '').replace(/[»”]+$/, '').trim()
    const author = cellTexts.find((value) => value.length > 2 && value !== text && !/[«“»”]/.test(value))
      || 'Wikiquote en español'
    if (!text) throw new Error('No se encontró una cita')
    dailyQuote.value = {
      text,
      author,
      work: 'Frase del día · Wikiquote',
      sourceUrl: 'https://es.wikiquote.org/wiki/Wikiquote:Frase_del_día',
    }
  } catch {
    quoteError.value = true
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
    { value: String(months).padStart(2, '0'), label: months === 1 ? 'mes' : 'meses' },
    { value: String(day).padStart(2, '0'), label: day === 1 ? 'día' : 'días' },
    { value: String(hour).padStart(2, '0'), label: 'horas' },
    { value: String(minute).padStart(2, '0'), label: 'minutos' },
    { value: String(second).padStart(2, '0'), label: 'segundos' },
  ]
})

const dateLabel = computed(() => new Intl.DateTimeFormat('es', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
}).format(now.value))

const particles = Array.from({ length: 34 }, (_, index) => ({
  id: index,
  left: `${(index * 37 + 11) % 100}%`,
  top: `${(index * 61 + 7) % 100}%`,
  delay: `-${(index % 13) * 1.7}s`,
  duration: `${9 + (index % 8) * 2}s`,
  size: `${index % 5 === 0 ? 3 : 2}px`,
}))

watch(theme, (value) => {
  localStorage.setItem('year-countdown-theme', value)
})

onMounted(() => {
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
      <a class="brand" href="#" aria-label="Year Countdown, inicio">
        <span class="brand-mark"><span></span><span></span><span></span></span>
        <span>YEAR<span class="brand-light">COUNTDOWN</span></span>
      </a>
      <span class="header-year">{{ year }}</span>
    </header>

    <section class="hero" aria-label="Cuenta atrás para el próximo año">
      <div class="year-lockup">
        <div class="year-number" aria-label="Año actual">
          <span
            v-for="(digit, index) in String(year)"
            :key="index"
            :class="['year-static', { 'year-highlight': index === 3 }]"
          >{{ digit }}</span>
        </div>
        <div class="year-caption">
          <span class="caption-rule"></span>
          <span>UN AÑO EN MOVIMIENTO</span>
          <span class="caption-rule"></span>
        </div>
      </div>

      <div class="countdown-intro">
        <p class="countdown-kicker">EL PRÓXIMO CAPÍTULO COMIENZA EN</p>
        <p class="countdown-date">{{ dateLabel }}</p>
      </div>

      <div class="countdown-grid" role="timer" aria-label="Tiempo restante para Año Nuevo">
        <div v-for="(part, index) in countdown" :key="part.label" class="time-unit">
          <div class="time-value-wrap">
            <span class="time-value">{{ part.value }}</span>
            <span v-if="index < countdown.length - 1" class="time-separator">:</span>
          </div>
          <span class="time-label">{{ part.label }}</span>
        </div>
      </div>

      <section class="year-progress" aria-label="Progreso del año">
        <div class="progress-heading">
          <span>PROGRESO DEL AÑO</span>
          <span class="progress-number">{{ progressLabel }}<small>%</small></span>
        </div>
        <div
          class="progress-track"
          role="progressbar"
          :aria-valuenow="Number(progressLabel)"
          aria-valuemin="0"
          aria-valuemax="100"
          :aria-label="`Año completado: ${progressLabel}%`"
        >
          <div class="progress-fill" :style="{ width: `${progressPercent}%` }">
            <span class="progress-glow"></span>
          </div>
          <span class="progress-marker" :style="{ left: `${progressPercent}%` }"></span>
        </div>
        <div class="progress-foot">
          <span>01 ENE {{ year }}</span>
          <span>31 DIC {{ year }}</span>
        </div>
      </section>

      <section class="daily-quote" aria-label="Frase del día">
        <div class="quote-heading"><span class="quote-ornament">“</span> FRASE DEL DÍA</div>
        <p v-if="quoteLoading" class="quote-status">Consultando Wikiquote…</p>
        <p v-else-if="quoteError || !dailyQuote" class="quote-status">La frase del día no está disponible en este momento.</p>
        <template v-else>
          <blockquote>{{ dailyQuote.text }}</blockquote>
          <div class="quote-attribution">
            <span class="quote-author">{{ dailyQuote.author }}</span>
            <span class="quote-work">{{ dailyQuote.work }}</span>
          </div>
          <a class="quote-source" :href="dailyQuote.sourceUrl" target="_blank" rel="noreferrer">
            VER EN WIKIQUOTE <span aria-hidden="true">↗</span>
          </a>
        </template>
      </section>
    </section>

    <nav class="theme-rail" aria-label="Temas visuales">
      <button v-for="option in [{ id: 'violet', label: 'Violeta espacial', color: '#a98bff' }, { id: 'ocean', label: 'Azul eléctrico', color: '#69baff' }, { id: 'rose', label: 'Rojo carmesí', color: '#ff6687' }, { id: 'light', label: 'Claro', color: '#f1eff8' }]" :key="option.id" type="button" :class="['theme-dot', { active: theme === option.id }]" :style="{ '--dot-color': option.color }" :aria-label="option.label" :aria-pressed="theme === option.id" @click="theme = option.id as ThemeName"><span></span></button>
    </nav>

    <footer class="footer">
      <span>CADA SEGUNDO CUENTA.</span>
      <span class="footer-center"><i></i> {{ year }} <b>—</b> {{ year + 1 }}</span>
      <span>HECHO PARA MIRAR HACIA ADELANTE</span>
    </footer>
  </main>
</template>
