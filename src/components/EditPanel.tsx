import { useState } from 'react'
import { X, Plus, Trash2 } from 'lucide-react'
import type { MapNode, NodeType, CheckItem } from '../types'

interface EditPanelProps {
  node: MapNode | null
  onClose: () => void
  onUpdate: (id: string, patch: Partial<MapNode>) => void
  onDelete: (id: string) => void
  onAddChild: (parentId: string, type: NodeType) => void
  onToggleCheck: (nodeId: string, itemId: string) => void
  onAddCheckItem: (nodeId: string, text: string) => void
}

const NODE_TYPE_OPTIONS: { value: NodeType; label: string }[] = [
  { value: 'area',        label: 'Área (círculo grande)' },
  { value: 'goal',        label: 'Objetivo' },
  { value: 'task',        label: 'Tarefa' },
  { value: 'decision',    label: 'Decisão (gateway)' },
  { value: 'possibility', label: 'Possibilidade (pontilhado)' },
  { value: 'rect',        label: 'Retângulo' },
  { value: 'diamond',     label: 'Losango (BPMN)' },
  { value: 'checklist',   label: 'Checklist (visível)' },
]

export function EditPanel({ node, onClose, onUpdate, onDelete, onAddChild, onToggleCheck, onAddCheckItem }: EditPanelProps) {
  const [newItemText, setNewItemText] = useState('')

  if (!node) return null

  const handleField = (field: keyof MapNode, value: string) => {
    onUpdate(node.id, { [field]: value })
  }

  const handleAddItem = () => {
    if (!newItemText.trim()) return
    onAddCheckItem(node.id, newItemText.trim())
    setNewItemText('')
  }

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-zinc-200 dark:border-zinc-700">
        <span className="text-sm font-medium text-zinc-700 dark:text-zinc-200">Editar nó</span>
        <button onClick={onClose} className="text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-300">
          <X size={16} />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-4 py-3 space-y-4">
        {/* Label */}
        <div>
          <label className="text-xs text-zinc-500 dark:text-zinc-400 block mb-1">Título</label>
          <input
            className="w-full text-sm border border-zinc-200 dark:border-zinc-600 rounded-lg px-3 py-2 bg-white dark:bg-zinc-800 text-zinc-800 dark:text-zinc-100 focus:outline-none focus:ring-1 focus:ring-violet-400"
            value={node.label}
            onChange={e => handleField('label', e.target.value)}
          />
        </div>

        {/* Sublabel */}
        <div>
          <label className="text-xs text-zinc-500 dark:text-zinc-400 block mb-1">Subtítulo</label>
          <input
            className="w-full text-sm border border-zinc-200 dark:border-zinc-600 rounded-lg px-3 py-2 bg-white dark:bg-zinc-800 text-zinc-800 dark:text-zinc-100 focus:outline-none focus:ring-1 focus:ring-violet-400"
            value={node.sublabel ?? ''}
            onChange={e => handleField('sublabel', e.target.value)}
            placeholder="opcional"
          />
        </div>

        {/* Note */}
        <div>
          <label className="text-xs text-zinc-500 dark:text-zinc-400 block mb-1">Nota</label>
          <textarea
            className="w-full text-sm border border-zinc-200 dark:border-zinc-600 rounded-lg px-3 py-2 bg-white dark:bg-zinc-800 text-zinc-800 dark:text-zinc-100 focus:outline-none focus:ring-1 focus:ring-violet-400 resize-none"
            rows={3}
            value={node.note ?? ''}
            onChange={e => handleField('note', e.target.value)}
            placeholder="Contexto, links, ideias..."
          />
        </div>

        {/* Type */}
        {node.id !== 'self' && (
          <div>
            <label className="text-xs text-zinc-500 dark:text-zinc-400 block mb-1">Tipo</label>
            <select
              className="w-full text-sm border border-zinc-200 dark:border-zinc-600 rounded-lg px-3 py-2 bg-white dark:bg-zinc-800 text-zinc-800 dark:text-zinc-100 focus:outline-none focus:ring-1 focus:ring-violet-400"
              value={node.type}
              onChange={e => handleField('type', e.target.value)}
            >
              {NODE_TYPE_OPTIONS.map(o => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
          </div>
      )}

      {/* Inner Node Toggle */}
      {node.parentId && (
        <div className="pt-1">
          <label className="flex items-start gap-2.5 cursor-pointer p-2.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/50 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors">
            <input
              type="checkbox"
              checked={!!node.isInner}
              onChange={e => onUpdate(node.id, { isInner: e.target.checked })}
              className="mt-0.5 accent-violet-500 w-4 h-4 rounded border-zinc-300"
            />
            <div className="flex flex-col">
              <span className="text-sm font-medium text-zinc-700 dark:text-zinc-200 leading-tight">Nó interno</span>
              <span className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5">Exibir apenas dentro da aba do nó pai.</span>
            </div>
          </label>
        </div>
        )}

        {/* Check items */}
        {node.checkItems !== undefined && (
          <div>
            <label className="text-xs text-zinc-500 dark:text-zinc-400 block mb-2">Lista de tarefas</label>
            <div className="space-y-1.5">
              {node.checkItems.map((item: CheckItem) => (
                <label key={item.id} className="flex items-center gap-2 cursor-pointer group">
                  <input
                    type="checkbox"
                    checked={item.done}
                    onChange={() => onToggleCheck(node.id, item.id)}
                    className="accent-violet-500 w-4 h-4 rounded"
                  />
                  <span className={`text-sm flex-1 ${item.done ? 'line-through text-zinc-400' : 'text-zinc-700 dark:text-zinc-200'}`}>
                    {item.text}
                  </span>
                </label>
              ))}
              <div className="flex gap-2 mt-2">
                <input
                  className="flex-1 text-xs border border-zinc-200 dark:border-zinc-600 rounded-lg px-2 py-1.5 bg-white dark:bg-zinc-800 text-zinc-800 dark:text-zinc-100 focus:outline-none focus:ring-1 focus:ring-violet-400"
                  value={newItemText}
                  onChange={e => setNewItemText(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && handleAddItem()}
                  placeholder="Novo item..."
                />
                <button
                  onClick={handleAddItem}
                  className="px-2 py-1.5 rounded-lg bg-violet-100 dark:bg-violet-900 text-violet-700 dark:text-violet-300 hover:bg-violet-200 text-xs"
                >
                  <Plus size={14} />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Add child */}
        <div>
          <label className="text-xs text-zinc-500 dark:text-zinc-400 block mb-2">Adicionar filho</label>
          <div className="flex flex-wrap gap-1.5">
            {NODE_TYPE_OPTIONS.map(o => (
              <button
                key={o.value}
                onClick={() => onAddChild(node.id, o.value)}
                className="text-xs px-2.5 py-1 rounded-full border border-zinc-200 dark:border-zinc-600 hover:bg-zinc-100 dark:hover:bg-zinc-700 text-zinc-600 dark:text-zinc-300"
              >
                + {o.label.split(' ')[0]}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Footer */}
      {node.id !== 'self' && (
        <div className="px-4 py-3 border-t border-zinc-200 dark:border-zinc-700">
          <button
            onClick={() => onDelete(node.id)}
            className="w-full flex items-center justify-center gap-1.5 text-xs text-red-500 hover:text-red-700 py-2 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20"
          >
            <Trash2 size={13} /> Apagar nó e filhos
          </button>
        </div>
      )}
    </div>
  )
}
