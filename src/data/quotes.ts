export type DailyQuote = {
  text: string
  author: string
  work: string
  sourceUrl: string
}

// Selección editorial de citas con atribución y referencia consultable.
export const quotes: DailyQuote[] = [
  {
    text: 'El mundo entero es un teatro.',
    author: 'William Shakespeare',
    work: 'Como gustéis',
    sourceUrl: 'https://es.wikiquote.org/wiki/William_Shakespeare',
  },
  {
    text: 'El pasado es un prólogo.',
    author: 'William Shakespeare',
    work: 'La tempestad',
    sourceUrl: 'https://es.wikiquote.org/wiki/William_Shakespeare',
  },
  {
    text: 'La brevedad es el alma del ingenio.',
    author: 'William Shakespeare',
    work: 'Hamlet',
    sourceUrl: 'https://es.wikiquote.org/wiki/William_Shakespeare',
  },
  {
    text: 'Al bien hacer jamás le falta premio.',
    author: 'Miguel de Cervantes',
    work: 'Cita recopilada en Wikiquote',
    sourceUrl: 'https://es.wikiquote.org/wiki/Miguel_de_Cervantes',
  },
  {
    text: 'Cada uno es artífice de su ventura.',
    author: 'Miguel de Cervantes',
    work: 'Don Quijote de la Mancha',
    sourceUrl: 'https://es.wikiquote.org/wiki/Miguel_de_Cervantes',
  },
  {
    text: 'Ayer lloraba el que hoy ríe, y hoy llora el que ayer rió.',
    author: 'Miguel de Cervantes',
    work: 'Cita recopilada en Wikiquote',
    sourceUrl: 'https://es.wikiquote.org/wiki/Miguel_de_Cervantes',
  },
  {
    text: 'Conversar con los de otros siglos es casi lo mismo que viajar.',
    author: 'René Descartes',
    work: 'Cita recopilada en Wikiquote',
    sourceUrl: 'https://es.wikiquote.org/wiki/Ren%C3%A9_Descartes',
  },
  {
    text: 'La diligencia en escuchar es el más breve camino hacia la ciencia.',
    author: 'Juan Luis Vives',
    work: 'Cita recopilada en Wikiquote',
    sourceUrl: 'https://es.wikiquote.org/wiki/Juan_Luis_Vives',
  },
  {
    text: 'Nada es tan fácil ni tan útil como escuchar mucho.',
    author: 'Juan Luis Vives',
    work: 'Cita recopilada en Wikiquote',
    sourceUrl: 'https://es.wikiquote.org/wiki/Juan_Luis_Vives',
  },
]
