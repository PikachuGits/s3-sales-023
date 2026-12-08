import { initialMockState } from './mockData';
import type { AssignmentConfigInput, AssignmentRule, AssignmentState } from './types';

type MockCall = { name: string; args: unknown[] };

declare global {
  interface Window {
    __assignmentMockCalls?: MockCall[];
  }
}

let state = clone(initialMockState);

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function record(name: string, ...args: unknown[]) {
  if (typeof window !== 'undefined') {
    window.__assignmentMockCalls ??= [];
    window.__assignmentMockCalls.push({ name, args: clone(args) });
  }
}

export const assignmentApi = {
  async load(): Promise<AssignmentState> {
    record('load');
    return clone(state);
  },

  async reorderRules(ruleIds: string[]): Promise<void> {
    record('POST /api/sales/assignment-rules/reorder', ruleIds);
    const byId = new Map(state.rules.map((rule) => [rule.id, rule]));
    state.rules = ruleIds
      .map((id, index) => {
        const rule = byId.get(id);
        return rule ? { ...rule, priority: index + 1 } : undefined;
      })
      .filter((rule): rule is AssignmentRule => Boolean(rule));
  },

  async setRuleEnabled(ruleId: string, enabled: boolean): Promise<void> {
    record('PATCH /api/sales/assignment-rules/enabled', ruleId, enabled);
    state.rules = state.rules.map((rule) => (rule.id === ruleId ? { ...rule, enabled } : rule));
  },

  async saveConfiguration(input: AssignmentConfigInput): Promise<AssignmentState> {
    record('save configuration', input);
    state = {
      ...state,
      rules: clone(input.rules),
      pool: clone(input.pool),
      history: [
        {
          id: `change-${Date.now()}`,
          oldValue: '当前配置',
          newValue: '已保存的新配置',
          actor: '当前操作人',
          time: new Date().toLocaleString('zh-CN', { hour12: false }),
        },
        ...state.history,
      ].slice(0, 50),
    };
    return clone(state);
  },
};

export function resetAssignmentMock() {
  state = clone(initialMockState);
  if (typeof window !== 'undefined') window.__assignmentMockCalls = [];
}
