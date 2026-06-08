import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ReactFlowProvider } from '@xyflow/react';
import { ArrowLeft, TreeStructure } from '@phosphor-icons/react';

import { useScenarioDetail } from '../store/useStore';
import GraphCanvas from '../components/graph/GraphCanvas';
import NodeInspector from '../components/NodeInspector';

export default function ScenarioPage() {
  const { id } = useParams<{ id: string }>();
  const { scenario, fetchScenario, reasoningLoading, reasonFromNode } = useScenarioDetail();
  const [branchMode, setBranchMode] = useState(false);
  const [branchPerspective, setBranchPerspective] = useState('');
  const selectedNodeId = useScenarioDetail((s) => s.selectedNodeId);

  useEffect(() => {
    if (id) fetchScenario(id);
  }, [id, fetchScenario]);

  if (!scenario) {
    return (
      <div className="min-h-screen bg-[var(--color-surface)] flex items-center justify-center">
        <div className="w-8 h-8 rounded-full border-2 border-[var(--color-border)] border-t-[var(--color-accent)] animate-spin" />
      </div>
    );
  }

  const handleBranchReason = async () => {
    if (!scenario || !selectedNodeId) return;
    await reasonFromNode(scenario.id, selectedNodeId, 4, branchPerspective || null);
    setBranchMode(false);
    setBranchPerspective('');
  };

  return (
    <div className="h-screen bg-[var(--color-surface)] flex flex-col overflow-hidden">
      {/* Top bar */}
      <header className="h-12 border-b border-[var(--color-border)] flex items-center px-4 gap-3 shrink-0 bg-[var(--color-surface)]/95 backdrop-blur-sm z-20">
        <Link
          to="/"
          className="flex items-center gap-1.5 text-[var(--color-text-muted)] hover:text-[var(--color-text-secondary)] transition-colors text-sm"
        >
          <ArrowLeft size={14} weight="bold" />
          <span className="hidden sm:inline">返回</span>
        </Link>

        <span className="w-px h-4 bg-[var(--color-border)]" />

        <h1 className="flex-1 text-sm font-medium text-[var(--color-text-primary)] truncate min-w-0">
          {scenario.title}
        </h1>

        <button
          type="button"
          onClick={() => setBranchMode(!branchMode)}
          disabled={!selectedNodeId}
          className={`inline-flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-md transition-all duration-200 ${
            branchMode
              ? 'bg-violet-950/60 text-violet-300 border border-violet-800/60'
              : 'text-[var(--color-text-muted)] hover:text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-raised)] disabled:opacity-30'
          }`}
          title="从选中节点创建分支推理"
        >
          <TreeStructure size={14} weight={branchMode ? 'fill' : 'regular'} />
          分支
        </button>
      </header>

      {/* Branch mode bar */}
      {branchMode && selectedNodeId && (
        <div className="h-11 bg-violet-950/30 border-b border-violet-900/40 flex items-center px-4 gap-2.5 shrink-0 z-10">
          <span className="text-[11px] text-violet-400/80 whitespace-nowrap">分支视角</span>
          <input
            value={branchPerspective}
            onChange={(e) => setBranchPerspective(e.target.value)}
            placeholder="经济视角、悲观推演..."
            className="flex-1 bg-transparent border-b border-violet-800/40 px-1 py-1 text-sm text-violet-100 placeholder:text-violet-700/60 focus:outline-none focus:border-violet-500"
            autoFocus
            onKeyDown={(e) => e.key === 'Enter' && handleBranchReason()}
          />
          <button
            type="button"
            onClick={handleBranchReason}
            disabled={reasoningLoading}
            className={`text-xs px-3 py-1 rounded-md transition-all ${
              reasoningLoading
                ? 'bg-transparent text-violet-500'
                : 'bg-violet-700/60 hover:bg-violet-700 text-violet-100'
            }`}
          >
            {reasoningLoading ? '推理中...' : '生成'}
          </button>
          <button
            type="button"
            onClick={() => setBranchMode(false)}
            className="text-xs text-violet-600 hover:text-violet-400 transition-colors"
          >
            取消
          </button>
        </div>
      )}

      {/* Main content */}
      <div className="flex-1 flex min-h-0">
        <div className="flex-1">
          <ReactFlowProvider>
            <GraphCanvas />
          </ReactFlowProvider>
        </div>

        <NodeInspector />
      </div>
    </div>
  );
}
