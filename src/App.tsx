import { useRef, useState, useCallback, useEffect } from 'react'
import { ZoomIn, ZoomOut, Home, BarChart2, Edit3, ArrowLeft, X, HelpCircle, List, Globe } from 'lucide-react'
import { useMapStore } from './hooks/useMapStore'
import { useCanvas } from './hooks/useCanvas'
import { MapNodeEl } from './components/MapNodeEl'
import { ConnectionsLayer } from './components/ConnectionsLayer'
import { EditPanel } from './components/EditPanel'
import { ProgressPanel } from './components/ProgressPanel'
import type { NodeType, MapNode, Connection } from './types'

type SidePanel = 'edit' | 'progress' | 'outline' | null

// ── Glossary content ────────────────────────────────────────────────────────
const GLOSSARY = [
  { shape: '●', color: 'bg-violet-600', label: 'Você (self)', desc: 'Centro do mapa. Representa você.' },
  { shape: '●', color: 'bg-violet-400 border-2 border-violet-500', label: 'Área', desc: 'Grande dimensão da vida: China, Trabalho, Saúde...' },
  { shape: '●', color: 'bg-teal-400 border-2 border-teal-500', label: 'Objetivo', desc: 'Meta dentro de uma área. Ex: HSK 4, Currículo forte.' },
  { shape: '●', color: 'bg-zinc-200 border border-zinc-300', label: 'Tarefa', desc: 'Ação concreta e pequena. Nível mais próximo da execução.' },
  { shape: '◆', color: 'bg-amber-200 border-2 border-amber-400', label: 'Decisão (gateway)', desc: 'Bifurcação. Ex: "Passar no Prouni?" — muda o rumo.' },
  { shape: '■', color: 'bg-blue-50 border-2 border-blue-400', label: 'Retângulo', desc: 'Bloco de conteúdo livre. Bom para notas ou etapas.' },
  { shape: '☑', color: 'bg-green-50 border-2 border-green-400', label: 'Checklist', desc: 'Lista de tarefas visível direto no nó. Ideal nos níveis mais profundos.' },
  { shape: '○', color: 'bg-zinc-50 border-2 border-dashed border-zinc-400', label: 'Possibilidade', desc: 'Caminho alternativo ou incerto. Linha pontilhada.' },
  { shape: '—', color: 'bg-zinc-700', label: 'Conexão sólida', desc: 'Dependência direta.' },
  { shape: '- -', color: 'bg-zinc-400', label: 'Conexão tracejada', desc: 'Relação indireta ou possível.' },
  { shape: '···', color: 'bg-zinc-300', label: 'Conexão pontilhada', desc: 'Influência fraca / opcional.' },
]

// ── DrillCanvas — substitui OverlayCanvas completamente ──────────────────────
interface DrillProps {
  stack: string[]           // IDs da navegação atual
  allNodes: MapNode[]
  connections: Connection[]
  store: ReturnType<typeof useMapStore>
  onNavigateTo: (id: string) => void   // push no stack
  onNavigateBack: (index: number) => void  // pop até index (clicou em aba)
  onClose: () => void       // fecha tudo (volta ao mapa raiz)
  onSelect: (id: string) => void
  selectedId: string | null
}

function DrillCanvas({ stack, allNodes, connections, store, onNavigateTo, onNavigateBack, onClose, onSelect, selectedId }: DrillProps) {
  // Nó atual = último do stack
  const currentId = stack[stack.length - 1]
  const currentNode = allNodes.find(n => n.id === currentId)!
  
  // Exibe apenas filhos marcados como internos
  const children = allNodes.filter(n => currentNode.childIds.includes(n.id) && n.isInner)
  const allDrillNodes = [currentNode, ...children]

  // Auto-marca novos nós adicionados enquanto esta aba está aberta como 'isInner'
  const prevChildIds = useRef(currentNode.childIds)
  useEffect(() => {
    const added = currentNode.childIds.filter(id => !prevChildIds.current.includes(id))
    added.forEach(id => {
      const child = allNodes.find(n => n.id === id)
      if (child && !child.isInner) store.updateNode(id, { isInner: true })
    })
    prevChildIds.current = currentNode.childIds
  }, [currentNode.childIds, allNodes, store])

  // Layout: distribuir filhos num mini-canvas com pan/zoom simples
  // Usar o mesmo useCanvas hook já existente
  const containerRef = useRef<HTMLDivElement>(null)
  const { transform, zoom, startPan, movePan, endPan, resetView } = useCanvas({
    x: 0, y: 0, scale: 1,
  })
  const isPanRef = useRef(false)

  // Posições iniciais dos filhos (grade simples, recalcula ao mudar currentId)
  const [positions, setPositions] = useState<Record<string, {x: number, y: number}>>({})
  
  useEffect(() => {
    const el = containerRef.current
    if (!el) return
    const cx = el.clientWidth / 2
    const cy = el.clientHeight / 2
    const count = children.length
    const cols = Math.ceil(Math.sqrt(count))
    const spacing = 180
    const pos: Record<string, {x: number, y: number}> = {}
    
    // Posiciona o Nó pai (Retângulo) no topo centro
    pos[currentNode.id] = { x: cx, y: cy - 150 }
    
    children.forEach((child, i) => {
      const col = i % cols
      const row = Math.floor(i / cols)
      pos[child.id] = {
        x: cx + (col - (cols - 1) / 2) * spacing,
        y: cy + 50 + row * spacing,
      }
    })
    setPositions(pos)
  }, [currentId, children.length])

  const nodesWithPos: MapNode[] = allDrillNodes.map(n => ({
    ...n,
    x: positions[n.id]?.x ?? 200,
    y: positions[n.id]?.y ?? 200,
  }))

  // Nós breadcrumb = stack resolvido para nós
  const breadcrumbNodes = stack.map(id => allNodes.find(n => n.id === id)).filter(Boolean) as MapNode[]

  return (
    <div className="absolute inset-0 z-50 flex flex-col bg-zinc-50 dark:bg-zinc-950">

      {/* ── Barra de abas estilo browser ── */}
      <div className="flex items-end gap-0 px-3 pt-2 border-b border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 flex-shrink-0 overflow-x-auto">
        {/* Aba raiz (mapa geral) */}
        <button
          onClick={onClose}
          className="flex items-center gap-1.5 px-3 py-2 text-xs rounded-t-lg border border-b-0 border-zinc-200 dark:border-zinc-700 bg-zinc-100 dark:bg-zinc-800 text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300 mr-0.5 flex-shrink-0"
        >
          🗺 Mapa
        </button>

        {/* Abas do stack */}
        {breadcrumbNodes.map((node, i) => {
          const isActive = i === breadcrumbNodes.length - 1
          return (
            <button
              key={node.id}
              onClick={() => i < breadcrumbNodes.length - 1 ? onNavigateBack(i + 1) : undefined}
              className={`flex items-center gap-1.5 px-3 py-2 text-xs rounded-t-lg border border-b-0 mr-0.5 flex-shrink-0 transition-colors ${
                isActive
                  ? 'border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-zinc-800 dark:text-zinc-100 font-medium border-b-0 -mb-px'
                  : 'border-transparent bg-zinc-100 dark:bg-zinc-800 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-900'
              }`}
            >
              {/* Ícone de cor por tipo */}
              <span className={`w-2 h-2 rounded-full flex-shrink-0 ${
                node.type === 'area' ? 'bg-violet-400' :
                node.type === 'goal' ? 'bg-teal-400' :
                node.type === 'task' ? 'bg-zinc-400' : 'bg-zinc-300'
              }`} />
              {node.label}
              {/* X só nas abas não-ativas (fecha/volta) */}
              {!isActive && (
                <span className="ml-0.5 text-zinc-300 hover:text-zinc-500">×</span>
              )}
            </button>
          )
        })}
      </div>

      {/* ── Título do nó atual ── */}
      <div className="px-4 py-2 border-b border-zinc-100 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 flex items-center gap-2 flex-shrink-0">
        <span className="text-sm font-semibold text-zinc-700 dark:text-zinc-200">{currentNode.label}</span>
        {currentNode.sublabel && <span className="text-xs text-zinc-400">{currentNode.sublabel}</span>}
        {currentNode.note && <span className="text-xs text-zinc-300 dark:text-zinc-600 truncate max-w-xs mr-2">{currentNode.note}</span>}
        <button
          onClick={() => store.addNode(currentId, 'rect')}
          className="ml-auto flex items-center gap-1 px-2.5 py-1.5 text-xs bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-lg text-zinc-600 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-700 shadow-sm transition-colors"
          title="Adicionar um novo nó dentro desta aba"
        >
          + Novo nó interno
        </button>
      </div>

      {/* ── Mini-canvas com os filhos ── */}
      <div
        ref={containerRef}
        className="flex-1 relative overflow-hidden cursor-grab active:cursor-grabbing"
        onMouseDown={e => {
          const el = e.target as HTMLElement
          if (el.closest('[data-nodrag]')) return
          if (el === containerRef.current || el.dataset.canvasBg !== undefined) {
            isPanRef.current = true
            startPan(e.clientX, e.clientY)
          }
        }}
        onMouseMove={e => { if (isPanRef.current) movePan(e.clientX, e.clientY) }}
        onMouseUp={() => { isPanRef.current = false; endPan() }}
        onMouseLeave={() => { isPanRef.current = false; endPan() }}
        data-canvas-bg=""
      >
        {/* Dot grid */}
        <svg className="absolute inset-0 w-full h-full pointer-events-none opacity-20">
          <defs>
            <pattern id="dots-drill" x="0" y="0" width="24" height="24" patternUnits="userSpaceOnUse">
              <circle cx="2" cy="2" r="1" fill="#a1a1aa" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#dots-drill)" />
        </svg>

        {/* Mundo com pan/zoom */}
        <div
          className="absolute"
          style={{ transform: `translate(${transform.x}px,${transform.y}px) scale(${transform.scale})`, transformOrigin: '0 0' }}
        >
          {/* Conexões entre filhos (se houver) */}
          <svg className="absolute inset-0 w-full h-full pointer-events-none" style={{overflow: 'visible'}}>
            {connections
              .filter(c => allDrillNodes.some(ch => ch.id === c.fromId) && allDrillNodes.some(ch => ch.id === c.toId))
              .map(conn => {
                const from = positions[conn.fromId]
                const to = positions[conn.toId]
                if (!from || !to) return null
                return (
                  <line key={conn.id}
                    x1={from.x} y1={from.y} x2={to.x} y2={to.y}
                    stroke="#d4d4d8" strokeWidth="1.5"
                    strokeDasharray={conn.style === 'dashed' ? '6 4' : conn.style === 'dotted' ? '2 4' : undefined}
                  />
                )
              })}
          </svg>

          {/* Nós filhos + Nó pai */}
          {Object.keys(positions).length > 0 && nodesWithPos.map(n => (
            <MapNodeEl key={n.id}
              node={n}
              selected={n.id === selectedId}
              scale={transform.scale}
              onSelect={onSelect}
              onDragEnd={(id, x, y) => {
                setPositions(p => ({ ...p, [id]: { x, y } }))
                if (id !== currentId) {
                  store.moveNode(id, x, y)
                }
              }}
              onToggleCollapse={store.toggleCollapse}
              onExpand={id => {
                if (id === currentId) return // Impede duplo clique no pai de abrir outra aba igual
                const node = allNodes.find(nd => nd.id === id)
                if (node && node.type === 'rect') onNavigateTo(id)
              }}
              onResize={(id, w, h) => store.updateNode(id, { width: w, height: h })}
              onToggleCheck={store.toggleCheckItem}
            />
          ))}
        </div>

        {/* Empty state */}
        {children.length === 0 && (
          <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
            <div className="text-center text-zinc-300 dark:text-zinc-600 mb-4">
              <div className="text-3xl mb-2">○</div>
              <div className="text-sm">Nenhum filho ainda</div>
            </div>
            <button
              className="pointer-events-auto px-4 py-2 bg-violet-600 text-white rounded-lg text-sm font-medium hover:bg-violet-700 shadow-sm transition-colors"
              onClick={() => store.addNode(currentId, 'rect')}
            >
              + Criar primeiro nó
            </button>
          </div>
        )}

        {/* Zoom toolbar */}
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-1 bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-full px-3 py-1.5 shadow-sm z-10">
          <button onClick={() => zoom(-1, 0, 0)} className="p-1.5 hover:bg-zinc-100 dark:hover:bg-zinc-700 rounded-full text-zinc-500"><ZoomOut size={14} /></button>
          <span className="text-xs text-zinc-400 min-w-[36px] text-center">{Math.round(transform.scale * 100)}%</span>
          <button onClick={() => zoom(1, 0, 0)} className="p-1.5 hover:bg-zinc-100 dark:hover:bg-zinc-700 rounded-full text-zinc-500"><ZoomIn size={14} /></button>
          <div className="w-px h-3 bg-zinc-200 dark:bg-zinc-600 mx-0.5" />
          <button onClick={() => resetView(containerRef.current?.clientWidth ?? 600, containerRef.current?.clientHeight ?? 400)} className="p-1.5 hover:bg-zinc-100 dark:hover:bg-zinc-700 rounded-full text-zinc-500"><Home size={14} /></button>
        </div>
      </div>
    </div>
  )
}

// ── Outline / Tree View (Visão Geral) ────────────────────────────────────────
function OutlinePanel({ nodes, onSelect, onNavigate }: { nodes: MapNode[], onSelect: (id: string) => void, onNavigate: (id: string) => void }) {
  const roots = nodes.filter(n => !n.parentId)

  const renderNode = (nodeId: string, depth: number) => {
    const node = nodes.find(n => n.id === nodeId)
    if (!node) return null
    const children = nodes.filter(n => node.childIds.includes(n.id))

    return (
      <div key={node.id}>
        <div
          className="flex items-center gap-2 py-1.5 px-2 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer rounded group"
          style={{ paddingLeft: `${depth * 16 + 12}px` }}
          onClick={() => onSelect(node.id)}
          onDoubleClick={() => node.type === 'rect' && onNavigate(node.id)}
        >
          <span className="text-xs flex-shrink-0">{node.type === 'rect' ? '📁' : (node.childIds.length > 0 ? '📂' : '📄')}</span>
          <span className="text-sm text-zinc-700 dark:text-zinc-200 truncate">{node.label} {node.isInner ? '(interno)' : ''}</span>
        </div>
        {children.map(c => renderNode(c.id, depth + 1))}
      </div>
    )
  }

  return (
    <div className="flex flex-col h-full bg-white dark:bg-zinc-900">
      <div className="px-4 py-3 border-b border-zinc-200 dark:border-zinc-700 flex-shrink-0">
        <span className="text-sm font-medium text-zinc-700 dark:text-zinc-200">Estrutura do Mapa</span>
        <p className="text-xs text-zinc-500 mt-1">Visão em árvore de todos os nós e seus filhos.</p>
      </div>
      <div className="flex-1 overflow-y-auto py-2">
        {roots.map(r => renderNode(r.id, 0))}
      </div>
    </div>
  )
}

// ── Main App ─────────────────────────────────────────────────────────────────
export default function App() {
  const canvasRef = useRef<HTMLDivElement>(null)
  const store = useMapStore()
  const { transform, zoom, startPan, movePan, endPan, resetView } = useCanvas({
    x: typeof window !== 'undefined' ? window.innerWidth * 0.4 : 500,
    y: typeof window !== 'undefined' ? window.innerHeight * 0.5 : 400,
    scale: 0.75,
  })

  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [sidePanel, setSidePanel] = useState<SidePanel>(null)
  const [fullView, setFullView] = useState(false)
  const [overlayStack, setOverlayStack] = useState<string[]>([])
  const [showGlossary, setShowGlossary] = useState(false)
  const isPanningRef = useRef(false)

  const selectedNode = selectedId ? store.data.nodes.find(n => n.id === selectedId) ?? null : null

  const handleSelect = useCallback((id: string) => {
    setSelectedId(id)
    setSidePanel('edit')
  }, [])

  const handleExpand = useCallback((id: string) => {
    const node = store.data.nodes.find(n => n.id === id)
    if (!node || node.type !== 'rect') return
    setOverlayStack(prev => [...prev, id])
    setSidePanel(null) // Fecha a aba lateral automaticamente ao entrar no nó
  }, [store.data.nodes])

  const handleNavigateBack = useCallback((index: number) => {
    setOverlayStack(prev => prev.slice(0, index))
  }, [])

  const handleClose = useCallback(() => {
    setOverlayStack([])
  }, [])

  // Canvas pan
  const onMouseDown = (e: React.MouseEvent) => {
    if ((e.target as HTMLElement).closest('[data-nodrag]')) return
    const el = e.target as HTMLElement
    if (el === canvasRef.current || el.dataset.canvasBg !== undefined) {
      isPanningRef.current = true
      startPan(e.clientX, e.clientY)
    }
  }
  const onMouseMove = (e: React.MouseEvent) => { if (isPanningRef.current) movePan(e.clientX, e.clientY) }
  const onMouseUp = () => { isPanningRef.current = false; endPan() }

  const onWheel = useCallback((e: WheelEvent) => {
    e.preventDefault()
    const rect = canvasRef.current!.getBoundingClientRect()
    zoom(e.deltaY < 0 ? 1 : -1, e.clientX - rect.left, e.clientY - rect.top)
  }, [zoom])

  useEffect(() => {
    const el = canvasRef.current
    if (!el) return
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  }, [onWheel])

  const handleReset = () => {
    const el = canvasRef.current
    if (!el) return
    resetView(el.clientWidth, el.clientHeight)
  }

  // Efeito em cascata: Garante que os filhos de um nó interno também sejam internos automaticamente
  useEffect(() => {
    const updates = store.data.nodes.filter(n => !n.isInner && n.parentId && store.data.nodes.find(p => p.id === n.parentId)?.isInner)
    updates.forEach(n => store.updateNode(n.id, { isInner: true }))
  }, [store.data.nodes, store])

  // Filtra os nós para o mapa principal
  const mainVisibleIds = new Set<string>()
  if (fullView) {
    // Visão global: mostra todos os nós e interconexões
    store.data.nodes.forEach(n => {
      if (store.visibleIds.has(n.id)) mainVisibleIds.add(n.id)
    })
  } else {
    // Visão limpa: esconde ramificações internas
    const traverse = (nodeId: string) => {
      const n = store.data.nodes.find(x => x.id === nodeId)
      if (!n || n.isInner || !store.visibleIds.has(nodeId)) return
      mainVisibleIds.add(nodeId)
      n.childIds.forEach(traverse)
    }
    store.data.nodes.filter(n => !n.parentId).forEach(n => traverse(n.id))
  }

  const visibleNodes = store.data.nodes.filter(n => mainVisibleIds.has(n.id))

  return (
    <div className="flex h-screen bg-zinc-50 dark:bg-zinc-950 overflow-hidden font-sans">
      {/* ── Main canvas ──────────────────────────────────────────────── */}
      <div
        ref={canvasRef}
        className="relative flex-1 overflow-hidden cursor-grab active:cursor-grabbing"
        onMouseDown={onMouseDown}
        onMouseMove={onMouseMove}
        onMouseUp={onMouseUp}
        onMouseLeave={onMouseUp}
        data-canvas-bg=""
      >
        {/* Dot grid */}
        <svg className="absolute inset-0 w-full h-full pointer-events-none opacity-30 dark:opacity-20">
          <defs>
            <pattern id="dots" x={transform.x % (24 * transform.scale)} y={transform.y % (24 * transform.scale)}
              width={24 * transform.scale} height={24 * transform.scale} patternUnits="userSpaceOnUse">
              <circle cx={2} cy={2} r={1} fill="#a1a1aa" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#dots)" />
        </svg>

        {/* World */}
        <div
          className="absolute"
          style={{ transform: `translate(${transform.x}px,${transform.y}px) scale(${transform.scale})`, transformOrigin: '0 0' }}
        >
          <ConnectionsLayer
            nodes={store.data.nodes}
            connections={store.data.connections}
            visibleIds={mainVisibleIds}
          />
          {visibleNodes.map(n => (
            <MapNodeEl key={n.id} node={n}
              selected={n.id === selectedId}
              scale={transform.scale}
              onSelect={handleSelect}
              onDragEnd={store.moveNode}
              onToggleCollapse={store.toggleCollapse}
              onExpand={handleExpand}
              onResize={(id, w, h) => store.updateNode(id, { width: w, height: h })}
              onToggleCheck={store.toggleCheckItem}
            />
          ))}
        </div>

        {/* ── Overlay stack ─────────────────────────────────────────── */}
        {overlayStack.length > 0 && (
          <DrillCanvas
            stack={overlayStack}
            allNodes={store.data.nodes}
            connections={store.data.connections}
            store={store}
            onNavigateTo={handleExpand}
            onNavigateBack={handleNavigateBack}
            onClose={handleClose}
            onSelect={handleSelect}
            selectedId={selectedId}
          />
        )}

        {/* ── Toolbar ───────────────────────────────────────────────── */}
        <div className="absolute bottom-5 left-1/2 -translate-x-1/2 flex items-center gap-1 bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-full px-3 py-1.5 shadow-sm z-40">
          <button onClick={() => zoom(-1, 0, 0)} className="p-1.5 hover:bg-zinc-100 dark:hover:bg-zinc-700 rounded-full text-zinc-500" title="Zoom −"><ZoomOut size={15} /></button>
          <span className="text-xs text-zinc-400 min-w-[40px] text-center">{Math.round(transform.scale * 100)}%</span>
          <button onClick={() => zoom(1, 0, 0)} className="p-1.5 hover:bg-zinc-100 dark:hover:bg-zinc-700 rounded-full text-zinc-500" title="Zoom +"><ZoomIn size={15} /></button>
          <div className="w-px h-4 bg-zinc-200 dark:bg-zinc-600 mx-1" />
          <button onClick={handleReset} className="p-1.5 hover:bg-zinc-100 dark:hover:bg-zinc-700 rounded-full text-zinc-500" title="Centralizar"><Home size={15} /></button>
        </div>

        {/* ── Top-right buttons ─────────────────────────────────────── */}
        <div className="absolute top-4 right-4 flex gap-2 z-40">
          <button onClick={() => setShowGlossary(true)}
            className="p-2 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 shadow-sm"
            title="Glossário">
            <HelpCircle size={15} />
          </button>
          <button
            onClick={() => setFullView(!fullView)}
            className={`p-2 rounded-xl border shadow-sm ${fullView ? 'bg-violet-600 text-white border-violet-600' : 'bg-white dark:bg-zinc-800 border-zinc-200 dark:border-zinc-700 text-zinc-500 hover:bg-zinc-50 dark:hover:bg-zinc-700'}`}
            title="Visão Global (mostrar tudo e conexões cruzadas)">
            <Globe size={15} />
          </button>
          <button
            onClick={() => setSidePanel(p => p === 'outline' ? null : 'outline')}
            className={`p-2 rounded-xl border shadow-sm ${sidePanel === 'outline' ? 'bg-violet-600 text-white border-violet-600' : 'bg-white dark:bg-zinc-800 border-zinc-200 dark:border-zinc-700 text-zinc-500 hover:bg-zinc-50 dark:hover:bg-zinc-700'}`}
            title="Estrutura do Mapa">
            <List size={15} />
          </button>
          <button
            onClick={() => setSidePanel(p => p === 'progress' ? null : 'progress')}
            className={`p-2 rounded-xl border shadow-sm ${sidePanel === 'progress' ? 'bg-violet-600 text-white border-violet-600' : 'bg-white dark:bg-zinc-800 border-zinc-200 dark:border-zinc-700 text-zinc-500 hover:bg-zinc-50 dark:hover:bg-zinc-700'}`}
            title="Progresso">
            <BarChart2 size={15} />
          </button>
          {selectedNode && (
            <button
              onClick={() => setSidePanel(p => p === 'edit' ? null : 'edit')}
              className={`p-2 rounded-xl border shadow-sm ${sidePanel === 'edit' ? 'bg-violet-600 text-white border-violet-600' : 'bg-white dark:bg-zinc-800 border-zinc-200 dark:border-zinc-700 text-zinc-500 hover:bg-zinc-50 dark:hover:bg-zinc-700'}`}
              title="Editar nó">
              <Edit3 size={15} />
            </button>
          )}
        </div>

        {/* ── Glossary modal ─────────────────────────────────────────── */}
        {showGlossary && (
          <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/30" onClick={() => setShowGlossary(false)}>
            <div className="bg-white dark:bg-zinc-900 rounded-2xl shadow-xl p-6 w-96 max-h-[80vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
              <div className="flex items-center justify-between mb-4">
                <span className="font-medium text-zinc-800 dark:text-zinc-100 text-sm">Glossário de formas</span>
                <button onClick={() => setShowGlossary(false)} className="text-zinc-400 hover:text-zinc-600"><X size={16} /></button>
              </div>
              <div className="space-y-3">
                {GLOSSARY.map((g, i) => (
                  <div key={i} className="flex items-start gap-3">
                    <div className={`w-7 h-7 rounded-lg flex-shrink-0 flex items-center justify-center text-xs font-bold text-zinc-600 ${g.color}`}>
                      {g.shape}
                    </div>
                    <div>
                      <div className="text-xs font-medium text-zinc-700 dark:text-zinc-200">{g.label}</div>
                      <div className="text-xs text-zinc-400 dark:text-zinc-500 mt-0.5">{g.desc}</div>
                    </div>
                  </div>
                ))}
              </div>
              <div className="mt-4 pt-3 border-t border-zinc-100 dark:border-zinc-800 text-xs text-zinc-400">
                Dica: <strong>duplo clique</strong> em nós quadrados (Retângulo) abre a navegação por abas.
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ── Side panel ────────────────────────────────────────────────── */}
      {sidePanel && (
        <div className="w-72 border-l border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 flex flex-col h-full flex-shrink-0">
          {sidePanel === 'edit' && selectedNode && (
            <EditPanel
              node={selectedNode}
              onClose={() => setSidePanel(null)}
              onUpdate={store.updateNode}
              onDelete={(id) => { store.deleteNode(id); setSelectedId(null); setSidePanel(null) }}
              onAddChild={(parentId, type) => store.addNode(parentId, type)}
              onToggleCheck={store.toggleCheckItem}
              onAddCheckItem={store.addCheckItem}
            />
          )}
          {sidePanel === 'progress' && (
            <ProgressPanel nodes={store.data.nodes} />
          )}
          {sidePanel === 'outline' && (
            <OutlinePanel nodes={store.data.nodes} onSelect={handleSelect} onNavigate={handleExpand} />
          )}
        </div>
      )}
    </div>
  )
}
