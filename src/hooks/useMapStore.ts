import { useState, useCallback } from 'react'
import type { MapNode, Connection, MapData, CheckItem, NodeType } from '../types'
import initialData from '../data/nodes.json'

function loadData(): MapData {
  try {
    const saved = localStorage.getItem('lifemap-data')
    if (saved) return JSON.parse(saved)
  } catch {}
  return initialData as MapData
}

function saveData(data: MapData) {
  localStorage.setItem('lifemap-data', JSON.stringify(data))
}

export function useMapStore() {
  const [data, setData] = useState<MapData>(loadData)

  const update = useCallback((updater: (d: MapData) => MapData) => {
    setData(prev => {
      const next = updater(prev)
      saveData(next)
      return next
    })
  }, [])

  const moveNode = useCallback((id: string, x: number, y: number) => {
    update(d => ({
      ...d,
      nodes: d.nodes.map(n => n.id === id ? { ...n, x, y } : n),
    }))
  }, [update])

  const toggleCollapse = useCallback((id: string) => {
    update(d => ({
      ...d,
      nodes: d.nodes.map(n => n.id === id ? { ...n, collapsed: !n.collapsed } : n),
    }))
  }, [update])

  const toggleCheckItem = useCallback((nodeId: string, itemId: string) => {
    update(d => ({
      ...d,
      nodes: d.nodes.map(n => {
        if (n.id !== nodeId || !n.checkItems) return n
        return {
          ...n,
          checkItems: n.checkItems.map((c: CheckItem) =>
            c.id === itemId ? { ...c, done: !c.done } : c
          ),
        }
      }),
    }))
  }, [update])

  const updateNode = useCallback((id: string, patch: Partial<MapNode>) => {
    update(d => ({
      ...d,
      nodes: d.nodes.map(n => n.id === id ? { ...n, ...patch } : n),
    }))
  }, [update])

  const addNode = useCallback((parentId: string, type: NodeType) => {
    const newId = `node_${Date.now()}`
    const parent = data.nodes.find(n => n.id === parentId)
    if (!parent) return null
    const angle = (parent.childIds.length * 60 * Math.PI) / 180
    const dist = 200
    const newNode: MapNode = {
      id: newId,
      type,
      label: type === 'decision' ? 'Decisão?' : 'Novo nó',
      sublabel: '',
      note: '',
      x: parent.x + Math.cos(angle) * dist,
      y: parent.y + Math.sin(angle) * dist,
      parentId,
      childIds: [],
      collapsed: false,
      checkItems: type === 'task' ? [] : undefined,
    }
    const connId = `conn_${Date.now()}`
    const conn: Connection = {
      id: connId,
      fromId: parentId,
      toId: newId,
      style: type === 'possibility' ? 'dashed' : 'solid',
    }
    update(d => ({
      nodes: [
        ...d.nodes.map(n => n.id === parentId ? { ...n, childIds: [...n.childIds, newId] } : n),
        newNode,
      ],
      connections: [...d.connections, conn],
    }))
    return newId
  }, [data, update])

  const deleteNode = useCallback((id: string) => {
    if (id === 'self') return
    const getAllDescendants = (nid: string, nodes: MapNode[]): string[] => {
      const node = nodes.find(n => n.id === nid)
      if (!node) return []
      return [nid, ...node.childIds.flatMap(c => getAllDescendants(c, nodes))]
    }
    update(d => {
      const toDelete = new Set(getAllDescendants(id, d.nodes))
      return {
        nodes: d.nodes
          .filter(n => !toDelete.has(n.id))
          .map(n => n.id === data.nodes.find(x => x.id === id)?.parentId
            ? { ...n, childIds: n.childIds.filter(c => c !== id) }
            : n
          ),
        connections: d.connections.filter(c => !toDelete.has(c.fromId) && !toDelete.has(c.toId)),
      }
    })
  }, [data, update])

  const addCheckItem = useCallback((nodeId: string, text: string) => {
    const itemId = `item_${Date.now()}`
    update(d => ({
      ...d,
      nodes: d.nodes.map(n => {
        if (n.id !== nodeId) return n
        return { ...n, checkItems: [...(n.checkItems || []), { id: itemId, text, done: false }] }
      }),
    }))
  }, [update])

  const resetToDefault = useCallback(() => {
    localStorage.removeItem('lifemap-data')
    setData(initialData as MapData)
  }, [])

  // Derived: which node ids are visible (respecting collapsed ancestors)
  const visibleIds = new Set<string>()
  const computeVisible = (id: string) => {
    const n = data.nodes.find(x => x.id === id)
    if (!n) return
    visibleIds.add(id)
    if (!n.collapsed) n.childIds.forEach(computeVisible)
  }
  computeVisible('self')

  // Progress stats per area node
  const stats = data.nodes
    .filter(n => n.checkItems && n.checkItems.length > 0)
    .map(n => ({
      id: n.id,
      label: n.label,
      total: n.checkItems!.length,
      done: n.checkItems!.filter((c: CheckItem) => c.done).length,
    }))

  return {
    data,
    visibleIds,
    stats,
    moveNode,
    toggleCollapse,
    toggleCheckItem,
    updateNode,
    addNode,
    deleteNode,
    addCheckItem,
    resetToDefault,
  }
}
