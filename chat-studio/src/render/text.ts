/** System font on Apple devices is the one Telegram uses; elsewhere the bundled Inter is the closest. */
export const FAMILY = '-apple-system, "Inter Variable", system-ui, "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif'
export const font = (size: number, weight = 400) => `${weight} ${size}px ${FAMILY}`

let ruler: CanvasRenderingContext2D | null = null
const widths = new Map<string, number>()
/** Widths measured before the font has loaded are wrong: the number is a part of every layout key. */
export let fontVersion = 0
export const forgetWidths = () => { widths.clear(); fontVersion++ }
export function measure(text: string, f: string): number {
  const key = f + '\n' + text
  let w = widths.get(key)
  if (w === undefined) {
    ruler ??= document.createElement('canvas').getContext('2d')!
    ruler.font = f
    w = ruler.measureText(text).width
    if (widths.size > 20000) widths.clear()
    widths.set(key, w)
  }
  return w
}
const segmenter = typeof Intl.Segmenter === 'function' ? new Intl.Segmenter() : null
export const graphemes = (s: string) => (segmenter ? Array.from(segmenter.segment(s), x => x.segment) : Array.from(s))

export interface Line { text: string; w: number }
export function wrap(text: string, max: number, width: (s: string) => number): Line[] {
  const out: Line[] = []
  const push = (s: string) => { const t = s.trimEnd(); out.push({ text: t, w: width(t) }) }
  for (const para of text.split('\n')) {
    let line = ''
    for (const word of para.split(/(?<=\s)(?=\S)/)) {
      if (width((line + word).trimEnd()) <= max) { line += word; continue }
      if (line) { push(line); line = '' }
      if (width(word.trimEnd()) <= max) { line = word; continue }
      for (const g of graphemes(word)) { // a word longer than the line
        if (line && width(line + g) > max) { push(line); line = '' }
        line += g
      }
    }
    push(line)
  }
  return out
}
export function ellipsis(text: string, f: string, max: number): string {
  if (measure(text, f) <= max) return text
  const g = graphemes(text)
  while (g.length && measure(g.join('').trimEnd() + '…', f) > max) g.pop()
  return g.join('').trimEnd() + '…'
}
const EMOJI = /^(?:\p{RI}\p{RI}|[#*0-9]\uFE0F?\u20E3|\p{Emoji_Presentation}[\p{EMod}\u200D\p{Extended_Pictographic}\uFE0F]*|\p{Extended_Pictographic}[\uFE0F\u200D\p{EMod}\p{Extended_Pictographic}]+)$/u
/** One to three emoji alone are shown large and without a bubble. */
export function onlyEmoji(text: string): string[] | null {
  const g = graphemes(text.trim()).filter(x => x.trim())
  return g.length > 0 && g.length <= 3 && g.every(x => EMOJI.test(x)) ? g : null
}
