import { useEffect, useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { Tag } from 'tdesign-react';
import { assignmentApi } from './assignmentApi';
import { optionCatalog, salesConsultants } from './mockData';
import type { AssignmentRule, AssignmentState, PoolSettings, Role, Strategy } from './types';

const roleLabels: Record<Role, string> = {
  venue_owner: '会所负责人',
  sys_admin: '系统管理员',
  supervisor: '主管',
  consultant: '招商顾问',
};

const strategyLabels: Record<Strategy, string> = {
  round_robin: '轮询',
  least_held: '最少持有',
  fixed: '固定分配',
};

const blankRule = (): AssignmentRule => ({
  id: `rule-${Date.now()}`,
  name: '',
  priority: 0,
  sourceChannels: [],
  industries: [],
  spaceTypes: [],
  minSeats: null,
  maxSeats: null,
  strategy: 'round_robin',
  memberIds: [],
  workStart: '09:00',
  workEnd: '18:00',
  enabled: true,
});

function resolveRole(): Role {
  if (typeof window === 'undefined') return 'venue_owner';
  const value = new URLSearchParams(window.location.search).get('role');
  if (value === 'sys_admin' || value === 'supervisor' || value === 'consultant') return value;
  return 'venue_owner';
}

function selectedValues(element: HTMLSelectElement): string[] {
  return Array.from(element.selectedOptions, (option) => option.value);
}

export function AssignmentPage({ role: roleProp }: { role?: Role } = {}) {
  const role = roleProp ?? resolveRole();
  const readOnly = role === 'supervisor';
  const [model, setModel] = useState<AssignmentState | null>(null);
  const [loading, setLoading] = useState(true);
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [draft, setDraft] = useState<AssignmentRule | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    let active = true;
    assignmentApi.load().then((result) => {
      if (active) {
        setModel(result);
        setLoading(false);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const rules = useMemo(
    () => [...(model?.rules ?? [])].sort((left, right) => left.priority - right.priority),
    [model?.rules],
  );
  const warningInvalid = Boolean(model && model.pool.warningDays >= model.pool.recycleDays);
  const recycleInvalid = Boolean(
    model && (model.pool.recycleDays < 3 || model.pool.recycleDays > 30),
  );
  const saveDisabled = readOnly || loading || warningInvalid || recycleInvalid;

  if (role === 'consultant') {
    return (
      <main className="forbidden-page" data-testid="forbidden-page">
        <div className="forbidden-card">
          <div className="forbidden-code">403</div>
          <h1>暂无访问权限</h1>
          <p>招商顾问不能访问分配规则与公海参数配置。</p>
          <a href="/">返回工作台</a>
        </div>
      </main>
    );
  }

  if (loading || !model) {
    return <main className="page-loading" aria-live="polite">正在加载分配配置…</main>;
  }

  const updatePool = <K extends keyof PoolSettings>(key: K, value: PoolSettings[K]) => {
    setModel((current) =>
      current ? { ...current, pool: { ...current.pool, [key]: value } } : current,
    );
    setSaved(false);
  };

  const openCreate = () => {
    setEditingId(null);
    setDraft(blankRule());
  };

  const openEdit = (rule: AssignmentRule) => {
    setEditingId(rule.id);
    setDraft({ ...rule, sourceChannels: [...rule.sourceChannels], industries: [...rule.industries], spaceTypes: [...rule.spaceTypes], memberIds: [...rule.memberIds] });
  };

  const updateDraft = <K extends keyof AssignmentRule>(key: K, value: AssignmentRule[K]) => {
    setDraft((current) => (current ? { ...current, [key]: value } : current));
  };

  const saveRuleDraft = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!draft || !draft.name.trim()) return;
    setModel((current) => {
      if (!current) return current;
      const exists = current.rules.some((rule) => rule.id === draft.id);
      const nextRules = exists
        ? current.rules.map((rule) => (rule.id === draft.id ? { ...draft, name: draft.name.trim() } : rule))
        : [...current.rules, { ...draft, name: draft.name.trim(), priority: current.rules.length + 1 }];
      return { ...current, rules: nextRules };
    });
    setDraft(null);
    setSaved(false);
  };

  const dropOnRule = (targetId: string) => {
    if (!draggedId || draggedId === targetId) return;
    const from = rules.findIndex((rule) => rule.id === draggedId);
    const to = rules.findIndex((rule) => rule.id === targetId);
    if (from < 0 || to < 0) return;
    const next = [...rules];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    const prioritized = next.map((rule, index) => ({ ...rule, priority: index + 1 }));
    setModel({ ...model, rules: prioritized });
    setDraggedId(null);
    setSaved(false);
    void assignmentApi.reorderRules(prioritized.map((rule) => rule.id));
  };

  const toggleRule = (ruleId: string, enabled: boolean) => {
    setModel((current) =>
      current
        ? { ...current, rules: current.rules.map((rule) => (rule.id === ruleId ? { ...rule, enabled } : rule)) }
        : current,
    );
    setSaved(false);
    void assignmentApi.setRuleEnabled(ruleId, enabled);
  };

  const confirmSave = async () => {
    const result = await assignmentApi.saveConfiguration({ rules, pool: model.pool });
    setModel(result);
    setConfirmOpen(false);
    setSaved(true);
  };

  const memberOptions = salesConsultants.map((member) => (
    <option key={member.id} value={member.id}>{member.name}</option>
  ));

  return (
    <main className="app-shell">
      <header className="topbar">
        <div className="brand-mark" aria-hidden="true">会</div>
        <div className="brand-copy">
          <div className="brand-name">会员空间工作台</div>
          <div className="breadcrumb">业务员工作台 <span>/</span> 分配设置</div>
        </div>
        <div className="topbar-right">
          <span className="role-label">当前视角</span>
          <Tag theme={readOnly ? 'warning' : 'primary'} variant="light">{roleLabels[role]}</Tag>
          <span className="avatar" aria-label="当前操作人">{role === 'sys_admin' ? '管' : '周'}</span>
        </div>
      </header>

      <div className="layout">
        <aside className="sidebar" aria-label="主导航">
          <div className="workspace-switch"><span className="workspace-dot" />示例会所<span className="chevron">⌄</span></div>
          <div className="nav-caption">业务管理</div>
          <a className="nav-item" href="#">线索工作台</a>
          <a className="nav-item" href="#">客户跟进</a>
          <a className="nav-item active" href="/sales/settings/assignment"><span className="nav-icon">◈</span>分配规则</a>
          <a className="nav-item" href="#">公海客户</a>
          <div className="nav-caption nav-caption-spaced">系统设置</div>
          <a className="nav-item" href="#">权限与角色</a>
        </aside>

        <section className="content-area">
          <div className="page-heading">
            <div>
              <div className="eyebrow">业务员工作台 / 配置中心</div>
              <h1>分配规则与公海参数</h1>
              <p>管理线索分配策略、客户回收周期和顾问持有上限</p>
            </div>
            <div className="heading-actions">
              {saved && <span className="saved-state" role="status">配置已保存</span>}
              <button type="button" className="wb-button wb-button--outline" disabled={readOnly} onClick={openCreate}>新建规则</button>
              <button type="button" className="wb-button wb-button--primary" disabled={saveDisabled} onClick={() => setConfirmOpen(true)}>保存配置</button>
            </div>
          </div>

          {readOnly && (
            <div className="readonly-banner" role="status">
              <span className="banner-icon">i</span>
              主管视角仅可查看配置，编辑操作已禁用。
            </div>
          )}
          {recycleInvalid && <div className="form-error global-error" role="alert">回收天数需在 3–30 天范围内。</div>}

          <section className="panel rules-panel" aria-labelledby="rules-heading">
            <div className="panel-heading">
              <div className="panel-title-wrap">
                <div className="section-index">01</div>
                <div><h2 id="rules-heading">分配规则</h2><p>按优先级匹配新线索，可拖拽调整顺序</p></div>
              </div>
              <div className="rule-count">{rules.length} 条规则</div>
            </div>
            <div className="table-wrap">
              <table className="rules-table">
                <thead>
                  <tr>
                    <th className="priority-col">优先级</th>
                    <th>规则名称</th>
                    <th>匹配条件</th>
                    <th>分配策略</th>
                    <th>招商顾问</th>
                    <th>工作时段</th>
                    <th>状态</th>
                    <th className="action-col">操作</th>
                  </tr>
                </thead>
                <tbody>
                  {rules.map((rule) => (
                    <tr
                      key={rule.id}
                      data-testid={`rule-row-${rule.id}`}
                      draggable={!readOnly}
                      onDragStart={() => setDraggedId(rule.id)}
                      onDragOver={(event) => event.preventDefault()}
                      onDrop={() => dropOnRule(rule.id)}
                      className={draggedId === rule.id ? 'dragging-row' : ''}
                    >
                      <td><span className="drag-priority"><span className="drag-grip" aria-hidden="true">⠿</span><span>{String(rule.priority).padStart(2, '0')}</span></span></td>
                      <td><span className="rule-name">{rule.name}</span></td>
                      <td><span className="condition-text">{formatConditions(rule)}</span></td>
                      <td><span className="strategy-pill">{strategyLabels[rule.strategy]}</span></td>
                      <td><span className="member-stack">{rule.memberIds.map((id) => salesConsultants.find((member) => member.id === id)?.name).filter(Boolean).join('、') || '未指定'}</span></td>
                      <td><span className="hours-text">{rule.workStart}–{rule.workEnd}</span></td>
                      <td>
                        <label className={`switch-control ${rule.enabled ? 'is-on' : ''}`}>
                          <input
                            type="checkbox"
                            role="switch"
                            aria-label={`启用${rule.name}`}
                            checked={rule.enabled}
                            disabled={readOnly}
                            onChange={(event) => toggleRule(rule.id, event.target.checked)}
                          />
                          <span className="switch-track" aria-hidden="true"><span /></span>
                          <span className="switch-copy">{rule.enabled ? '启用' : '停用'}</span>
                        </label>
                      </td>
                      <td><button type="button" className="wb-button wb-button--text" disabled={readOnly} onClick={() => openEdit(rule)}>编辑</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="table-footnote"><span className="footnote-icon">↕</span>拖动左侧序号即可调整规则优先级，保存后调用分配规则重排接口。</div>
          </section>

          <section className="panel pool-panel" aria-labelledby="pool-heading">
            <div className="panel-heading">
              <div className="panel-title-wrap">
                <div className="section-index aqua">02</div>
                <div><h2 id="pool-heading">公海参数</h2><p>设置线索回收、预警与顾问领取和持有上限</p></div>
              </div>
              <Tag theme="primary" variant="light">线索回收策略</Tag>
            </div>
            <div className="settings-grid">
              <NumberField label="回收天数" hint="3–30 天" value={model.pool.recycleDays} min={3} max={30} disabled={readOnly} onChange={(value) => updatePool('recycleDays', value)} suffix="天" />
              <NumberField label="提前预警天数" hint="须小于回收天数" value={model.pool.warningDays} min={0} max={30} disabled={readOnly} onChange={(value) => updatePool('warningDays', value)} suffix="天" error={warningInvalid ? '预警天数必须小于回收天数' : undefined} />
              <NumberField label="每日领取上限" hint="每位顾问每日可领取数量" value={model.pool.dailyClaimLimit} min={1} max={100} disabled={readOnly} onChange={(value) => updatePool('dailyClaimLimit', value)} suffix="条" />
              <NumberField label="持有上限" hint="每位顾问同时持有客户数量" value={model.pool.holdLimit} min={1} max={500} disabled={readOnly} onChange={(value) => updatePool('holdLimit', value)} suffix="条" />
              <NumberField label="原负责人冷却天数" hint="回收后原负责人再次领取的等待期" value={model.pool.previousOwnerCooldownDays} min={0} max={30} disabled={readOnly} onChange={(value) => updatePool('previousOwnerCooldownDays', value)} suffix="天" />
            </div>
            <div className="pool-save-note"><span className="note-icon">◷</span><span>修改将在下一次回收任务运行时生效</span></div>
          </section>

          <section className="panel history-panel" aria-labelledby="history-heading">
            <details>
              <summary>
                <div className="panel-title-wrap">
                  <div className="section-index lavender">03</div>
                  <div><h2 id="history-heading">变更记录</h2><p>查看最近 50 条配置变更</p></div>
                </div>
                <span className="expand-indicator" aria-hidden="true">⌄</span>
              </summary>
              <div className="history-table-wrap">
                <table className="history-table">
                  <thead><tr><th>变更内容</th><th>旧值 → 新值</th><th>操作人</th><th>时间</th></tr></thead>
                  <tbody>
                    {model.history.slice(0, 50).map((record) => (
                      <tr key={record.id}>
                        <td>配置调整</td><td><span className="old-value">{record.oldValue}</span><span className="history-arrow">→</span><span>{record.newValue}</span></td><td>{record.actor}</td><td>{record.time}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </details>
          </section>
          <footer className="page-footer">配置变更将记录操作人及时间，历史记录保留最近 50 条。</footer>
        </section>
      </div>

      {draft && (
        <div className="drawer-mask" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setDraft(null); }}>
          <section className="rule-drawer" role="dialog" aria-modal="true" aria-labelledby="drawer-title">
            <header className="drawer-header"><div><div className="eyebrow">分配规则</div><h2 id="drawer-title">{editingId ? '编辑规则' : '新建规则'}</h2></div><button className="icon-button" aria-label="关闭" onClick={() => setDraft(null)}>×</button></header>
            <form onSubmit={saveRuleDraft} className="drawer-form">
              <label className="form-field"><span>规则名 <b>*</b></span><input aria-label="规则名" value={draft.name} onChange={(event) => updateDraft('name', event.target.value)} placeholder="例如：线上咨询优先分配" /></label>
              <div className="form-divider">匹配条件</div>
              <MultiSelectField label="来源渠道" values={draft.sourceChannels} options={optionCatalog.channels} onChange={(values) => updateDraft('sourceChannels', values)} />
              <MultiSelectField label="行业" values={draft.industries} options={optionCatalog.industries} onChange={(values) => updateDraft('industries', values)} />
              <MultiSelectField label="意向空间类型" values={draft.spaceTypes} options={optionCatalog.spaceTypes} onChange={(values) => updateDraft('spaceTypes', values)} />
              <div className="form-field"><span>意向工位数区间</span><div className="range-fields"><input aria-label="工位数下限" type="number" min="0" value={draft.minSeats ?? ''} onChange={(event) => updateDraft('minSeats', event.target.value === '' ? null : Number(event.target.value))} placeholder="不限" /><span>至</span><input aria-label="工位数上限" type="number" min="0" value={draft.maxSeats ?? ''} onChange={(event) => updateDraft('maxSeats', event.target.value === '' ? null : Number(event.target.value))} placeholder="不限" /><span>个工位</span></div></div>
              <div className="form-divider">分配策略</div>
              <label className="form-field"><span>策略</span><select aria-label="策略" value={draft.strategy} onChange={(event) => { const strategy = event.target.value as Strategy; updateDraft('strategy', strategy); if (strategy === 'fixed' && draft.memberIds.length > 1) updateDraft('memberIds', [draft.memberIds[0]]); }}><option value="round_robin">轮询</option><option value="least_held">最少持有</option><option value="fixed">固定分配</option></select></label>
              {draft.strategy === 'fixed' ? (
                <label className="form-field"><span>固定成员</span><select aria-label="固定成员" value={draft.memberIds[0] ?? ''} onChange={(event) => updateDraft('memberIds', event.target.value ? [event.target.value] : [])}><option value="">请选择招商顾问</option>{memberOptions}</select></label>
              ) : (
                <MultiSelectField label="成员（本会所招商顾问）" values={draft.memberIds} options={salesConsultants.map((member) => member.name)} onChange={(names) => updateDraft('memberIds', names.map((name) => salesConsultants.find((member) => member.name === name)?.id).filter((id): id is string => Boolean(id)))} />
              )}
              <div className="form-field"><span>工作时段</span><div className="range-fields"><input aria-label="工作开始时间" type="time" value={draft.workStart} onChange={(event) => updateDraft('workStart', event.target.value)} /><span>至</span><input aria-label="工作结束时间" type="time" value={draft.workEnd} onChange={(event) => updateDraft('workEnd', event.target.value)} /></div></div>
              <label className="drawer-enabled"><input type="checkbox" checked={draft.enabled} onChange={(event) => updateDraft('enabled', event.target.checked)} />启用此规则</label>
              <div className="drawer-footer"><button type="button" className="wb-button wb-button--outline" onClick={() => setDraft(null)}>取消</button><button type="submit" className="wb-button wb-button--primary" disabled={!draft.name.trim()}>保存规则</button></div>
            </form>
          </section>
        </div>
      )}

      {confirmOpen && (
        <div className="confirm-mask" role="presentation">
          <section className="confirm-dialog" role="dialog" aria-modal="true" aria-labelledby="confirm-title">
            <div className="confirm-symbol">✓</div>
            <h2 id="confirm-title">确认保存配置？</h2>
            <p>请确认分配规则与公海参数无误。修改将在下一次回收任务运行时生效。</p>
            <div className="confirm-actions"><button type="button" className="wb-button wb-button--outline" onClick={() => setConfirmOpen(false)}>再检查一下</button><button type="button" className="wb-button wb-button--primary" onClick={() => void confirmSave()}>确认保存</button></div>
          </section>
        </div>
      )}
    </main>
  );
}

function NumberField({
  label,
  hint,
  value,
  min,
  max,
  disabled,
  onChange,
  suffix,
  error,
}: {
  label: string;
  hint: string;
  value: number;
  min: number;
  max: number;
  disabled: boolean;
  onChange: (value: number) => void;
  suffix: string;
  error?: string;
}) {
  return (
    <label className={`number-field ${error ? 'has-error' : ''}`}>
      <span className="number-field-label">{label}</span>
      <span className="number-input-row"><input aria-label={label} type="number" value={value} min={min} max={max} disabled={disabled} aria-invalid={Boolean(error)} onChange={(event) => onChange(Number(event.target.value))} /><span className="number-suffix">{suffix}</span></span>
      {error ? <span className="form-error" role="alert">{error}</span> : <span className="field-hint">{hint}</span>}
    </label>
  );
}

function MultiSelectField({
  label,
  values,
  options,
  onChange,
}: {
  label: string;
  values: string[];
  options: string[];
  onChange: (values: string[]) => void;
}) {
  return (
    <label className="form-field"><span>{label}</span><select aria-label={label} multiple value={values} onChange={(event) => onChange(selectedValues(event.currentTarget))}>{options.map((option) => <option key={option} value={option}>{option}</option>)}</select><small>可多选</small></label>
  );
}

function formatConditions(rule: AssignmentRule) {
  const parts = [rule.sourceChannels, rule.industries, rule.spaceTypes].flat().filter(Boolean);
  if (rule.minSeats !== null || rule.maxSeats !== null) {
    parts.push(`${rule.minSeats ?? '不限'}–${rule.maxSeats ?? '不限'} 个工位`);
  }
  return parts.length ? parts.join(' / ') : '不限';
}
