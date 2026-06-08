import { memo } from 'react';
import {
  BaseEdge,
  EdgeLabelRenderer,
  getSmoothStepPath,
  type EdgeProps,
  type Edge,
} from '@xyflow/react';
import type { CausalEdge, RelationType } from '../../types';
import { RELATION_LABELS } from '../../types';

type CustomEdgeType = Edge<{ data: CausalEdge }, 'custom'>;

function CustomEdgeComponent(props: EdgeProps<CustomEdgeType>) {
  const {
    id,
    sourceX,
    sourceY,
    targetX,
    targetY,
    sourcePosition,
    targetPosition,
    data,
    selected,
  } = props;

  const [edgePath, labelX, labelY] = getSmoothStepPath({
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
  });

  const edgeData = data as unknown as CausalEdge | undefined;
  const relation: RelationType = edgeData?.relation || 'causes';
  const label = RELATION_LABELS[relation] || relation;

  return (
    <>
      <BaseEdge
        id={id}
        path={edgePath}
        className={selected ? '!stroke-[var(--color-text-muted)]' : '!stroke-[var(--color-border)]'}
        style={{
          strokeWidth: selected ? 2 : 1.25,
          strokeDasharray: relation === 'prevents' ? '5 3' : undefined,
        }}
      />
      <EdgeLabelRenderer>
        <div
          className="absolute pointer-events-none text-[10px] text-[var(--color-text-muted)] bg-[var(--color-surface)] px-1.5 py-0.5 rounded border border-[var(--color-border)] font-medium"
          style={{
            transform: `translate(-50%, -50%) translate(${labelX}px, ${labelY}px)`,
          }}
        >
          {label}
        </div>
      </EdgeLabelRenderer>
    </>
  );
}

export const CustomEdge = memo(CustomEdgeComponent);
