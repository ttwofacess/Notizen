import * as store from './store.js'
import * as notesView from './notes-view.js'
import * as toast from './toast.js'

const $notes = document.querySelector('#notes')
const $search = document.querySelector('#search')

let lastDeleted = null
let openEditor = () => {}

export function commit(ok) {
  if (!ok) toast.show('⚠️ No se pudo guardar (almacenamiento lleno o bloqueado)')
}

export function render() {
  notesView.renderNotes(store.getAllNotes(), $search.value.trim())
}

function create() {
  const result = store.createNote()
  commit(result.ok)
  render()
  openEditor(result.note.id)
}

function deleteNote(id) {
  const result = store.removeNote(id)
  if (!result.removed) return
  lastDeleted = result.removed
  commit(result.ok)
  render()
  toast.show('Nota borrada', { undo: true })
}

export function undo() {
  if (!lastDeleted) return
  commit(store.restoreNote(lastDeleted).ok)
  lastDeleted = null
  render()
  toast.hide()
}

function reload() {
  store.reload()
  render()
}

export function init({ openEditor: open }) {
  openEditor = open

  $notes.addEventListener('click', (event) => {
    const article = event.target.closest('.note')
    if (!article) return
    if (event.target.closest('.delete')) deleteNote(article.dataset.id)
    else openEditor(article.dataset.id)
  })

  $notes.addEventListener('keydown', (event) => {
    const article = event.target.closest('.note')
    if (!article || event.target !== article) return
    if (event.key === 'Enter') openEditor(article.dataset.id)
    if (event.key === 'Delete') deleteNote(article.dataset.id)
  })

  document.querySelector('#new-note').addEventListener('click', create)
  $search.addEventListener('input', render)
  toast.onUndo(undo)

  // Si editas en otra pestaña, esta se actualiza sola
  window.addEventListener('storage', (event) => {
    if (event.key !== store.STORAGE_KEY) return
    reload()
  })
}

export { deleteNote as delete }
