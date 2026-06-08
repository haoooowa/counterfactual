import { useState, useEffect } from 'react';
import { useScenarioDetail } from '../store/useStore';
import { plausibilityColor, DIMENSION_COLORS } from '../types';
import type { CausalNode } from '../types';
import { X, Lightning, Trash, FloppyDisk, PencilSimple } from '@phosphor-icons/react';

export default function NodeInspector() {
  const nodes = useScenarioDetail((s) => s.nodes);
  const selectedNodeId = useScenarioDetail((s) => s.selectedNodeId);
  const selectNode = useScenarioDetail((s) => s.selectNode);
  const updateNode = useScenarioDetail((s) => s.updateNode);
  const deleteNode = useScenarioDetail((s) => s.deleteNode);
  const reasonFromNode = useScenarioDetail((s) => s.reasonFromNode);
  const scenario = useScenarioDetail((s) => s.scenario);
  const reasoningLoading = useScenarioDetail((s) => s.reasoningLoading);
  const reasoningNodeId = useScenarioDetail((s) => s.reasoningNodeId);

  const node = nodes.find((n) => n.id === selectedNodeId) || null;

  // Editing state
  const [editing, setEditing] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [editPlausibility, setEditPlausibility] = useState(5);
  const [isDirty, setIsDirty] = useState(false);

  useEffect(() => {
    if (node) {
      setEditTitle(node.title);
      setEditDesc(node.description);
      setEditPlausibility(node.plausibility);
      setIsDirty(false);
      setEditing(false);
    }
  }, [node?.id]);

  if (!node) {
    return (
      <aside className="w-96 bg-[var(--color-surface)] border-l border-[var(--color-border)] flex items-center justify-center shrink-0">
        <div className="text-center px-4">
          <div className="w-10 h-10 rounded-xl bg-[var(--color-surface-raised)] border border-[var(--color-border)] flex items-center justify-center mx-auto mb-3">
            <Lightning size={18} weight="duotone" className="text-[var(--color-text-muted)]" />
          </div>
          <p className="text-xs text-[var(--color-text-muted)] leading-relaxed">
            点击图中节点<br />查看详情
          </p>
        </div>
      </aside>
    );
  }

  const handleSave = async () => {
    if (!isDirty) return;
    await updateNode(node.id, {
      title: editTitle,
      description: editDesc,
      plausibility: editPlausibility,
    } as Partial<CausalNode>);
    setIsDirty(false);
  };

  const handleDelete = async () => {
    if (node.depth === 0) return;
    if (window.confirm('删除此节点及其所有下游节点？')) {
      await deleteNode(node.id);
      selectNode(null);
    }
  };

  const handleReason = () => {
    if (scenario && !reasoningLoading) {
      reasonFromNode(scenario.id, node.id);
    }
  };

  const isReasoning = reasoningLoading && reasoningNodeId === node.id;
  const color = plausibilityColor(editPlausibility);

  return (
    <aside className="w-96 bg-[var(--color-surface)] border-l border-[var(--color-border)] overflow-y-auto flex flex-col shrink-0">
      <div className="p-5">
        {/* Header */}
        <div className="flex items-center justify-between mb-5">
          <h3 className="text-[11px] tracking-[0.12em] uppercase text-[var(--color-text-muted)] font-semibold">
            节点详情
          </h3>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setEditing(!editing)}
              className={`p-1.5 rounded-md transition-colors ${
                editing
                  ? 'bg-[var(--color-accent)]/20 text-[var(--color-accent)]'
                  : 'hover:bg-[var(--color-surface-raised)] text-[var(--color-text-muted)] hover:text-[var(--color-text-secondary)]'
              }`}
              title={editing ? '退出编辑' : '编辑'}
              aria-label={editing ? '退出编辑模式' : '编辑节点'}
            >
              <PencilSimple size={14} weight={editing ? 'fill' : 'regular'} />
            </button>
            <button
              type="button"
              onClick={() => selectNode(null)}
              className="p-1.5 rounded-md hover:bg-[var(--color-surface-raised)] text-[var(--color-text-muted)] hover:text-[var(--color-text-secondary)] transition-colors"
              title="关闭"
              aria-label="关闭节点详情"
            >
              <X size={14} weight="bold" />
            </button>
          </div>
        </div>

        {/* Title */}
        {editing ? (
          <>
            <label htmlFor="node-title" className="block text-[11px] font-medium text-[var(--color-text-muted)] mb-1.5">
              标题
            </label>
            <input
              id="node-title"
              value={editTitle}
              onChange={(e) => { setEditTitle(e.target.value); setIsDirty(true); }}
              className="w-full bg-[var(--color-surface-raised)] border border-[var(--color-border)] rounded-lg px-3 py-2 text-sm text-[var(--color-text-primary)] focus:outline-none focus:border-[var(--color-accent)] mb-4"
            />
          </>
        ) : (
          <h2 className="text-base font-semibold text-[var(--color-text-primary)] leading-snug mb-4">
            {node.title}
          </h2>
        )}

        {/* Plausibility + Meta bar */}
        <div className="flex items-center gap-3 mb-4">
          <div
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold"
            style={{ backgroundColor: `${color}18`, color }}
          >
            <span className="w-2 h-2 rounded-full" style={{ backgroundColor: color }} />
            可信度 {node.plausibility}/10
          </div>
          <span className="text-[11px] text-[var(--color-text-muted)]">
            层级 {node.depth}
          </span>
          {node.branch_label && (
            <span className="text-[11px] text-violet-400 bg-violet-400/10 px-2 py-0.5 rounded">
              {node.branch_label}
            </span>
          )}
        </div>

        {editing && (
          <div className="mb-4">
            <label htmlFor="node-plausibility" className="block text-[11px] font-medium text-[var(--color-text-muted)] mb-1.5">
              调整可信度
            </label>
            <input
              id="node-plausibility"
              type="range"
              title={`可信度 ${editPlausibility}/10`}
              min={1}
              max={10}
              value={editPlausibility}
              onChange={(e) => { setEditPlausibility(parseInt(e.target.value)); setIsDirty(true); }}
              className="w-full"
            />
          </div>
        )}

        {/* Description: read mode vs edit mode */}
        {editing ? (
          <div className="mb-4">
            <label htmlFor="node-desc" className="block text-[11px] font-medium text-[var(--color-text-muted)] mb-1.5">
              描述
            </label>
            <textarea
              id="node-desc"
              value={editDesc}
              onChange={(e) => { setEditDesc(e.target.value); setIsDirty(true); }}
              rows={10}
              className="w-full bg-[var(--color-surface-raised)] border border-[var(--color-border)] rounded-lg px-3 py-2.5 text-sm text-[var(--color-text-primary)] leading-relaxed focus:outline-none focus:border-[var(--color-accent)] resize-none"
            />
          </div>
        ) : (
          <div className="mb-5">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-medium text-[var(--color-text-muted)]">描述</span>
            </div>
            <div className="text-sm text-[var(--color-text-secondary)] leading-[1.75] whitespace-pre-line">
              {node.description || (
                <span className="text-[var(--color-text-muted)] italic">暂无描述</span>
              )}
            </div>
          </div>
        )}

        {/* Dimensions */}
        <div className="mb-5">
          <span className="block text-[11px] font-medium text-[var(--color-text-muted)] mb-2">
            维度标签
          </span>
          <div className="flex flex-wrap gap-1.5">
            {node.dimensions?.length > 0 ? node.dimensions.map((dim) => (
              <span
                key={dim}
                className="text-[11px] px-2 py-0.5 rounded font-medium"
                style={{
                  color: DIMENSION_COLORS[dim] || '#888',
                  backgroundColor: `${DIMENSION_COLORS[dim]}18` || '#88888818',
                }}
              >
                {dim}
              </span>
            )) : <span className="text-[11px] text-[var(--color-text-muted)]">-</span>}
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-col gap-2 pt-3 border-t border-[var(--color-border)]">
          {isDirty && (
            <button
              type="button"
              onClick={handleSave}
              className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 bg-[var(--color-accent)] hover:bg-[var(--color-accent-hover)] text-white text-sm font-medium rounded-lg transition-all active:scale-[0.98]"
            >
              <FloppyDisk size={14} weight="bold" />
              保存修改
            </button>
          )}

          {!editing && (
            <button
              type="button"
              onClick={() => setEditing(true)}
              className="w-full inline-flex items-center justify-center gap-1.5 py-2 text-sm font-medium rounded-lg text-[var(--color-text-muted)] hover:text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-raised)] transition-all border border-[var(--color-border)]"
            >
              <PencilSimple size={14} />
              编辑内容
            </button>
          )}

          <button
            type="button"
            onClick={handleReason}
            disabled={isReasoning}
            className={`w-full inline-flex items-center justify-center gap-1.5 py-2.5 text-sm font-medium rounded-lg transition-all ${
              isReasoning
                ? 'bg-[var(--color-surface-raised)] text-[var(--color-text-muted)] cursor-wait'
                : 'bg-violet-950/40 hover:bg-violet-950/70 text-violet-300 border border-violet-800/60 active:scale-[0.98]'
            }`}
          >
            <Lightning size={14} weight={isReasoning ? 'regular' : 'fill'} className={isReasoning ? 'animate-pulse' : ''} />
            {isReasoning ? '推理中...' : '展开推理'}
          </button>

          {node.depth > 0 && (
            <button
              type="button"
              onClick={handleDelete}
              className="w-full inline-flex items-center justify-center gap-1.5 py-2 text-sm font-medium rounded-lg text-red-400 hover:bg-red-950/30 transition-all border border-transparent hover:border-red-900/40 active:scale-[0.98]"
            >
              <Trash size={14} weight="bold" />
              删除节点
            </button>
          )}
        </div>
      </div>
    </aside>
  );
}
