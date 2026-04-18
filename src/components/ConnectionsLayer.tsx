import type { MapNode, Connection } from '../types'

const NODE_R: Record<string, number> = {
  self: 52, area: 44, goal: 38, task: 32, decision: 40,
  possibility: 34, rect: 0, diamond: 0, checklist: 0,
}

function getEdgePoint(from: MapNode, to: MapNode) {
  const dx = to.x - from.x
  const dy = to.y - from.y
  const dist = Math.sqrt(dx * dx + dy * dy) || 1
  const nx = dx / dist
  const ny = dy / dist

  // For circle-based nodes use radius, for rect-based use half-dimensions
  let r = NODE_R[from.type] ?? 36
  if (from.type === 'rect' || from.type === 'checklist') {
    const w = (from.width ?? 160) / 2
    const h = (from.height ?? 80) / 2
    const scaleX = Math.abs(nx) > 0 ? w / Math.abs(nx) : Infinity
    const scaleY = Math.abs(ny) > 0 ? h / Math.abs(ny) : Infinity
    r = Math.min(scaleX, scaleY)
  } else if (from.type === 'diamond') {
    const hw = (from.width ?? 90) / 2
    const hh = (from.height ?? 90) / 2
    const scaleX = Math.abs(nx) > 0 ? hw / Math.abs(nx) : Infinity
    const scaleY = Math.abs(ny) > 0 ? hh / Math.abs(ny) : Infinity
    r = Math.min(scaleX, scaleY)
  }

  return { x: from.x + nx * (r + 4), y: from.y + ny * (r + 4) }
}

function getTargetPoint(from: MapNode, to: MapNode) {
  const dx = from.x - to.x
  const dy = from.y - to.y
  const dist = Math.sqrt(dx * dx + dy * dy) || 1
  const nx = dx / dist
  const ny = dy / dist

  let r = NODE_R[to.type] ?? 36
  if (to.type === 'rect' || to.type === 'checklist') {
    const w = (to.width ?? 160) / 2
    const h = (to.height ?? 80) / 2
    const scaleX = Math.abs(nx) > 0 ? w / Math.abs(nx) : Infinity
    const scaleY = Math.abs(ny) > 0 ? h / Math.abs(ny) : Infinity
    r = Math.min(scaleX, scaleY)
  } else if (to.type === 'diamond') {
    const hw = (to.width ?? 90) / 2
    const hh = (to.height ?? 90) / 2
    const scaleX = Math.abs(nx) > 0 ? hw / Math.abs(nx) : Infinity
    const scaleY = Math.abs(ny) > 0 ? hh / Math.abs(ny) : Infinity
    r = Math.min(scaleX, scaleY)
  }

  return { x: to.x + nx * (r + 10), y: to.y + ny * (r + 10) }
}

interface Props {
  nodes: MapNode[]
  connections: Connection[]
  visibleIds: Set<string>
}

export function ConnectionsLayer({ nodes, connections, visibleIds }: Props) {
  const nodeMap = new Map(nodes.map(n => [n.id, n]))

  return (
    <svg
      style={{ position: 'absolute', left: 0, top: 0, width: 1, height: 1, overflow: 'visible', pointerEvents: 'none' }}
    >
      <defs>
        <marker id="arr" viewBox="0 0 10 10" refX="9" refY="5"
          markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M1 1L9 5L1 9" fill="none" stroke="#71717a" strokeWidth="1.5"
            strokeLinecap="round" strokeLinejoin="round" />
        </marker>
        <marker id="arr-dashed" viewBox="0 0 10 10" refX="9" refY="5"
          markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M1 1L9 5L1 9" fill="none" stroke="#a1a1aa" strokeWidth="1.5"
            strokeLinecap="round" strokeLinejoin="round" />
        </marker>
        <marker id="arr-dotted" viewBox="0 0 10 10" refX="9" refY="5"
          markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M1 1L9 5L1 9" fill="none" stroke="#d4d4d8" strokeWidth="1.5"
            strokeLinecap="round" strokeLinejoin="round" />
        </marker>
      </defs>

      {connections.map(conn => {
        const a = nodeMap.get(conn.fromId)
        const b = nodeMap.get(conn.toId)
        if (!a || !b) return null
        if (!visibleIds.has(conn.fromId) || !visibleIds.has(conn.toId)) return null

        const start = getEdgePoint(a, b)
        const end   = getTargetPoint(a, b)

        // Bezier control point — perpendicular offset for curves
        const mx = (start.x + end.x) / 2
        const my = (start.y + end.y) / 2
        const dx = end.x - start.x
        const dy = end.y - start.y
        const len = Math.sqrt(dx * dx + dy * dy) || 1
        const curve = Math.min(len * 0.25, 60)
        const cpx = mx - (dy / len) * curve
        const cpy = my + (dx / len) * curve

        const d = `M${start.x},${start.y} Q${cpx},${cpy} ${end.x},${end.y}`

        if (conn.style === 'solid') {
          return (
            <path key={conn.id} d={d} fill="none"
              stroke="#71717a" strokeWidth={1.5}
              markerEnd="url(#arr)" />
          )
        }
        if (conn.style === 'dashed') {
          return (
            <path key={conn.id} d={d} fill="none"
              stroke="#a1a1aa" strokeWidth={1.5}
              strokeDasharray="8 5"
              markerEnd="url(#arr-dashed)" />
          )
        }
        return (
          <path key={conn.id} d={d} fill="none"
            stroke="#d4d4d8" strokeWidth={1.5}
            strokeDasharray="2 5"
            markerEnd="url(#arr-dotted)" />
        )
      })}
    </svg>
  )
}
