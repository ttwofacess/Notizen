import { getColorValue } from './js/colors.js'
import * as store from './js/store.js'
import * as notesView from './js/notes-view.js'
import * as editorView from './js/editor-view.js'

    const CACHE_PREFIX = 'notas-offline-'
    const SW_STATES = {
      installing: ['Instalando…', 'busy'],
      installed: ['Instalado, esperando…', 'busy'],
      activating: ['Activando…', 'busy'],
      activated: ['Activo', 'ok'],
      redundant: ['Reemplazado', 'warn']
    }

    const $notes = document.querySelector('#notes')
    const $search = document.querySelector('#search')
    const $editor = document.querySelector('#editor')
    const $title = document.querySelector('#note-title')
    const $content = document.querySelector('#note-content')
    const $colors = document.querySelector('#colors')
    const $saved = document.querySelector('#saved')
    const $network = document.querySelector('#network-status')
    const $sw = document.querySelector('#sw-status')
    const $cache = document.querySelector('#cache-status')
    const $install = document.querySelector('#install')
    const $toast = document.querySelector('#toast')
    const $toastText = document.querySelector('#toast-text')
    const $toastUndo = document.querySelector('#toast-undo')

    let editingId = null
    let deferredInstallPrompt = null
    let lastDeleted = null
    let toastTimer = null

    // --- Persistencia ---

    function commit(ok) {
      if (!ok) showToast('⚠️ No se pudo guardar (almacenamiento lleno o bloqueado)')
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
      showToast('Nota borrada', { undo: true })
    }

    function undoDelete() {
      if (!lastDeleted) return
      commit(store.restoreNote(lastDeleted).ok)
      lastDeleted = null
      renderNotes()
      hideToast()
    }

    function showToast(message, { undo = false } = {}) {
      $toastText.textContent = message
      $toastUndo.hidden = !undo
      $toast.classList.add('is-visible')
      clearTimeout(toastTimer)
      toastTimer = setTimeout(hideToast, 5000)
    }

    function hideToast() {
      $toast.classList.remove('is-visible')
    }

    // --- Estado de la red ---

    function updateNetworkStatus() {
      // navigator.onLine solo sabe si hay una red, no si hay Internet de verdad
      const online = navigator.onLine
      $network.textContent = online ? 'En línea' : 'Sin conexión'
      $network.dataset.state = online ? 'ok' : 'warn'
      document.body.classList.toggle('is-offline', !online)
    }

    // --- Service Worker ---

    function setSwStatus(text, state) {
      $sw.textContent = `SW: ${text}`
      $sw.dataset.state = state
    }

    function trackWorker(worker) {
      if (!worker) return
      const update = () => {
        const [text, state] = SW_STATES[worker.state] ?? [worker.state, 'busy']
        const controlled = navigator.serviceWorker.controller && worker.state === 'activated'
        setSwStatus(controlled ? 'activo, controla la página' : text, state)
        if (worker.state === 'activated') updateCacheStatus()
      }
      update()
      worker.addEventListener('statechange', update)
    }

    async function updateCacheStatus() {
      if (!('caches' in window)) return
      try {
        const keys = (await caches.keys()).filter(key => key.startsWith(CACHE_PREFIX))
        let total = 0
        for (const key of keys) total += (await (await caches.open(key)).keys()).length
        $cache.hidden = false
        $cache.textContent = `${total} archivos en caché`
        $cache.dataset.state = total ? 'ok' : 'warn'
      } catch {
        $cache.hidden = true
      }
    }

    async function registerServiceWorker() {
      if (!('serviceWorker' in navigator)) {
        setSwStatus('no soportado', 'warn')
        return
      }

      try {
        // Ruta relativa y scope './': el SW solo controla esta carpeta
        const registration = await navigator.serviceWorker.register('./sw.js', { scope: './' })

        // Seguimos al worker más "nuevo" que exista en cada momento
        trackWorker(registration.installing ?? registration.waiting ?? registration.active)
        registration.addEventListener('updatefound', () => trackWorker(registration.installing))

        // controllerchange: un SW nuevo ha empezado a controlar esta página (clients.claim)
        navigator.serviceWorker.addEventListener('controllerchange', () => {
          setSwStatus('activo, controla la página', 'ok')
          updateCacheStatus()
        })
      } catch (error) {
        // Por ejemplo si la página no es un contexto seguro (https o localhost)
        setSwStatus('error al registrar', 'warn')
        console.warn('No se pudo registrar el Service Worker:', error.message)
      }
    }

    // --- Instalación (PWA) ---

    /*
      Cuando el navegador considera que la app es instalable (manifest
      válido + Service Worker + https) lanza 'beforeinstallprompt'.
      Lo guardamos para mostrar nuestro propio botón en lugar del aviso
      por defecto. Solo existe en navegadores basados en Chromium.
    */
    window.addEventListener('beforeinstallprompt', (event) => {
      event.preventDefault()
      deferredInstallPrompt = event
      $install.hidden = false
    })

    $install.addEventListener('click', async () => {
      if (!deferredInstallPrompt) return
      deferredInstallPrompt.prompt()
      const { outcome } = await deferredInstallPrompt.userChoice
      deferredInstallPrompt = null
      $install.hidden = true
      if (outcome === 'accepted') showToast('📲 ¡App instalada!')
    })

    window.addEventListener('appinstalled', () => {
      $install.hidden = true
    })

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
    $toastUndo.addEventListener('click', undoDelete)

    window.addEventListener('online', updateNetworkStatus)
    window.addEventListener('offline', updateNetworkStatus)

    // Si editas en otra pestaña, esta se actualiza sola
    window.addEventListener('storage', (event) => {
      if (event.key !== store.STORAGE_KEY) return
      store.reload()
      renderNotes()
    })

    editorView.initColorPicker()
    renderNotes()
    commit(store.persist())
    updateNetworkStatus()
    registerServiceWorker()
