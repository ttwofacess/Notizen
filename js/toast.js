const $toast = document.querySelector('#toast')
const $toastText = document.querySelector('#toast-text')
const $toastUndo = document.querySelector('#toast-undo')

let toastTimer = null

export function show(message, { undo = false } = {}) {
  $toastText.textContent = message
  $toastUndo.hidden = !undo
  $toast.classList.add('is-visible')
  clearTimeout(toastTimer)
  toastTimer = setTimeout(hide, 5000)
}

export function hide() {
  $toast.classList.remove('is-visible')
}

export function onUndo(callback) {
  $toastUndo.addEventListener('click', callback)
}
