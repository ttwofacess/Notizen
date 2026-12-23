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
