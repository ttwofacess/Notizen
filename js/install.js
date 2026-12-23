const $install = document.querySelector('#install')

let deferredInstallPrompt = null

/*
  Cuando el navegador considera que la app es instalable (manifest
  válido + Service Worker + https) lanza 'beforeinstallprompt'.
  Lo guardamos para mostrar nuestro propio botón en lugar del aviso
  por defecto. Solo existe en navegadores basados en Chromium.
*/
export function init(onInstalled) {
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
    if (outcome === 'accepted') onInstalled()
  })

  window.addEventListener('appinstalled', () => {
    $install.hidden = true
  })
}
