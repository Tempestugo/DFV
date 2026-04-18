export type NodeType =
  | 'self'
  | 'area'
  | 'goal'
  | 'task'
  | 'decision'
  | 'possibility'
  | 'rect'
  | 'diamond'
  | 'checklist'

export type ConnectionStyle = 'solid' | 'dashed' | 'dotted'

export interface CheckItem {
  id: string
  text: string
  done: boolean
}

export interface MapNode {
  id: string
  type: NodeType
  label: string
  sublabel?: string
  note?: string
  color?: string
  x: number
  y: number
  width?: number
  height?: number
  parentId: string | null
  childIds: string[]
  collapsed: boolean
  isInner?: boolean
  checkItems?: CheckItem[]
}

export interface Connection {
  id: string
  fromId: string
  toId: string
  style: ConnectionStyle
  label?: string
}

export interface MapData {
  nodes: MapNode[]
  connections: Connection[]
}

export interface Vec2 {
  x: number
  y: number
}

export interface Transform {
  x: number
  y: number
  scale: number
}
