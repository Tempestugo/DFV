import { useRef, useState, useEffect } from 'react'
import type { MapNode, CheckItem } from '../types'

// ── Visual config per type ──────────────────────────────────────────────────
const CIRCLE_TYPES = new Set(['self', 'area', 'goal', 'task', 'possibility'])

const TYPE_STYLE: Record<string, { border: string; bg: string; text: string; ring: string }> = {
  self:        { border: 'border-violet-500 border-2',  bg: 'bg-violet-600',             text: 'text-white',                       ring: 'ring-violet-400' },
  area:        { border: 'border-violet-400 border-2',  bg: 'bg-white dark:bg-zinc-900',  text: 'text-violet-700 dark:text-violet-300', ring: 'ring-violet-300' },
  goal:        { border: 'border-teal-400 border-2',    bg: 'bg-white dark:bg-zinc-900',  text: 'text-teal-700 dark:text-teal-300',     ring: 'ring-teal-300' },
  task:        { border: 'border-zinc-300 border',      bg: 'bg-white dark:bg-zinc-900',  text: 'text-zinc-700 dark:text-zinc-300',     ring: 'ring-zinc-300' },
  possibility: { border: 'border-zinc-400 border-dashed border-2', bg: 'bg-zinc-50 dark:bg-zinc-900', text: 'text-zinc-500 dark:text-zinc-400', ring: 'ring-zinc-300' },
  rect:        { border: 'border-blue-400 border-2',   bg: 'bg-white dark:bg-zinc-900',  text: 'text-blue-700 dark:text-blue-300',     ring: 'ring-blue-300' },
  diamond:     { border: 'border-amber-400 border-2',  bg: 'bg-amber-50 dark:bg-zinc-900', text: 'text-amber-700 dark:text-amber-300', ring: 'ring-amber-300' },
  checklist:   { border: 'border-green-400 border-2',  bg: 'bg-white dark:bg-zinc-900',  text: 'text-green-700 dark:text-green-300',   ring: 'ring-green-300' },
  decision:    { border: 'border-amber-400 border-2',  bg: 'bg-amber-50 dark:bg-zinc-900', text: 'text-amber-700 dark:text-amber-300', ring: 'ring-amber-300' },
}

const CIRCLE_R: Record<string, number> = {
  self: 52, area: 44, goal: 38, task: 32, possibility: 34, decision: 36,
}

interface Props {
  node: MapNode
  selected: boolean
  scale: number
  onSelect: (id: string) => void
  onDragEnd: (id: string, x: number, y: number) => void
  onToggleCollapse: (id: string) => void
  onExpand: (id: string) => void
  onResize: (id: string, w: number, h: number) => void
  onToggleCheck?: (nodeId: string, itemId: string) => void
}

export function MapNodeEl({ node, selected, scale, onSelect, onDragEnd, onToggleCollapse, onExpand, onResize, onToggleCheck }: Props) {
  const dragRef = useRef({ dragging: false, mx: 0, my: 0, nx: 0, ny: 0 })
  const [pos, setPos] = useState({ x: node.x, y: node.y })

  // Sync if parent moves node externally
  useEffect(() => { setPos({ x: node.x, y: node.y }) }, [node.x, node.y])

  const s = TYPE_STYLE[node.type] ?? TYPE_STYLE.task
  const isCircle = CIRCLE_TYPES.has(node.type)
  const r = CIRCLE_R[node.type] ?? 36

  const doneCount = node.checkItems?.filter((c: CheckItem) => c.done).length ?? 0
  const totalCount = node.checkItems?.length ?? 0
  const progress = totalCount > 0 ? doneCount / totalCount : null
  const circumference = 2 * Math.PI * (r - 4)

  // ── drag ──────────────────────────────────────────────────────────────────
  const handleMouseDown = (e: React.MouseEvent) => {
    if ((e.target as HTMLElement).closest('[data-nodrag]')) return
    e.stopPropagation()
    dragRef.current = { dragging: false, mx: e.clientX, my: e.clientY, nx: node.x, ny: node.y }

    const onMove = (ev: MouseEvent) => {
      const dx = (ev.clientX - dragRef.current.mx) / scale
      const dy = (ev.clientY - dragRef.current.my) / scale
      if (Math.abs(dx) > 4 || Math.abs(dy) > 4) dragRef.current.dragging = true
      if (dragRef.current.dragging) setPos({ x: dragRef.current.nx + dx, y: dragRef.current.ny + dy })
    }
    const onUp = (ev: MouseEvent) => {
      document.removeEventListener('mousemove', onMove)
      document.removeEventListener('mouseup', onUp)
      if (dragRef.current.dragging) {
        const dx = (ev.clientX - dragRef.current.mx) / scale
        const dy = (ev.clientY - dragRef.current.my) / scale
        onDragEnd(node.id, dragRef.current.nx + dx, dragRef.current.ny + dy)
      } else {
        onSelect(node.id)
      }
    }
    document.addEventListener('mousemove', onMove)
    document.addEventListener('mouseup', onUp)
  }

  // ── resize (rect/checklist/diamond only) ─────────────────────────────────
  const handleResizeMouseDown = (e: React.MouseEvent) => {
    e.stopPropagation()
    e.preventDefault()
    const startX = e.clientX
    const startY = e.clientY
    const startW = node.width ?? (node.type === 'diamond' ? 100 : 160)
    const startH = node.height ?? (node.type === 'diamond' ? 100 : 80)

    const onMove = (ev: MouseEvent) => {
      const newW = Math.max(80, startW + (ev.clientX - startX) / scale)
      const newH = Math.max(50, startH + (ev.clientY - startY) / scale)
      onResize(node.id, newW, newH)
    }
    const onUp = () => {
      document.removeEventListener('mousemove', onMove)
      document.removeEventListener('mouseup', onUp)
    }
    document.addEventListener('mousemove', onMove)
    document.addEventListener('mouseup', onUp)
  }

  const selRing = selected ? `ring-2 ring-offset-1 ${s.ring}` : ''

  // ══════════════════════════════════════════════════════════════════════════
  // CIRCLE NODES
  // ══════════════════════════════════════════════════════════════════════════
  if (isCircle) {
    const d = r * 2
    return (
      <div
        className="absolute select-none cursor-pointer"
        style={{ left: pos.x - r, top: pos.y - r, width: d, height: d }}
        onMouseDown={handleMouseDown}
        onDoubleClick={(e) => { e.stopPropagation(); onExpand(node.id) }}
      >
        <div className={`w-full h-full rounded-full flex flex-col items-center justify-center ${s.bg} ${s.border} ${selRing} shadow-sm transition-shadow relative`}>
          {/* Progress ring */}
          {progress !== null && (
            <svg className="absolute inset-0 w-full h-full -rotate-90" viewBox={`0 0 ${d} ${d}`}>
              <circle cx={r} cy={r} r={r - 4} fill="none" stroke="#e4e4e7" strokeWidth="3" />
              <circle cx={r} cy={r} r={r - 4} fill="none"
                stroke={node.type === 'goal' ? '#2dd4bf' : '#8b5cf6'}
                strokeWidth="3"
                strokeDasharray={`${progress * circumference} ${circumference}`}
                strokeLinecap="round" />
            </svg>
          )}
          <div className="relative z-10 text-center px-2">
            <div className={`font-medium leading-tight ${s.text} ${r >= 44 ? 'text-sm' : 'text-xs'}`}>{node.label}</div>
            {node.sublabel && <div className="text-[10px] text-zinc-400 mt-0.5">{node.sublabel}</div>}
            {totalCount > 0 && <div className="text-[10px] text-zinc-400 mt-0.5">{doneCount}/{totalCount}</div>}
          </div>
        </div>

        {/* Expand button (double-click opens overlay) */}
        {node.childIds.length > 0 && (
          <button data-nodrag
            onClick={(e) => { e.stopPropagation(); onToggleCollapse(node.id) }}
            className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-violet-600 text-white text-xs flex items-center justify-center shadow hover:bg-violet-700 z-20 leading-none"
            title="Expandir / Recolher"
          >
            {node.collapsed ? '+' : '−'}
          </button>
        )}
      </div>
    )
  }

  // ══════════════════════════════════════════════════════════════════════════
  // DIAMOND NODE
  // ══════════════════════════════════════════════════════════════════════════
  if (node.type === 'diamond' || node.type === 'decision') {
    const w = node.width ?? 100
    const h = node.height ?? 100
    return (
      <div
        className="absolute select-none cursor-pointer"
        style={{ left: pos.x - w / 2, top: pos.y - h / 2, width: w, height: h }}
        onMouseDown={handleMouseDown}
        onDoubleClick={(e) => { e.stopPropagation(); onExpand(node.id) }}
      >
        <div
          className={`w-full h-full flex items-center justify-center ${selRing}`}
          style={{ transform: 'rotate(45deg)', background: '#fef9c3', border: '2px solid #fbbf24', borderRadius: 6 }}
        >
          <div style={{ transform: 'rotate(-45deg)' }} className="text-center px-3">
            <div className="text-xs font-medium text-amber-700 dark:text-amber-300 leading-tight">{node.label}</div>
            {node.sublabel && <div className="text-[10px] text-amber-500 mt-0.5">{node.sublabel}</div>}
          </div>
        </div>

        {node.childIds.length > 0 && (
          <button data-nodrag
            onClick={(e) => { e.stopPropagation(); onToggleCollapse(node.id) }}
            className="absolute -bottom-2 -right-2 w-5 h-5 rounded-full bg-amber-500 text-white text-xs flex items-center justify-center shadow z-20"
          >{node.collapsed ? '+' : '−'}</button>
        )}
        <div data-nodrag onMouseDown={handleResizeMouseDown}
          className="absolute bottom-0 right-0 w-3 h-3 cursor-se-resize opacity-40 hover:opacity-80"
          style={{ background: 'radial-gradient(circle, #a1a1aa 30%, transparent 70%)' }} />
      </div>
    )
  }

  // ══════════════════════════════════════════════════════════════════════════
  // RECT NODE
  // ══════════════════════════════════════════════════════════════════════════
  if (node.type === 'rect') {
    const w = node.width ?? 160
    const h = node.height ?? 64
    return (
      <div
        className="absolute select-none cursor-pointer"
        style={{ left: pos.x - w / 2, top: pos.y - h / 2, width: w, height: h }}
        onMouseDown={handleMouseDown}
        onDoubleClick={(e) => { e.stopPropagation(); onExpand(node.id) }}
      >
        <div className={`w-full h-full rounded-xl flex flex-col items-center justify-center ${s.bg} ${s.border} ${selRing} shadow-sm px-3`}>
          <div className={`text-sm font-medium ${s.text} text-center leading-tight`}>{node.label}</div>
          {node.sublabel && <div className="text-[10px] text-zinc-400 mt-0.5 text-center">{node.sublabel}</div>}
          {totalCount > 0 && <div className="text-[10px] text-zinc-400 mt-1">{doneCount}/{totalCount} feitos</div>}
        </div>

        {node.childIds.length > 0 && (
          <button data-nodrag
            onClick={(e) => { e.stopPropagation(); onToggleCollapse(node.id) }}
            className="absolute -bottom-2 -right-2 w-5 h-5 rounded-full bg-blue-500 text-white text-xs flex items-center justify-center shadow z-20"
          >{node.collapsed ? '+' : '−'}</button>
        )}
        <div data-nodrag onMouseDown={handleResizeMouseDown}
          className="absolute bottom-0 right-0 w-3 h-3 cursor-se-resize opacity-40 hover:opacity-80"
          style={{ background: 'radial-gradient(circle, #a1a1aa 30%, transparent 70%)' }} />
      </div>
    )
  }

  // ══════════════════════════════════════════════════════════════════════════
  // CHECKLIST NODE
  // ══════════════════════════════════════════════════════════════════════════
  if (node.type === 'checklist') {
    const w = node.width ?? 200
    const items = node.checkItems ?? []
    const h = node.height ?? Math.max(60, 36 + items.length * 24)
    return (
      <div
        className="absolute select-none cursor-pointer"
        style={{ left: pos.x - w / 2, top: pos.y - h / 2, width: w }}
        onMouseDown={handleMouseDown}
        onDoubleClick={(e) => { e.stopPropagation(); onExpand(node.id) }}
      >
        <div className={`w-full rounded-xl ${s.bg} ${s.border} ${selRing} shadow-sm overflow-hidden`}>
          {/* Header */}
          <div className={`px-3 py-2 border-b border-green-200 dark:border-green-900 ${s.bg}`}>
            <div className={`text-xs font-medium ${s.text}`}>{node.label}</div>
            {node.sublabel && <div className="text-[10px] text-zinc-400">{node.sublabel}</div>}
          </div>
          {/* Items */}
          <div className="px-3 py-1.5 space-y-1">
            {items.length === 0 && <div className="text-[10px] text-zinc-400 py-1">Sem itens ainda</div>}
            {items.map((item: CheckItem) => (
              <label key={item.id} data-nodrag className="flex items-center gap-2 cursor-pointer group">
                <input type="checkbox" checked={item.done}
                  onChange={() => onToggleCheck?.(node.id, item.id)}
                  className="accent-green-500 w-3.5 h-3.5 rounded flex-shrink-0" />
                <span className={`text-[11px] leading-tight ${item.done ? 'line-through text-zinc-400' : 'text-zinc-600 dark:text-zinc-300'}`}>
                  {item.text}
                </span>
              </label>
            ))}
          </div>
          {/* Progress bar */}
          {items.length > 0 && (
            <div className="px-3 pb-2">
              <div className="w-full bg-zinc-100 dark:bg-zinc-700 rounded-full h-1">
                <div className="bg-green-400 h-1 rounded-full transition-all"
                  style={{ width: `${Math.round((doneCount / items.length) * 100)}%` }} />
              </div>
            </div>
          )}
        </div>

        {node.childIds.length > 0 && (
          <button data-nodrag
            onClick={(e) => { e.stopPropagation(); onToggleCollapse(node.id) }}
            className="absolute -bottom-2 -right-2 w-5 h-5 rounded-full bg-green-500 text-white text-xs flex items-center justify-center shadow z-20"
          >{node.collapsed ? '+' : '−'}</button>
        )}
        <div data-nodrag onMouseDown={handleResizeMouseDown}
          className="absolute bottom-0 right-0 w-3 h-3 cursor-se-resize opacity-40 hover:opacity-80"
          style={{ background: 'radial-gradient(circle, #a1a1aa 30%, transparent 70%)' }} />
      </div>
    )
  }

  return null
}
