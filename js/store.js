export const STORAGE_KEY = 'offline-notes'

const EXAMPLE_NOTES = [
  { title: '👋 ¡Bienvenido!', content: 'Esta app funciona sin conexión.\n\nLas notas se guardan en tu navegador (localStorage) y los archivos de la app en la Cache API gracias a un Service Worker.', color: 'amarillo' },
  { title: '✈️ Prueba el modo avión', content: 'Abre DevTools → Application → Service Workers y marca «Offline» (o desconecta el WiFi). Recarga la página: ¡seguirá funcionando!', color: 'azul' },
  { title: '📲 Instálala', content: 'Si tu navegador lo permite aparecerá el botón «Instalar app» arriba. Se abrirá en su propia ventana, como una app nativa.', color: 'verde' },
  { title: '🛒 Lista de la compra', content: '- Leche\n- Pan\n- Café\n- Tomates\n- Aguacates', color: 'rosa' },
  { title: '💡 Idea', content: 'Terminar los 100 proyectos de JavaScript 🚀', color: 'morado' },
  { title: '📚 Para leer', content: 'Ciclo de vida del Service Worker: install → waiting → activate → fetch', color: 'blanco' }
]

let notes = loadNotes()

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

export function persist() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(notes))
    return true
  } catch {
    return false
  }
}

export function getAllNotes() {
  return notes.slice()
}

export function getNote(id) {
  return notes.find(note => note.id === id)
}

export function createNote() {
  const now = Date.now()
  const note = { id: crypto.randomUUID?.() ?? String(now), title: '', content: '', color: 'amarillo', createdAt: now, updatedAt: now }
  notes.push(note)
  return { note, ok: persist() }
}

export function updateNote(id, changes) {
  const note = getNote(id)
  if (!note) return { note: null, ok: true }
  Object.assign(note, changes, { updatedAt: Date.now() })
  return { note, ok: persist() }
}

export function removeNote(id) {
  const index = notes.findIndex(note => note.id === id)
  if (index === -1) return { removed: null, ok: true }
  const [removed] = notes.splice(index, 1)
  return { removed, ok: persist() }
}

export function restoreNote(note) {
  notes.push(note)
  return { ok: persist() }
}

// Una nota nueva que se cierra vacía no merece la pena guardarla
export function discardIfEmpty(id) {
  const note = getNote(id)
  if (!note || note.title.trim() || note.content.trim()) return { discarded: null, ok: true }
  notes = notes.filter(n => n.id !== id)
  return { discarded: note, ok: persist() }
}

export function reload() {
  notes = loadNotes()
}

function readLatestNotes() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY))
    if (Array.isArray(saved)) return saved
  } catch { }
  return notes.slice()
}

function planImport(currentNotes, importedNotes) {
  const ids = new Set(currentNotes.map(note => note.id))
  const candidates = currentNotes.slice()
  let added = 0
  let skipped = 0

  for (const note of importedNotes) {
    if (ids.has(note.id)) {
      skipped++
      continue
    }
    ids.add(note.id)
    candidates.push(note)
    added++
  }

  return { added, skipped, candidates }
}

export function previewImport(importedNotes) {
  const { added, skipped } = planImport(readLatestNotes(), importedNotes)
  return { added, skipped }
}

export function importNotes(importedNotes, expected = null) {
  const plan = planImport(readLatestNotes(), importedNotes)

  if (expected && (expected.added !== plan.added || expected.skipped !== plan.skipped)) {
    return { ok: true, changed: true, added: plan.added, skipped: plan.skipped }
  }

  if (plan.added === 0) {
    return { ok: true, changed: false, added: 0, skipped: plan.skipped }
  }

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(plan.candidates))
  } catch {
    return { ok: false, error: 'No se pudo guardar (almacenamiento lleno o bloqueado)' }
  }

  notes = plan.candidates
  return { ok: true, changed: false, added: plan.added, skipped: plan.skipped }
}
