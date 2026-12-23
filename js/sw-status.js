const CACHE_PREFIX = 'notas-offline-'
const SW_STATES = {
  installing: ['Instalando…', 'busy'],
  installed: ['Instalado, esperando…', 'busy'],
  activating: ['Activando…', 'busy'],
  activated: ['Activo', 'ok'],
  redundant: ['Reemplazado', 'warn']
}

const $sw = document.querySelector('#sw-status')
const $cache = document.querySelector('#cache-status')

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

async function register() {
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

export function init() {
  register()
}
