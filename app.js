import * as store from './js/store.js'
import * as notesView from './js/notes-view.js'
import * as editorView from './js/editor-view.js'
import * as editorController from './js/editor-controller.js'
import * as toast from './js/toast.js'
import * as networkStatus from './js/network-status.js'
import * as swStatus from './js/sw-status.js'
import * as install from './js/install.js'

    const $notes = document.querySelector('#notes')
    const $search = document.querySelector('#search')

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

    function createNote() {
      const result = store.createNote()
      commit(result.ok)
      renderNotes()
      editorController.open(result.note.id)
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
      else editorController.open(article.dataset.id)
    })

    $notes.addEventListener('keydown', (event) => {
      const article = event.target.closest('.note')
      if (!article || event.target !== article) return
      if (event.key === 'Enter') editorController.open(article.dataset.id)
      if (event.key === 'Delete') deleteNote(article.dataset.id)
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
    editorController.init({ renderNotes, deleteNote, commit })
    renderNotes()
    commit(store.persist())
    networkStatus.init()
    swStatus.init()
    install.init(() => toast.show('📲 ¡App instalada!'))
