import { COLORS, getColorValue } from './colors.js'

const $editor = document.querySelector('#editor')
const $title = document.querySelector('#note-title')
const $content = document.querySelector('#note-content')
const $colors = document.querySelector('#colors')
const $saved = document.querySelector('#saved')

export function initColorPicker() {
  $colors.replaceChildren(...Object.entries(COLORS).map(([name, value]) => {
    const label = document.createElement('label')
    label.style.setProperty('--swatch', value)
    label.title = name
    label.innerHTML = `<input type="radio" name="color" value="${name}" aria-label="${name}">`
    return label
  }))
}

export function open(note) {
  $title.value = note.title
  $content.value = note.content
  const color = COLORS[note.color] ? note.color : 'blanco'
  $colors.querySelector(`input[value="${color}"]`).checked = true
  $editor.style.setProperty('--note-color', getColorValue(color))
  $saved.textContent = ''
  $editor.showModal()
  if (!note.title && !note.content) $title.focus()
}

export function close() {
  $editor.close()
}

export function setColor(color) {
  $editor.style.setProperty('--note-color', getColorValue(color))
}

export function setSaved(text) {
  $saved.textContent = text
}

export function getFields() {
  return { title: $title.value, content: $content.value }
}

export function getRoot() {
  return { title: $title, content: $content, colors: $colors }
}
