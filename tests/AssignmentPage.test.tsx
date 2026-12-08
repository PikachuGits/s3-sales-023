import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { AssignmentPage } from '../src/AssignmentPage';
import { assignmentApi, resetAssignmentMock } from '../src/assignmentApi';

beforeEach(() => {
  resetAssignmentMock();
});

async function openOwnerPage() {
  render(<AssignmentPage role="venue_owner" />);
  await screen.findByRole('heading', { name: '分配规则' });
}

describe('分配规则与公海参数配置', () => {
  it('预警天数大于等于回收天数时禁用保存并显示字段错误（AC1）', async () => {
    await openOwnerPage();
    fireEvent.change(screen.getByLabelText('提前预警天数'), { target: { value: '14' } });

    expect(screen.getByText('预警天数必须小于回收天数')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '保存配置' })).toBeDisabled();
  });

  it('主管视角所有输入控件均禁用（AC2）', async () => {
    render(<AssignmentPage role="supervisor" />);
    await screen.findByRole('heading', { name: '分配规则' });

    const controls = document.querySelectorAll('input, select, textarea, button');
    expect(controls.length).toBeGreaterThan(0);
    expect(Array.from(controls).every((control) => (control as HTMLInputElement).disabled)).toBe(true);
    expect(screen.getByText('主管视角仅可查看配置，编辑操作已禁用。')).toBeInTheDocument();
  });

  it('拖拽规则后按新顺序调用 reorder mock（AC3）', async () => {
    const reorderSpy = vi.spyOn(assignmentApi, 'reorderRules');
    await openOwnerPage();
    const first = screen.getByTestId('rule-row-rule-channel');
    const second = screen.getByTestId('rule-row-rule-high-intent');

    fireEvent.dragStart(first);
    fireEvent.drop(second);

    await waitFor(() => {
      expect(reorderSpy).toHaveBeenCalledWith(['rule-high-intent', 'rule-channel', 'rule-general']);
    });
    const rows = screen.getAllByRole('row').slice(1);
    expect(within(rows[0]).getByText('高意向客户分配')).toBeInTheDocument();
  });

  it('顾问访问时显示 403，不渲染配置页面（AC4）', () => {
    render(<AssignmentPage role="consultant" />);
    expect(screen.getByTestId('forbidden-page')).toBeInTheDocument();
    expect(screen.getByText('403')).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: '分配规则' })).not.toBeInTheDocument();
  });

  it('固定分配策略只允许选一个本会所招商顾问', async () => {
    await openOwnerPage();
    fireEvent.click(screen.getByRole('button', { name: '新建规则' }));
    fireEvent.change(screen.getByLabelText('规则名'), { target: { value: '指定顾问规则' } });
    fireEvent.change(screen.getByLabelText('策略'), { target: { value: 'fixed' } });

    const memberPicker = screen.getByLabelText('固定成员') as HTMLSelectElement;
    expect(memberPicker.multiple).toBe(false);
    expect(within(memberPicker).getAllByRole('option').map((option) => option.textContent)).toContain('林顾问');
    expect(within(memberPicker).getAllByRole('option').map((option) => option.textContent)).not.toContain('其他会所顾问');
  });

  it('保存配置前出现二次确认，确认后提示生效时机', async () => {
    await openOwnerPage();
    fireEvent.click(screen.getByRole('button', { name: '保存配置' }));
    expect(screen.getByRole('dialog', { name: '确认保存配置？' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: '确认保存' }));
    await waitFor(() => expect(screen.getByText('配置已保存')).toBeInTheDocument());
  });
});
