import * as store from './js/store.js'
import * as notesView from './js/notes-view.js'
import * as editorView from './js/editor-view.js'
import * as editorController from './js/editor-controller.js'
import * as notesController from './js/notes-controller.js'
import * as toast from './js/toast.js'
import * as networkStatus from './js/network-status.js'
import * as swStatus from './js/sw-status.js'
import * as install from './js/install.js'

    const $search = document.querySelector('#search')

    // --- Persistencia ---

    function commit(ok) {
      if (!ok) toast.show('⚠️ No se pudo guardar (almacenamiento lleno o bloqueado)')
    }

    // --- Render ---

    function renderNotes() {
      notesView.renderNotes(store.getAllNotes(), $search.value.trim())
    }

    // --- Arranque ---

    editorView.initColorPicker()
    editorController.init({ renderNotes, deleteNote: notesController.delete, commit })
    notesController.init({ openEditor: editorController.open })
    renderNotes()
    commit(store.persist())
    networkStatus.init()
    swStatus.init()
    install.init(() => toast.show('📲 ¡App instalada!'))
