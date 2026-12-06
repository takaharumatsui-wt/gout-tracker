import { useRef, useState, type ReactNode } from 'react'
import styles from './SwipeRow.module.css'

interface Props {
  children: ReactNode
  onTap: () => void
  onDelete: () => void
  deleteLabel?: string
}

const ACTION_W = 80

/** 左にスワイプすると削除ボタンが出る行 */
export function SwipeRow({ children, onTap, onDelete, deleteLabel = '削除' }: Props) {
  const [offset, setOffset] = useState(0)
  const [dragging, setDragging] = useState(false)
  const drag = useRef<{ x: number; y: number; base: number; axis: 'x' | 'y' | null } | null>(null)
  const moved = useRef(false)

  const open = offset <= -ACTION_W / 2

  return (
    <div className={styles.row}>
      <button type="button" className={styles.delete} onClick={onDelete} tabIndex={open ? 0 : -1}>
        {deleteLabel}
      </button>
      <div
        className={styles.content}
        style={{ transform: `translateX(${offset}px)`, transition: dragging ? 'none' : undefined }}
        onPointerDown={(e) => {
          drag.current = { x: e.clientX, y: e.clientY, base: offset, axis: null }
          moved.current = false
        }}
        onPointerMove={(e) => {
          const d = drag.current
          if (!d) return
          const dx = e.clientX - d.x
          const dy = e.clientY - d.y
          if (!d.axis && (Math.abs(dx) > 8 || Math.abs(dy) > 8)) {
            d.axis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y'
            moved.current = true
            if (d.axis === 'x') {
              setDragging(true)
              e.currentTarget.setPointerCapture(e.pointerId)
            }
          }
          if (d.axis === 'x') setOffset(Math.min(0, Math.max(-ACTION_W * 1.5, d.base + dx)))
        }}
        onPointerUp={() => {
          const d = drag.current
          drag.current = null
          setDragging(false)
          if (!d) return
          if (d.axis === 'x') setOffset((o) => (o <= -ACTION_W / 2 ? -ACTION_W : 0))
        }}
        // タップ判定は click で行う（pointerup で開くと、直後の click が開いたシートに当たってしまう）
        onClick={() => {
          if (moved.current) return
          if (offset !== 0) setOffset(0)
          else onTap()
        }}
        onPointerCancel={() => {
          drag.current = null
          setDragging(false)
          setOffset((o) => (o <= -ACTION_W / 2 ? -ACTION_W : 0))
        }}
      >
        {children}
      </div>
    </div>
  )
}
