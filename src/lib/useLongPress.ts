import { useRef } from 'react'

const LONG_PRESS_MS = 500
const MOVE_TOLERANCE_PX = 10

/** タップと長押しを区別するポインターハンドラ。指が動いたら（スクロール）どちらも発火しない */
export function useLongPress(onTap: () => void, onLongPress: () => void) {
  const timer = useRef<number | undefined>(undefined)
  const start = useRef<{ x: number; y: number } | null>(null)
  const fired = useRef(false)

  const clear = () => {
    window.clearTimeout(timer.current)
    timer.current = undefined
  }

  return {
    onPointerDown: (e: React.PointerEvent) => {
      if (e.button !== 0) return
      start.current = { x: e.clientX, y: e.clientY }
      fired.current = false
      clear()
      timer.current = window.setTimeout(() => {
        fired.current = true
        start.current = null
        navigator.vibrate?.(10)
        onLongPress()
      }, LONG_PRESS_MS)
    },
    onPointerMove: (e: React.PointerEvent) => {
      if (!start.current) return
      if (
        Math.abs(e.clientX - start.current.x) > MOVE_TOLERANCE_PX ||
        Math.abs(e.clientY - start.current.y) > MOVE_TOLERANCE_PX
      ) {
        clear()
        start.current = null
      }
    },
    onPointerUp: () => {
      const wasPressing = start.current !== null
      clear()
      start.current = null
      if (wasPressing && !fired.current) onTap()
    },
    onPointerCancel: () => {
      clear()
      start.current = null
    },
    onPointerLeave: () => {
      clear()
      start.current = null
    },
    onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
  }
}
