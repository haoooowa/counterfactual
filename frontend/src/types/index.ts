export interface ScenarioBrief {
  id: string;
  title: string;
  premise: string;
  created_at: string;
  updated_at: string;
  node_count: number;
}

export interface CausalNode {
  id: string;
  scenario_id: string;
  parent_id: string | null;
  branch_label: string | null;
  title: string;
  description: string;
  plausibility: number;
  depth: number;
  dimensions: string[];
  position_x: number;
  position_y: number;
}

export interface CausalEdge {
  id: string;
  scenario_id: string;
  source_node_id: string;
  target_node_id: string;
  relation: RelationType;
  description: string | null;
}

export type RelationType = 'causes' | 'enables' | 'prevents' | 'amplifies' | 'diminishes';

export interface ScenarioDetail extends ScenarioBrief {
  nodes: CausalNode[];
  edges: CausalEdge[];
}

export interface ReasonRequest {
  node_id: string;
  num_children?: number;
  dimensions?: string[];
  branch_perspective?: string | null;
}

export interface ReasonResponse {
  nodes: CausalNode[];
  edges: CausalEdge[];
}

export const DIMENSION_LABELS: Record<string, string> = {
  '政治': '政治',
  '经济': '经济',
  '社会': '社会',
  '科技': '科技',
  '文化': '文化',
  '军事': '军事',
  '环境': '环境',
  '宗教': '宗教',
};

export const DIMENSION_COLORS: Record<string, string> = {
  '政治': '#ef4444',
  '经济': '#f59e0b',
  '社会': '#ec4899',
  '科技': '#06b6d4',
  '文化': '#a855f7',
  '军事': '#84cc16',
  '环境': '#22c55e',
  '宗教': '#6366f1',
};

export const RELATION_LABELS: Record<RelationType, string> = {
  causes: '导致',
  enables: '促成',
  prevents: '阻止',
  amplifies: '放大',
  diminishes: '削弱',
};

export function plausibilityColor(p: number): string {
  if (p >= 8) return '#22c55e';
  if (p >= 6) return '#eab308';
  if (p >= 4) return '#f97316';
  return '#ef4444';
}
