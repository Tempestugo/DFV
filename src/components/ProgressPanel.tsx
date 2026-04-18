import type { MapNode, CheckItem } from '../types'

interface ProgressPanelProps {
  nodes: MapNode[]
}

export function ProgressPanel({ nodes }: ProgressPanelProps) {
  const withItems = nodes.filter(n => n.checkItems && n.checkItems.length > 0)

  const totalDone = withItems.reduce((s, n) => s + n.checkItems!.filter((c: CheckItem) => c.done).length, 0)
  const totalAll  = withItems.reduce((s, n) => s + n.checkItems!.length, 0)
  const overallPct = totalAll > 0 ? Math.round((totalDone / totalAll) * 100) : 0

  return (
    <div className="flex flex-col h-full">
      <div className="px-4 py-3 border-b border-zinc-200 dark:border-zinc-700">
        <span className="text-sm font-medium text-zinc-700 dark:text-zinc-200">Progresso geral</span>
      </div>

      <div className="px-4 py-3 border-b border-zinc-200 dark:border-zinc-700">
        <div className="flex items-end justify-between mb-1">
          <span className="text-xs text-zinc-500 dark:text-zinc-400">Total de tarefas</span>
          <span className="text-lg font-medium text-violet-600 dark:text-violet-400">{overallPct}%</span>
        </div>
        <div className="w-full bg-zinc-100 dark:bg-zinc-700 rounded-full h-2">
          <div
            className="bg-violet-500 h-2 rounded-full transition-all"
            style={{ width: `${overallPct}%` }}
          />
        </div>
        <div className="text-xs text-zinc-400 mt-1">{totalDone} de {totalAll} concluídas</div>
      </div>

      <div className="flex-1 overflow-y-auto px-4 py-3 space-y-4">
        {withItems.map(n => {
          const done = n.checkItems!.filter((c: CheckItem) => c.done).length
          const total = n.checkItems!.length
          const pct = Math.round((done / total) * 100)
          return (
            <div key={n.id}>
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-medium text-zinc-600 dark:text-zinc-300">{n.label}</span>
                <span className="text-xs text-zinc-400">{done}/{total}</span>
              </div>
              <div className="w-full bg-zinc-100 dark:bg-zinc-700 rounded-full h-1.5">
                <div
                  className="bg-teal-400 h-1.5 rounded-full transition-all"
                  style={{ width: `${pct}%` }}
                />
              </div>
              {/* Items */}
              <div className="mt-1.5 space-y-0.5">
                {n.checkItems!.map((item: CheckItem) => (
                  <div key={item.id} className="flex items-center gap-1.5">
                    <div className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${item.done ? 'bg-teal-400' : 'bg-zinc-300 dark:bg-zinc-600'}`} />
                    <span className={`text-xs ${item.done ? 'line-through text-zinc-400' : 'text-zinc-500 dark:text-zinc-400'}`}>
                      {item.text}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
