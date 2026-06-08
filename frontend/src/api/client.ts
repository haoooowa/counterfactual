import type {
  ScenarioBrief,
  ScenarioDetail,
  ReasonRequest,
  ReasonResponse,
  CausalNode,
} from '../types';

const BASE = '/api';

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${url}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  if (!res.ok) {
    const body = await res.text();
    throw new Error(body || `${res.status} ${res.statusText}`);
  }
  if (res.status === 204) return undefined as T;
  return res.json();
}

// Scenarios
export const createScenario = (data: { title: string; premise: string }) =>
  request<ScenarioDetail>('/scenarios', {
    method: 'POST',
    body: JSON.stringify(data),
  });

export const listScenarios = () => request<ScenarioBrief[]>('/scenarios');

export const getScenario = (id: string) =>
  request<ScenarioDetail>(`/scenarios/${id}`);

export const deleteScenario = (id: string) =>
  request<void>(`/scenarios/${id}`, { method: 'DELETE' });

// Nodes
export const updateNode = (id: string, data: Partial<CausalNode>) =>
  request<CausalNode>(`/nodes/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  });

export const deleteNode = (id: string) =>
  request<void>(`/nodes/${id}`, { method: 'DELETE' });

// Reasoning
export const reasonFromNode = (scenarioId: string, data: ReasonRequest) =>
  request<ReasonResponse>(`/scenarios/${scenarioId}/reason`, {
    method: 'POST',
    body: JSON.stringify(data),
  });

// Export
export const exportScenario = (scenarioId: string) =>
  request<any>(`/scenarios/${scenarioId}/export`);
