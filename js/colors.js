export const COLORS = {
  amarillo: '#fff3b0',
  rosa: '#ffd9e2',
  verde: '#d6f5dd',
  azul: '#d8e9ff',
  morado: '#e9ddff',
  blanco: '#ffffff'
}

export function getColorValue(name) {
  return COLORS[name] ?? COLORS.blanco
}
