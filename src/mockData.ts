import type { AssignmentState } from './types';

export const initialMockState: AssignmentState = {
  rules: [
    {
      id: 'rule-channel',
      name: '线上咨询优先分配',
      priority: 1,
      sourceChannels: ['线上咨询'],
      industries: ['科技服务'],
      spaceTypes: ['独立办公室'],
      minSeats: 1,
      maxSeats: 8,
      strategy: 'round_robin',
      memberIds: ['advisor-lin', 'advisor-chen'],
      workStart: '09:00',
      workEnd: '18:00',
      enabled: true,
    },
    {
      id: 'rule-high-intent',
      name: '高意向客户分配',
      priority: 2,
      sourceChannels: ['活动报名'],
      industries: ['专业服务'],
      spaceTypes: ['会议空间'],
      minSeats: 4,
      maxSeats: 20,
      strategy: 'least_held',
      memberIds: ['advisor-chen', 'advisor-wu'],
      workStart: '09:30',
      workEnd: '17:30',
      enabled: true,
    },
    {
      id: 'rule-general',
      name: '其他线索默认分配',
      priority: 3,
      sourceChannels: [],
      industries: [],
      spaceTypes: [],
      minSeats: null,
      maxSeats: null,
      strategy: 'fixed',
      memberIds: ['advisor-lin'],
      workStart: '09:00',
      workEnd: '18:00',
      enabled: false,
    },
  ],
  pool: {
    recycleDays: 14,
    warningDays: 3,
    dailyClaimLimit: 10,
    holdLimit: 30,
    previousOwnerCooldownDays: 7,
  },
  history: [
    {
      id: 'change-1',
      oldValue: '回收天数：10 天',
      newValue: '回收天数：14 天',
      actor: '会所负责人',
      time: '2026-12-08 15:20',
    },
    {
      id: 'change-2',
      oldValue: '每日领取上限：8',
      newValue: '每日领取上限：10',
      actor: '系统管理员',
      time: '2026-12-07 11:05',
    },
    {
      id: 'change-3',
      oldValue: '规则顺序：高意向客户优先',
      newValue: '规则顺序：线上咨询优先分配',
      actor: '会所负责人',
      time: '2026-12-06 09:40',
    },
  ],
};

export const salesConsultants = [
  { id: 'advisor-lin', name: '林顾问' },
  { id: 'advisor-chen', name: '陈顾问' },
  { id: 'advisor-wu', name: '吴顾问' },
];

export const optionCatalog = {
  channels: ['线上咨询', '活动报名', '合作转介', '官网留言'],
  industries: ['科技服务', '专业服务', '消费品牌', '企业服务'],
  spaceTypes: ['独立办公室', '开放工位', '会议空间', '活动场地'],
};
