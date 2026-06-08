import { useCallback, useMemo, useEffect } from 'react';
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  useNodesState,
  useEdgesState,
  type Node,
  type Edge,
  MarkerType,
  Panel,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';

import { CustomNode } from './CustomNode';
import { CustomEdge } from './CustomEdge';
import { useScenarioDetail } from '../../store/useStore';
import type { CausalNode as CausalNodeType, CausalEdge as CausalEdgeType } from '../../types';

const nodeTypes = { custom: CustomNode };
const edgeTypes = { custom: CustomEdge };

function toFlowNode(n: CausalNodeType): Node {
  return {
    id: n.id,
    type: 'custom',
    position: { x: n.position_x, y: n.position_y },
    data: n as any,
    draggable: true,
  };
}

function toFlowEdge(e: CausalEdgeType): Edge {
  return {
    id: e.id,
    type: 'custom',
    source: e.source_node_id,
    target: e.target_node_id,
    data: e as any,
    markerEnd: {
      type: MarkerType.ArrowClosed,
      width: 16,
      height: 16,
      color: '#475569',
    },
  };
}

export default function GraphCanvas() {
  const nodes = useScenarioDetail((s) => s.nodes);
  const edges = useScenarioDetail((s) => s.edges);
  const selectNode = useScenarioDetail((s) => s.selectNode);
  const updateNodePosition = useScenarioDetail((s) => s.updateNodePosition);
  const reasonFromNode = useScenarioDetail((s) => s.reasonFromNode);
  const scenario = useScenarioDetail((s) => s.scenario);
  const reasoningLoading = useScenarioDetail((s) => s.reasoningLoading);

  const flowNodes = useMemo(() => nodes.map(toFlowNode), [nodes]);
  const flowEdges = useMemo(() => edges.map(toFlowEdge), [edges]);

  const [rfNodes, setRfNodes, onNodesChange] = useNodesState(flowNodes);
  const [rfEdges, setRfEdges, onEdgesChange] = useEdgesState(flowEdges);

  // Sync from store to ReactFlow state
  useEffect(() => {
    setRfNodes(flowNodes);
    setRfEdges(flowEdges);
  }, [flowNodes, flowEdges, setRfNodes, setRfEdges]);

  const onNodeClick = useCallback(
    (_event: React.MouseEvent, node: Node) => {
      selectNode(node.id);
    },
    [selectNode],
  );

  const onNodeDoubleClick = useCallback(
    (_event: React.MouseEvent, node: Node) => {
      if (scenario && !reasoningLoading) {
        reasonFromNode(scenario.id, node.id);
      }
    },
    [scenario, reasoningLoading, reasonFromNode],
  );

  const onNodeDragStop = useCallback(
    (_event: unknown, node: Node) => {
      updateNodePosition(node.id, node.position.x, node.position.y);
    },
    [updateNodePosition],
  );

  const onPaneClick = useCallback(() => {
    selectNode(null);
  }, [selectNode]);

  return (
    <div className="w-full h-full">
      <ReactFlow
        nodes={rfNodes}
        edges={rfEdges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onNodeClick={onNodeClick}
        onNodeDoubleClick={onNodeDoubleClick}
        onNodeDragStop={onNodeDragStop}
        onPaneClick={onPaneClick}
        nodeTypes={nodeTypes}
        edgeTypes={edgeTypes}
        fitView
        fitViewOptions={{ padding: 0.3 }}
        minZoom={0.1}
        maxZoom={2}
        defaultEdgeOptions={{
          type: 'custom',
        }}
      >
        <Background color="#1a2332" gap={20} />
        <Controls className="!bg-[var(--color-surface-raised)] !border-[var(--color-border)] !rounded-lg !overflow-hidden" />
        <MiniMap
          nodeColor={(node) => {
            const n = node.data as unknown as CausalNodeType;
            if (n?.depth === 0) return '#d97706';
            if (n?.plausibility >= 8) return '#22c55e';
            if (n?.plausibility >= 6) return '#eab308';
            if (n?.plausibility >= 4) return '#f97316';
            return '#ef4444';
          }}
          maskColor="rgba(11, 15, 23, 0.55)"
          className="!bg-[var(--color-surface-raised)] !border-[var(--color-border)] !rounded-lg !overflow-hidden"
        />
        <Panel position="top-left" className="text-xs text-slate-500 ml-2 mt-2">
          双击节点展开推理 · 拖拽移动 · 滚轮缩放
        </Panel>
      </ReactFlow>
    </div>
  );
}
