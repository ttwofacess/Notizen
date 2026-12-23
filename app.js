import { getColorValue } from './js/colors.js'
import * as store from './js/store.js'
import * as notesView from './js/notes-view.js'
import * as editorView from './js/editor-view.js'
import * as toast from './js/toast.js'
import * as networkStatus from './js/network-status.js'
import * as swStatus from './js/sw-status.js'
import * as install from './js/install.js'

    const $notes = document.querySelector('#notes')
    const $search = document.querySelector('#search')
    const $editor = document.querySelector('#editor')
    const $title = document.querySelector('#note-title')
    const $content = document.querySelector('#note-content')
    const $colors = document.querySelector('#colors')
    const $saved = document.querySelector('#saved')

    let editingId = null
    let lastDeleted = null

    // --- Persistencia ---

    function commit(ok) {
      if (!ok) toast.show('⚠️ No se pudo guardar (almacenamiento lleno o bloqueado)')
    }

    // --- Render ---

    function renderNotes() {
      notesView.renderNotes(store.getAllNotes(), $search.value.trim())
    }

    // --- Editor ---

    function openEditor(id) {
      const note = store.getNote(id)
      if (!note) return
      editingId = id
      editorView.open(note)
    }

    function updateEditingNote(changes) {
      const result = store.updateNote(editingId, changes)
      if (!result.note) return
      commit(result.ok)
      $saved.textContent = '✓ Guardado'
    }

    function createNote() {
      const result = store.createNote()
      commit(result.ok)
      renderNotes()
      openEditor(result.note.id)
    }

    function deleteNote(id) {
      const result = store.removeNote(id)
      if (!result.removed) return
      lastDeleted = result.removed
      commit(result.ok)
      renderNotes()
      toast.show('Nota borrada', { undo: true })
    }

    function undoDelete() {
      if (!lastDeleted) return
      commit(store.restoreNote(lastDeleted).ok)
      lastDeleted = null
      renderNotes()
      toast.hide()
    }

    // --- Eventos ---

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

    $title.addEventListener('input', () => updateEditingNote({ title: $title.value }))
    $content.addEventListener('input', () => updateEditingNote({ content: $content.value }))
    $colors.addEventListener('change', (event) => {
      updateEditingNote({ color: event.target.value })
      $editor.style.setProperty('--note-color', getColorValue(event.target.value))
    })

    document.querySelector('#delete-note').addEventListener('click', () => {
      const id = editingId
      $editor.close()
      deleteNote(id)
    })

    $editor.addEventListener('close', () => {
      commit(store.discardIfEmpty(editingId).ok)
      editingId = null
      renderNotes()
    })

    // Click en el fondo (backdrop) del diálogo para cerrarlo
    $editor.addEventListener('click', (event) => {
      if (event.target === $editor) $editor.close()
    })

    document.querySelector('#new-note').addEventListener('click', createNote)
    $search.addEventListener('input', renderNotes)
    toast.onUndo(undoDelete)

    // Si editas en otra pestaña, esta se actualiza sola
    window.addEventListener('storage', (event) => {
      if (event.key !== store.STORAGE_KEY) return
      store.reload()
      renderNotes()
    })

    editorView.initColorPicker()
    renderNotes()
    commit(store.persist())
    networkStatus.init()
    swStatus.init()
    install.init(() => toast.show('📲 ¡App instalada!'))
