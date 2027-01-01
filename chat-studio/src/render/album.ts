export interface Cell { x: number; y: number; w: number; h: number }
/** Places several pictures into rows, like an album: rows are as wide as the album, the total is close to the wanted height. */
export function album(ratios: number[], W: number, maxH: number, gap = 2): { cells: Cell[]; h: number } {
  const r = ratios.map(x => Math.min(1.9, Math.max(0.6, x))), n = r.length
  const rowH = (row: number[]) => (W - gap * (row.length - 1)) / row.reduce((a, b) => a + b, 0)
  let best: number[][] = [r], score = Infinity
  const target = Math.min(maxH, W * (n <= 2 ? 0.8 : 1.15))
  const go = (i: number, rows: number[][]) => {
    if (i === n) {
      const hs = rows.map(rowH), h = hs.reduce((a, b) => a + b, 0)
      const s = Math.abs(h - target) + hs.filter(v => v < 62).length * 400 + (Math.max(...hs) - Math.min(...hs)) * 0.25
      if (s < score) { score = s; best = rows }
      return
    }
    for (let k = 1; k <= 3 && i + k <= n; k++) go(i + k, [...rows, r.slice(i, i + k)])
  }
  go(0, [])
  const raw = best.map(rowH), sum = raw.reduce((a, b) => a + b, 0) + gap * (best.length - 1), k = Math.min(1, maxH / sum)
  const cells: Cell[] = []; let y = 0
  best.forEach((row, j) => {
    const h = raw[j]! * k, total = row.reduce((a, b) => a + b, 0), free = W - gap * (row.length - 1); let x = 0
    for (const v of row) { const w = free * v / total; cells.push({ x, y, w, h }); x += w + gap }
    y += h + gap
  })
  return { cells, h: y - gap }
}
