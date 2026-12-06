import { useCallback, useRef, useState } from 'react'

/** 要素の幅を監視する。要素が後からマウントされても追従できるよう callback ref を返す */
export function useElementWidth<T extends HTMLElement>() {
  const [width, setWidth] = useState(0)
  const ro = useRef<ResizeObserver | null>(null)
  const ref = useCallback((el: T | null) => {
    ro.current?.disconnect()
    ro.current = null
    if (!el) return
    setWidth(el.getBoundingClientRect().width)
    ro.current = new ResizeObserver(([e]) => setWidth(e.contentRect.width))
    ro.current.observe(el)
  }, [])
  return [ref, width] as const
}
