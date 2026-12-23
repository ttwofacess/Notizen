import { normalize, formatRelative } from './format.js'
import { getColorValue } from './colors.js'

const $notes = document.querySelector('#notes')

export function renderNotes(noteList, query) {
  const filtro = normalize(query)
  const visible = noteList
    .filter(note => !filtro || normalize(`${note.title} ${note.content}`).includes(filtro))
    .sort((a, b) => b.updatedAt - a.updatedAt)

  if (!visible.length) {
    const empty = document.createElement('p')
    empty.className = 'empty'
    empty.textContent = filtro ? `No hay notas que coincidan con «${query}»` : 'No tienes notas. ¡Crea la primera!'
    $notes.replaceChildren(empty)
    return
  }

  $notes.replaceChildren(...visible.map(note => {
    const article = document.createElement('article')
    article.className = 'note'
    article.tabIndex = 0
    article.dataset.id = note.id
    article.style.setProperty('--note-color', getColorValue(note.color))

    const title = document.createElement('h2')
    title.textContent = note.title || 'Sin título'
    const content = document.createElement('p')
    content.textContent = note.content
    const time = document.createElement('time')
    time.dateTime = new Date(note.updatedAt).toISOString()
    time.textContent = `Editada ${formatRelative(note.updatedAt)}`
    const remove = document.createElement('button')
    remove.type = 'button'
    remove.className = 'delete'
    remove.setAttribute('aria-label', 'Borrar nota')
    remove.textContent = '🗑'

    article.append(title, content, time, remove)
    return article
  }))
}
