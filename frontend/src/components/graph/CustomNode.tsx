import { memo } from 'react';
import { Handle, Position, type NodeProps, type Node } from '@xyflow/react';
import type { CausalNode } from '../../types';
import { plausibilityColor, DIMENSION_COLORS } from '../../types';

type CustomNodeType = Node<{ data: CausalNode }, 'custom'>;

function CustomNodeComponent({ data, selected }: NodeProps<CustomNodeType>) {
  const node = data as unknown as CausalNode;
  const color = plausibilityColor(node.plausibility);
  const isRoot = node.depth === 0;

  return (
    <div
      className={`
        group relative rounded-xl px-4 py-3 min-w-[200px] max-w-[320px]
        transition-all duration-200 ease-out
        ${selected
          ? 'bg-[var(--color-surface-overlay)] border-[var(--color-text-muted)] shadow-lg shadow-black/20'
          : 'bg-[var(--color-surface-raised)]/90 border-[var(--color-border)]'
        }
        ${isRoot ? 'border-2' : 'border'}
        backdrop-blur-sm
      `}
      style={isRoot ? { borderColor: `${color}40` } : undefined}
    >
      {/* Root accent line */}
      {isRoot && (
        <div
          className="absolute top-0 left-0 right-0 h-0.5 rounded-t-xl"
          style={{ backgroundColor: color }}
        />
      )}

      {/* Plausibility indicator */}
      <div
        className="absolute top-2.5 right-2.5 w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-semibold text-white/90"
        style={{
          backgroundColor: color,
          boxShadow: `0 0 8px ${color}40`,
        }}
        title={`可信度: ${node.plausibility}/10`}
      >
        {node.plausibility}
      </div>

      {/* Root label */}
      {isRoot && (
        <span className="inline-block text-[10px] tracking-[0.12em] uppercase text-[var(--color-accent)] font-medium mb-1.5 pr-6">
          前提
        </span>
      )}

      {/* Branch label */}
      {node.branch_label && (
        <span className="inline-block text-[10px] font-medium text-violet-400 bg-violet-400/10 px-2 py-0.5 rounded-md mb-1.5">
          {node.branch_label}
        </span>
      )}

      <h3 className="text-[13px] font-semibold text-[var(--color-text-primary)] leading-snug mb-1 pr-6">
        {node.title}
      </h3>
      <p className="text-[11px] text-[var(--color-text-muted)] leading-relaxed line-clamp-5 max-h-24 overflow-hidden">
        {node.description}
      </p>

      {/* Dimension tags */}
      {node.dimensions && node.dimensions.length > 0 && (
        <div className="flex flex-wrap gap-1 mt-2.5 pt-2 border-t border-[var(--color-border)]/50">
          {node.dimensions.map((dim) => (
            <span
              key={dim}
              className="text-[10px] px-1.5 py-0.5 rounded font-medium"
              style={{
                color: DIMENSION_COLORS[dim] || '#888',
                backgroundColor: `${DIMENSION_COLORS[dim]}18` || '#88888818',
              }}
            >
              {dim}
            </span>
          ))}
        </div>
      )}

      <Handle
        type="target"
        position={Position.Left}
        className="!w-2.5 !h-2.5 !bg-[var(--color-text-muted)] !border-2 !border-[var(--color-surface)]"
      />
      <Handle
        type="source"
        position={Position.Right}
        className="!w-2.5 !h-2.5 !bg-[var(--color-text-muted)] !border-2 !border-[var(--color-surface)]"
      />
    </div>
  );
}

export const CustomNode = memo(CustomNodeComponent);
