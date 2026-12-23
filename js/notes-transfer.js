import { COLORS } from './colors.js'

export const TRANSFER_FORMAT = 'notizen-notes'
export const TRANSFER_VERSION = 1
export const MAX_IMPORT_MB = 5
export const MAX_IMPORT_BYTES = MAX_IMPORT_MB * 1024 * 1024
const MAX_DATE_MS = 8.64e15
const ISO_UTC_DATE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/

export const TRANSFER_FIELDS = [
  'id',
  'title',
  'content',
  'color',
  'createdAt',
  'updatedAt'
]

export function checkTransferFormat(data) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    return { ok: false, error: 'El archivo no contiene un objeto de exportación válido.' }
  }

  if (data.format !== TRANSFER_FORMAT) {
    return { ok: false, error: 'El archivo no es una exportación de Notizen.' }
  }

  if (data.version !== TRANSFER_VERSION) {
    return { ok: false, error: `Versión de archivo no compatible: ${data.version}. Se admite la versión ${TRANSFER_VERSION}.` }
  }

  if (!Array.isArray(data.notes)) {
    return { ok: false, error: 'El archivo no contiene una lista de notas válida.' }
  }

  return { ok: true }
}

function isValidTimestamp(value) {
  return typeof value === 'number' && Number.isFinite(value) && Math.abs(value) <= MAX_DATE_MS
}

function isValidExportedAt(value) {
  if (typeof value !== 'string' || !ISO_UTC_DATE.test(value)) return false
  const time = Date.parse(value)
  return Number.isFinite(time) && new Date(time).toISOString() === value
}

function validateNote(note, index) {
  const position = index + 1

  if (!note || typeof note !== 'object' || Array.isArray(note)) {
    return { ok: false, error: `La nota ${position} no es un objeto válido.` }
  }
  if (typeof note.id !== 'string' || !note.id.trim()) {
    return { ok: false, error: `La nota ${position} tiene un identificador inválido.` }
  }
  if (typeof note.title !== 'string') {
    return { ok: false, error: `La nota ${position} tiene un título inválido.` }
  }
  if (typeof note.content !== 'string') {
    return { ok: false, error: `La nota ${position} tiene un contenido inválido.` }
  }
  if (typeof note.color !== 'string' || !Object.hasOwn(COLORS, note.color)) {
    return { ok: false, error: `La nota ${position} tiene un color desconocido.` }
  }
  if (!isValidTimestamp(note.createdAt)) {
    return { ok: false, error: `La nota ${position} tiene una fecha de creación inválida.` }
  }
  if (!isValidTimestamp(note.updatedAt)) {
    return { ok: false, error: `La nota ${position} tiene una fecha de modificación inválida.` }
  }
  if (note.updatedAt < note.createdAt) {
    return { ok: false, error: `La nota ${position} tiene una fecha de modificación anterior a la de creación.` }
  }

  return { ok: true }
}

function projectNote(note) {
  return {
    id: note.id,
    title: note.title,
    content: note.content,
    color: note.color,
    createdAt: note.createdAt,
    updatedAt: note.updatedAt
  }
}

export function validateTransferData(data) {
  const format = checkTransferFormat(data)
  if (!format.ok) return format

  if (!isValidExportedAt(data.exportedAt)) {
    return { ok: false, error: 'El archivo tiene una fecha de exportación inválida.' }
  }

  for (let index = 0; index < data.notes.length; index++) {
    const result = validateNote(data.notes[index], index)
    if (!result.ok) return result
  }

  const seenIds = new Set()
  const notes = []
  let duplicates = 0

  for (const note of data.notes) {
    if (seenIds.has(note.id)) {
      duplicates++
      continue
    }
    seenIds.add(note.id)
    notes.push(projectNote(note))
  }

  return { ok: true, notes, duplicates }
}

export async function readTransferFile(file) {
  if (!file) return { ok: false, error: 'No se seleccionó ningún archivo.' }

  if (file.size > MAX_IMPORT_BYTES) {
    return { ok: false, error: `El archivo supera el límite de ${MAX_IMPORT_MB} MiB.` }
  }

  let text
  try {
    text = await file.text()
  } catch {
    return { ok: false, error: 'No se pudo leer el archivo.' }
  }

  let data
  try {
    data = JSON.parse(text)
  } catch {
    return { ok: false, error: 'El archivo no contiene un JSON válido.' }
  }

  return validateTransferData(data)
}

export function buildExportData(notes, now = new Date()) {
  return {
    format: TRANSFER_FORMAT,
    version: TRANSFER_VERSION,
    exportedAt: now.toISOString(),
    notes: notes.map(note => ({
      id: note.id,
      title: note.title,
      content: note.content,
      color: note.color,
      createdAt: note.createdAt,
      updatedAt: note.updatedAt
    }))
  }
}

export function serializeExport(notes, now = new Date()) {
  return JSON.stringify(buildExportData(notes, now), null, 2)
}

export function exportFilename(now = new Date()) {
  return `notizen-notas-${now.toISOString().slice(0, 10)}.json`
}

export function downloadExport(notes, now = new Date()) {
  const blob = new Blob([serializeExport(notes, now)], { type: 'application/json;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = exportFilename(now)
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 0)
  return notes.length
}
