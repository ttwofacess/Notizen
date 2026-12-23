export const TRANSFER_FORMAT = 'notizen-notes'
export const TRANSFER_VERSION = 1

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
