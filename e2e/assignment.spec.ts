import { expect, test } from '@playwright/test';

declare global {
  interface Window {
    __assignmentMockCalls?: Array<{ name: string; args: unknown[] }>;
  }
}

test('负责人配置页截图与校验', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1050 });
  await page.goto('/sales/settings/assignment?role=venue_owner');
  await expect(page.getByRole('heading', { name: '分配规则', exact: true })).toBeVisible();
  await expect(page.getByRole('heading', { name: '公海参数', exact: true })).toBeVisible();
  await page.screenshot({ path: 'evidence/owner-view.png', fullPage: true });

  await page.getByLabel('提前预警天数').fill('14');
  await expect(page.getByRole('alert').getByText('预警天数必须小于回收天数')).toBeVisible();
  await expect(page.getByRole('button', { name: '保存配置' })).toBeDisabled();
});

test('主管视角输入控件禁用并生成截图', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1050 });
  await page.goto('/sales/settings/assignment?role=supervisor');
  await expect(page.getByText('主管视角仅可查看配置，编辑操作已禁用。')).toBeVisible();
  const controls = page.locator('input, select, textarea, button');
  const count = await controls.count();
  expect(count).toBeGreaterThan(0);
  for (let index = 0; index < count; index += 1) {
    await expect(controls.nth(index)).toBeDisabled();
  }
  await page.screenshot({ path: 'evidence/supervisor-view.png', fullPage: true });
});

test('拖拽顺序写入 reorder mock 且参数顺序正确', async ({ page }) => {
  await page.goto('/sales/settings/assignment?role=venue_owner');
  const source = page.getByTestId('rule-row-rule-channel');
  const target = page.getByTestId('rule-row-rule-high-intent');
  await source.dragTo(target);

  await expect.poll(async () => page.evaluate(() =>
    window.__assignmentMockCalls?.some((call) =>
      call.name === 'POST /api/sales/assignment-rules/reorder' &&
      JSON.stringify(call.args[0]) === JSON.stringify(['rule-high-intent', 'rule-channel', 'rule-general']),
    ),
  )).toBe(true);
  await expect(page.locator('tbody tr').first()).toContainText('高意向客户分配');
});

test('顾问访问配置路由显示 403', async ({ page }) => {
  await page.goto('/sales/settings/assignment?role=consultant');
  await expect(page.getByTestId('forbidden-page')).toBeVisible();
  await expect(page.getByText('403')).toBeVisible();
  await expect(page.getByRole('heading', { name: '分配规则' })).toHaveCount(0);
});
