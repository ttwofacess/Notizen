import * as store from './store.js'
import * as editorView from './editor-view.js'

const $editor = document.querySelector('#editor')
const $title = document.querySelector('#note-title')
const $content = document.querySelector('#note-content')
const $colors = document.querySelector('#colors')

let editingId = null

export function open(id) {
  const note = store.getNote(id)
  if (!note) return
  editingId = id
  editorView.open(note)
}

export function init({ renderNotes, deleteNote, commit }) {
  function update(changes) {
    const result = store.updateNote(editingId, changes)
    if (!result.note) return
    commit(result.ok)
    editorView.setSaved('✓ Guardado')
  }

  $title.addEventListener('input', () => update({ title: $title.value }))
  $content.addEventListener('input', () => update({ content: $content.value }))

  $colors.addEventListener('change', (event) => {
    update({ color: event.target.value })
    editorView.setColor(event.target.value)
  })

  document.querySelector('#delete-note').addEventListener('click', () => {
    const id = editingId
    editorView.close()
    deleteNote(id)
  })

  $editor.addEventListener('close', () => {
    commit(store.discardIfEmpty(editingId).ok)
    editingId = null
    renderNotes()
  })

  // Click en el fondo (backdrop) del diálogo para cerrarlo
  $editor.addEventListener('click', (event) => {
    if (event.target === $editor) editorView.close()
  })
}
