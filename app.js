    const STORAGE_KEY = 'offline-notes'
    const CACHE_PREFIX = 'notas-offline-'
    const COLORS = {
      amarillo: '#fff3b0',
      rosa: '#ffd9e2',
      verde: '#d6f5dd',
      azul: '#d8e9ff',
      morado: '#e9ddff',
      blanco: '#ffffff'
    }
    const EXAMPLE_NOTES = [
      { title: '👋 ¡Bienvenido!', content: 'Esta app funciona sin conexión.\n\nLas notas se guardan en tu navegador (localStorage) y los archivos de la app en la Cache API gracias a un Service Worker.', color: 'amarillo' },
      { title: '✈️ Prueba el modo avión', content: 'Abre DevTools → Application → Service Workers y marca «Offline» (o desconecta el WiFi). Recarga la página: ¡seguirá funcionando!', color: 'azul' },
      { title: '📲 Instálala', content: 'Si tu navegador lo permite aparecerá el botón «Instalar app» arriba. Se abrirá en su propia ventana, como una app nativa.', color: 'verde' },
      { title: '🛒 Lista de la compra', content: '- Leche\n- Pan\n- Café\n- Tomates\n- Aguacates', color: 'rosa' },
      { title: '💡 Idea', content: 'Terminar los 100 proyectos de JavaScript 🚀', color: 'morado' },
      { title: '📚 Para leer', content: 'Ciclo de vida del Service Worker: install → waiting → activate → fetch', color: 'blanco' }
    ]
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

    const relativeTime = new Intl.RelativeTimeFormat('es', { numeric: 'auto' })

    let notes = loadNotes()
    let editingId = null
    let deferredInstallPrompt = null
    let lastDeleted = null
    let toastTimer = null

    // --- Datos ---

    function createExampleNotes() {
      const now = Date.now()
      return EXAMPLE_NOTES.map((note, index) => ({
        id: crypto.randomUUID?.() ?? String(now + index),
        ...note,
        createdAt: now - index * 3_600_000,
        updatedAt: now - index * 3_600_000
      }))
    }

    function loadNotes() {
      try {
        const saved = JSON.parse(localStorage.getItem(STORAGE_KEY))
        if (Array.isArray(saved)) return saved
      } catch { }
      return createExampleNotes()
    }

    function saveNotes() {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(notes))
      } catch {
        showToast('⚠️ No se pudo guardar (almacenamiento lleno o bloqueado)')
      }
    }

    function getNote(id) {
      return notes.find(note => note.id === id)
    }

    // --- Render ---

    function normalize(text) {
      return text.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
    }

    function formatRelative(timestamp) {
      const seconds = Math.round((timestamp - Date.now()) / 1000)
      const units = [['day', 86400], ['hour', 3600], ['minute', 60]]
      for (const [unit, size] of units) {
        if (Math.abs(seconds) >= size) return relativeTime.format(Math.round(seconds / size), unit)
      }
      return 'ahora mismo'
    }

    function renderNotes() {
      const query = normalize($search.value.trim())
      const visible = notes
        .filter(note => !query || normalize(`${note.title} ${note.content}`).includes(query))
        .sort((a, b) => b.updatedAt - a.updatedAt)

      if (!visible.length) {
        const empty = document.createElement('p')
        empty.className = 'empty'
        empty.textContent = query ? `No hay notas que coincidan con «${$search.value}»` : 'No tienes notas. ¡Crea la primera!'
        $notes.replaceChildren(empty)
        return
      }

      $notes.replaceChildren(...visible.map(note => {
        const article = document.createElement('article')
        article.className = 'note'
        article.tabIndex = 0
        article.dataset.id = note.id
        article.style.setProperty('--note-color', COLORS[note.color] ?? COLORS.blanco)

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

    // --- Editor ---

    function renderColorPicker() {
      $colors.replaceChildren(...Object.entries(COLORS).map(([name, value]) => {
        const label = document.createElement('label')
        label.style.setProperty('--swatch', value)
        label.title = name
        label.innerHTML = `<input type="radio" name="color" value="${name}" aria-label="${name}">`
        return label
      }))
    }

    function openEditor(id) {
      const note = getNote(id)
      if (!note) return
      editingId = id
      $title.value = note.title
      $content.value = note.content
      const color = COLORS[note.color] ? note.color : 'blanco'
      $colors.querySelector(`input[value="${color}"]`).checked = true
      $editor.style.setProperty('--note-color', COLORS[color])
      $saved.textContent = ''
      $editor.showModal()
      if (!note.title && !note.content) $title.focus()
    }

    function updateEditingNote(changes) {
      const note = getNote(editingId)
      if (!note) return
      Object.assign(note, changes, { updatedAt: Date.now() })
      saveNotes()
      $saved.textContent = '✓ Guardado'
    }

    function createNote() {
      const now = Date.now()
      const note = { id: crypto.randomUUID?.() ?? String(now), title: '', content: '', color: 'amarillo', createdAt: now, updatedAt: now }
      notes.push(note)
      saveNotes()
      renderNotes()
      openEditor(note.id)
    }

    function deleteNote(id) {
      const index = notes.findIndex(note => note.id === id)
      if (index === -1) return
      lastDeleted = notes[index]
      notes.splice(index, 1)
      saveNotes()
      renderNotes()
      showToast('Nota borrada', { undo: true })
    }

    function undoDelete() {
      if (!lastDeleted) return
      notes.push(lastDeleted)
      lastDeleted = null
      saveNotes()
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
      $editor.style.setProperty('--note-color', COLORS[event.target.value])
    })

    document.querySelector('#delete-note').addEventListener('click', () => {
      const id = editingId
      $editor.close()
      deleteNote(id)
    })

    $editor.addEventListener('close', () => {
      const note = getNote(editingId)
      // Una nota nueva que se cierra vacía no merece la pena guardarla
      if (note && !note.title.trim() && !note.content.trim()) {
        notes = notes.filter(n => n.id !== note.id)
        saveNotes()
      }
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
      if (event.key !== STORAGE_KEY) return
      notes = loadNotes()
      renderNotes()
    })

    renderColorPicker()
    renderNotes()
    saveNotes()
    updateNetworkStatus()
    registerServiceWorker()
