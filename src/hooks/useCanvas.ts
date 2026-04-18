import { useState, useRef, useCallback, useEffect } from 'react'
import type { Transform } from '../types'

const ZOOM_MIN = 0.15
const ZOOM_MAX = 3

export function useCanvas(initialTransform: Transform = { x: 0, y: 0, scale: 0.75 }) {
  const [transform, setTransform] = useState<Transform>(initialTransform)
  const isPanning = useRef(false)
  const lastPointer = useRef({ x: 0, y: 0 })

  const pan = useCallback((dx: number, dy: number) => {
    setTransform(t => ({ ...t, x: t.x + dx, y: t.y + dy }))
  }, [])

  const zoom = useCallback((delta: number, cx: number, cy: number) => {
    setTransform(t => {
      const factor = delta > 0 ? 1.12 : 0.88
      const newScale = Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, t.scale * factor))
      return {
        x: cx - (cx - t.x) * (newScale / t.scale),
        y: cy - (cy - t.y) * (newScale / t.scale),
        scale: newScale,
      }
    })
  }, [])

  const centerOn = useCallback((x: number, y: number, containerW: number, containerH: number) => {
    setTransform(t => ({
      ...t,
      x: containerW / 2 - x * t.scale,
      y: containerH / 2 - y * t.scale,
    }))
  }, [])

  const resetView = useCallback((containerW: number, containerH: number) => {
    setTransform({
      scale: 0.75,
      x: containerW / 2,
      y: containerH / 2,
    })
  }, [])

  const startPan = useCallback((cx: number, cy: number) => {
    isPanning.current = true
    lastPointer.current = { x: cx, y: cy }
  }, [])

  const movePan = useCallback((cx: number, cy: number) => {
    if (!isPanning.current) return false
    const dx = cx - lastPointer.current.x
    const dy = cy - lastPointer.current.y
    lastPointer.current = { x: cx, y: cy }
    pan(dx, dy)
    return true
  }, [pan])

  const endPan = useCallback(() => {
    isPanning.current = false
  }, [])

  // Convert screen coords to world coords
  const screenToWorld = useCallback((sx: number, sy: number, rect: DOMRect) => {
    return {
      x: (sx - rect.left - transform.x) / transform.scale,
      y: (sy - rect.top - transform.y) / transform.scale,
    }
  }, [transform])

  return { transform, zoom, startPan, movePan, endPan, resetView, centerOn, screenToWorld, isPanning }
}
