const $network = document.querySelector('#network-status')

function update() {
  // navigator.onLine solo sabe si hay una red, no si hay Internet de verdad
  const online = navigator.onLine
  $network.textContent = online ? 'En línea' : 'Sin conexión'
  $network.dataset.state = online ? 'ok' : 'warn'
  document.body.classList.toggle('is-offline', !online)
}

export function init() {
  update()
  window.addEventListener('online', update)
  window.addEventListener('offline', update)
}
