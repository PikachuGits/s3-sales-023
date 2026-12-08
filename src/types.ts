export type Role = 'venue_owner' | 'sys_admin' | 'supervisor' | 'consultant';
export type Strategy = 'round_robin' | 'least_held' | 'fixed';

export interface AssignmentRule {
  id: string;
  name: string;
  priority: number;
  sourceChannels: string[];
  industries: string[];
  spaceTypes: string[];
  minSeats: number | null;
  maxSeats: number | null;
  strategy: Strategy;
  memberIds: string[];
  workStart: string;
  workEnd: string;
  enabled: boolean;
}

export interface PoolSettings {
  recycleDays: number;
  warningDays: number;
  dailyClaimLimit: number;
  holdLimit: number;
  previousOwnerCooldownDays: number;
}

export interface ChangeRecord {
  id: string;
  oldValue: string;
  newValue: string;
  actor: string;
  time: string;
}

export interface AssignmentState {
  rules: AssignmentRule[];
  pool: PoolSettings;
  history: ChangeRecord[];
}

export interface AssignmentConfigInput {
  rules: AssignmentRule[];
  pool: PoolSettings;
}
