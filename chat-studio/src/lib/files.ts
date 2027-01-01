export const canShare = (files: File[]) => { try { return matchMedia('(pointer: coarse)').matches && !!navigator.canShare?.({ files }) } catch { return false } }
export async function share(files: File[]) {
  try { await navigator.share({ files }) } catch (e) { if (!(e instanceof DOMException && e.name === 'AbortError')) throw Error('Не удалось открыть меню «Поделиться». Используйте «Скачать».') }
}
export async function download(files: File[]) {
  for (const f of files) {
    const a = document.createElement('a'), url = URL.createObjectURL(f)
    a.href = url; a.download = f.name; document.body.append(a); a.click(); a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 60000)
    await new Promise(r => setTimeout(r, 300)) // several files in a row are otherwise dropped
  }
}
