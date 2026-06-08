import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useScenarioList } from '../store/useStore';
import ScenarioCreator from '../components/ScenarioCreator';
import { Planet, Plus, Trash, Sparkle } from '@phosphor-icons/react';

export default function ScenarioListPage() {
  const { scenarios, loading, fetchScenarios, deleteScenario } = useScenarioList();
  const [showCreator, setShowCreator] = useState(false);

  useEffect(() => {
    fetchScenarios();
  }, [fetchScenarios]);

  return (
    <div className="min-h-screen bg-[var(--color-surface)]">
      <div className="max-w-[960px] mx-auto px-6 pt-24 pb-16">
        {/* Header */}
        <header className="mb-16">
          <div className="flex items-center gap-3 mb-4">
            <Planet size={22} weight="duotone" className="text-[var(--color-accent)]" />
            <span className="text-[11px] tracking-[0.15em] uppercase text-[var(--color-text-muted)] font-medium">
              反事实推理引擎
            </span>
          </div>
          <h1 className="text-[42px] leading-[1.08] font-bold text-[var(--color-text-primary)] tracking-[-0.02em] mb-4">
            可能世界
          </h1>
          <p className="text-[var(--color-text-secondary)] text-[15px] leading-relaxed max-w-[520px]">
            选择一个历史节点，改变它，观察因果如何像涟漪一样扩散。
            每一次推理，都是通往另一个可能世界的窗口。
          </p>
          <button
            onClick={() => setShowCreator(true)}
            className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 bg-[var(--color-accent)] hover:bg-[var(--color-accent-hover)] text-white text-sm font-medium rounded-lg transition-all duration-200 active:scale-[0.98]"
          >
            <Plus size={16} weight="bold" />
            新建场景
          </button>
        </header>

        {/* Scenario list */}
        {loading ? (
          <div className="space-y-3">
            {[1, 2].map((i) => (
              <div key={i} className="h-[88px] rounded-xl bg-[var(--color-surface-raised)] animate-pulse" />
            ))}
          </div>
        ) : scenarios.length === 0 ? (
          <div className="py-24 flex flex-col items-center text-center">
            <div className="w-16 h-16 rounded-2xl bg-[var(--color-surface-raised)] border border-[var(--color-border)] flex items-center justify-center mb-6">
              <Sparkle size={28} weight="duotone" className="text-[var(--color-text-muted)]" />
            </div>
            <p className="text-[var(--color-text-secondary)] text-[15px] mb-1 font-medium">
              还没有场景
            </p>
            <p className="text-[var(--color-text-muted)] text-sm max-w-[320px]">
              创建一个反事实场景，探索可能世界的连锁影响
            </p>
          </div>
        ) : (
          <div className="space-y-1">
            {scenarios.map((s, idx) => (
              <Link
                key={s.id}
                to={`/scenario/${s.id}`}
                className="group flex items-center gap-6 px-4 py-4 -mx-4 rounded-xl hover:bg-[var(--color-surface-raised)] transition-colors duration-150"
                style={{
                  animation: `fadeSlideIn 0.4s ease-out ${idx * 0.06}s both`,
                }}
              >
                {/* Left: index number */}
                <span className="w-8 text-right text-xs text-[var(--color-text-muted)] tabular-nums shrink-0">
                  {(idx + 1).toString().padStart(2, '0')}
                </span>

                {/* Center: content */}
                <div className="flex-1 min-w-0">
                  <h3 className="text-[15px] font-semibold text-[var(--color-text-primary)] group-hover:text-[var(--color-accent)] transition-colors truncate leading-snug">
                    {s.title}
                  </h3>
                  <p className="text-sm text-[var(--color-text-muted)] mt-0.5 line-clamp-1 leading-relaxed">
                    {s.premise}
                  </p>
                </div>

                {/* Right: meta */}
                <div className="flex items-center gap-4 text-xs text-[var(--color-text-muted)] shrink-0">
                  <span>{s.node_count} 节点</span>
                  <span className="hidden sm:inline tabular-nums">
                    {new Date(s.created_at).toLocaleDateString('zh-CN', { month: 'short', day: 'numeric' })}
                  </span>
                  <button
                    onClick={async (e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      if (window.confirm('删除此场景？')) {
                        await deleteScenario(s.id);
                      }
                    }}
                    className="p-1.5 rounded-md hover:bg-red-950/50 text-[var(--color-text-muted)] hover:text-red-400 transition-all opacity-0 group-hover:opacity-100"
                    title="删除"
                  >
                    <Trash size={14} />
                  </button>
                </div>
              </Link>
            ))}
          </div>
        )}

        {/* Footer */}
        <footer className="mt-20 pt-6 border-t border-[var(--color-border)] flex items-center justify-between text-xs text-[var(--color-text-muted)]">
          <span>Counterfactual v0.1</span>
          <span>基于 DeepSeek 推理引擎</span>
        </footer>
      </div>

      {/* Inject keyframes */}
      <style>{`
        @keyframes fadeSlideIn {
          from { opacity: 0; transform: translateY(8px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>

      {showCreator && <ScenarioCreator onClose={() => setShowCreator(false)} />}
    </div>
  );
}
