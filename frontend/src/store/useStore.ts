import { create } from 'zustand';
import type { ScenarioBrief, ScenarioDetail, CausalNode, CausalEdge } from '../types';
import * as api from '../api/client';

// ── Scenario List Store ──────────────────────────────────

interface ScenarioListState {
  scenarios: ScenarioBrief[];
  loading: boolean;
  fetchScenarios: () => Promise<void>;
  createScenario: (title: string, premise: string) => Promise<ScenarioDetail>;
  deleteScenario: (id: string) => Promise<void>;
}

export const useScenarioList = create<ScenarioListState>((set, get) => ({
  scenarios: [],
  loading: false,

  fetchScenarios: async () => {
    set({ loading: true });
    try {
      const scenarios = await api.listScenarios();
      set({ scenarios });
    } finally {
      set({ loading: false });
    }
  },

  createScenario: async (title, premise) => {
    const detail = await api.createScenario({ title, premise });
    await get().fetchScenarios();
    return detail;
  },

  deleteScenario: async (id) => {
    await api.deleteScenario(id);
    await get().fetchScenarios();
  },
}));

// ── Scenario Detail Store ────────────────────────────────

interface ScenarioDetailState {
  scenario: ScenarioDetail | null;
  nodes: CausalNode[];
  edges: CausalEdge[];
  selectedNodeId: string | null;
  reasoningLoading: boolean;
  reasoningNodeId: string | null; // which node is currently being reasoned from

  fetchScenario: (id: string) => Promise<void>;
  selectNode: (id: string | null) => void;
  reasonFromNode: (
    scenarioId: string,
    nodeId: string,
    numChildren?: number,
    branchPerspective?: string | null,
  ) => Promise<void>;
  updateNode: (id: string, data: Partial<CausalNode>) => Promise<void>;
  deleteNode: (id: string) => Promise<void>;
  updateNodePosition: (id: string, x: number, y: number) => void;
  addNodes: (nodes: CausalNode[], edges: CausalEdge[]) => void;
}

export const useScenarioDetail = create<ScenarioDetailState>((set, get) => ({
  scenario: null,
  nodes: [],
  edges: [],
  selectedNodeId: null,
  reasoningLoading: false,
  reasoningNodeId: null,

  fetchScenario: async (id) => {
    const detail = await api.getScenario(id);
    set({
      scenario: detail,
      nodes: detail.nodes,
      edges: detail.edges,
      selectedNodeId: null,
    });
  },

  selectNode: (id) => set({ selectedNodeId: id }),

  reasonFromNode: async (scenarioId, nodeId, numChildren = 4, branchPerspective = null) => {
    set({ reasoningLoading: true, reasoningNodeId: nodeId });
    try {
      const result = await api.reasonFromNode(scenarioId, {
        node_id: nodeId,
        num_children: numChildren,
        branch_perspective: branchPerspective,
      });
      set((state) => ({
        nodes: [...state.nodes, ...result.nodes],
        edges: [...state.edges, ...result.edges],
      }));
    } finally {
      set({ reasoningLoading: false, reasoningNodeId: null });
    }
  },

  updateNode: async (id, data) => {
    const updated = await api.updateNode(id, data);
    set((state) => ({
      nodes: state.nodes.map((n) => (n.id === id ? { ...n, ...updated } : n)),
    }));
  },

  deleteNode: async (id) => {
    await api.deleteNode(id);
    // Re-fetch to get clean state
    const scenarioId = get().scenario?.id;
    if (scenarioId) {
      await get().fetchScenario(scenarioId);
    }
  },

  updateNodePosition: (id, x, y) => {
    set((state) => ({
      nodes: state.nodes.map((n) => (n.id === id ? { ...n, position_x: x, position_y: y } : n)),
    }));
    // Persist to backend (fire-and-forget)
    api.updateNode(id, { position_x: x, position_y: y } as Partial<CausalNode>).catch(() => {});
  },

  addNodes: (nodes, edges) => {
    set((state) => ({
      nodes: [...state.nodes, ...nodes],
      edges: [...state.edges, ...edges],
    }));
  },
}));
