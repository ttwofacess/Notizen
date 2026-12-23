import * as store from './store.js'
import * as transfer from './notes-transfer.js'

const $export = document.querySelector('#export-json')
const $import = document.querySelector('#import-json')
const $file = document.querySelector('#import-file')
const $dialog = document.querySelector('#import-dialog')
const $form = document.querySelector('#import-form')
const $fileName = document.querySelector('#import-file-name')
const $summary = document.querySelector('#import-summary')
const $error = document.querySelector('#import-error')
const $cancel = document.querySelector('#import-cancel')
const $confirm = document.querySelector('#import-confirm')

let pendingNotes = null
let fileDuplicates = 0
let expected = null
let lastRequest = 0

function clearError() {
  $error.hidden = true
  $error.textContent = ''
}

function showError(message) {
  $error.textContent = message
  $error.hidden = false
}

function updateSummary(added, omitted) {
  $summary.textContent = `Notas nuevas: ${added}. Duplicados omitidos: ${omitted}.`
}

function openError(fileName, message) {
  pendingNotes = null
  expected = null
  $fileName.textContent = `Archivo: ${fileName}`
  $summary.textContent = ''
  $summary.hidden = true
  $confirm.disabled = true
  showError(message)
  $dialog.showModal()
  $cancel.focus()
}

function openPreview(fileName, result) {
  const preview = store.previewImport(result.notes)
  pendingNotes = result.notes
  fileDuplicates = result.duplicates
  expected = { added: preview.added, skipped: preview.skipped }
  $fileName.textContent = `Archivo: ${fileName}`
  $summary.hidden = false
  updateSummary(preview.added, fileDuplicates + preview.skipped)
  clearError()
  $confirm.disabled = false
  $dialog.showModal()
  $confirm.focus()
}

function resetDialog() {
  pendingNotes = null
  expected = null
  fileDuplicates = 0
  $file.value = ''
  clearError()
  $import.focus()
}

export function init({ render, notify }) {
  $export.addEventListener('click', () => {
    const count = transfer.downloadExport(store.getAllNotes())
    notify(`Exportadas: ${count} ${count === 1 ? 'nota' : 'notas'}`)
  })

  $import.addEventListener('click', () => {
    $file.click()
  })

  $file.addEventListener('change', async () => {
    const file = $file.files?.[0]
    if (!file) return
    const request = ++lastRequest
    let result
    try {
      result = await transfer.readTransferFile(file)
    } finally {
      $file.value = ''
    }
    if (request !== lastRequest) return
    if (!result.ok) {
      openError(file.name, result.error)
      return
    }
    openPreview(file.name, result)
  })

  $cancel.addEventListener('click', () => $dialog.close())

  $dialog.addEventListener('click', (event) => {
    if (event.target === $dialog) $dialog.close()
  })

  $form.addEventListener('submit', (event) => {
    event.preventDefault()
    if (!pendingNotes) return

    const result = store.importNotes(pendingNotes, expected)

    if (!result.ok) {
      showError(result.error || 'No se pudo importar el archivo.')
      $confirm.disabled = false
      return
    }

    if (result.changed) {
      expected = { added: result.added, skipped: result.skipped }
      updateSummary(result.added, fileDuplicates + result.skipped)
      showError('Las notas cambiaron desde la vista previa. Revisá el resumen y confirmá de nuevo.')
      $confirm.disabled = false
      return
    }

    const added = result.added
    const omitted = fileDuplicates + result.skipped
    $dialog.close()
    render()
    notify(`Importadas: ${added}. Omitidas por duplicado: ${omitted}`)
  })

  $dialog.addEventListener('close', resetDialog)
}
