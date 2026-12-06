/**
 * JSON をファイルとして保存する。
 * iPhone のホーム画面アプリではダウンロードが効かないことがあるので、共有シート（「ファイルに保存」）を優先する。
 * 戻り値: 'shared' | 'downloaded' | 'cancelled'
 */
export async function saveJsonFile(fileName: string, json: string): Promise<'shared' | 'downloaded' | 'cancelled'> {
  const file = new File([json], fileName, { type: 'application/json' })
  const touch = window.matchMedia?.('(pointer: coarse)').matches
  if (touch && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: fileName })
      return 'shared'
    } catch (e) {
      if (e instanceof DOMException && e.name === 'AbortError') return 'cancelled'
      // 共有に失敗したら通常のダウンロードを試す
    }
  }
  const url = URL.createObjectURL(file)
  const a = document.createElement('a')
  a.href = url
  a.download = fileName
  document.body.appendChild(a)
  a.click()
  a.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 10_000)
  return 'downloaded'
}
