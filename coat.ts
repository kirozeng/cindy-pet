// Relative luminance in linear sRGB, including saturated custom coat colours.
export function lightness(hex: string) {
  const channel = (at: number) => {
    const n = parseInt(hex.slice(at, at + 2), 16) / 255
    return n <= .04045 ? n / 12.92 : ((n + .055) / 1.055) ** 2.4
  }
  return .2126 * channel(1) + .7152 * channel(3) + .0722 * channel(5)
}
export function contrast(a: string, b: string) {
  const x = lightness(a), y = lightness(b)
  return (Math.max(x, y) + .05) / (Math.min(x, y) + .05)
}
export const ink = (color: string) => lightness(color) > .19 ? '#19171e' : '#fbf9f4'
export const ginger = '#db8a47', charcoal = '#423844'
