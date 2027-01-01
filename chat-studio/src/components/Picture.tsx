import { useEffect, useRef, useState } from 'react'
import { image, onAssets } from '../lib/assets'
import type { Crop } from '../types'

/** Redraws when pictures arrive. */
export function useAssets() { const [n, set] = useState(0); useEffect(() => onAssets(() => set(x => x + 1)), []); return n }

/** A stored picture, cut the way it is cut in the chat. */
export function Picture({ asset, crop, className = '', contain }: { asset: string | null; crop?: Crop; className?: string; contain?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null), n = useAssets()
  useEffect(() => {
    const c = ref.current!, img = image(asset), q = crop ?? { x: 0, y: 0, w: 1, h: 1 }, x = c.getContext('2d')!
    x.clearRect(0, 0, c.width, c.height)
    if (!img) return
    const sw = img.naturalWidth * q.w, sh = img.naturalHeight * q.h, k = contain ? Math.min(c.width / sw, c.height / sh) : Math.max(c.width / sw, c.height / sh)
    x.imageSmoothingQuality = 'high'
    x.drawImage(img, img.naturalWidth * q.x, img.naturalHeight * q.y, sw, sh, (c.width - sw * k) / 2, (c.height - sh * k) / 2, sw * k, sh * k)
  }, [asset, crop, contain, n])
  return <canvas ref={ref} width={240} height={240} className={className} />
}
