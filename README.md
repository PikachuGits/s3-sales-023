# S3-SALES-023 — 分配规则与公海参数配置

订单 **#2386** 的独立交付仓库。页面基于 React、TypeScript、Vite 与 TDesign React，路径为 `/sales/settings/assignment`。

## 范围

- 会所负责人和系统管理员可维护分配规则；主管只读；招商顾问访问时显示 403。
- 规则表支持按优先级拖拽排序、启停、新建及编辑；规则抽屉包含来源渠道、行业、意向空间类型、工位数区间、分配策略、顾问成员与工作时段。
- 固定分配时成员选择器为单选，成员目录只包含本会所的虚构招商顾问。
- 公海参数包含回收天数（3–30）、提前预警天数、每日领取上限、持有上限和原负责人冷却天数；预警天数必须小于回收天数，否则显示字段错误并禁用保存。
- 保存配置前显示二次确认，并提示“修改将在下一次回收任务运行时生效”。变更记录按最近 50 条展示旧值、新值、操作人与时间。
- 当前没有可用后端接口，`src/assignmentApi.ts` 提供本地 mock；重排记录目标接口和调用参数，不会访问外网。

所有演示数据均为虚构样例，不包含客户或真实企业数据。角色查询参数仅用于本地演示：`?role=venue_owner`、`?role=sys_admin`、`?role=supervisor`、`?role=consultant`。

## 运行

```bash
npm install
npm run dev
```

打开 `/sales/settings/assignment`。首次安装后运行 `npx playwright install chromium` 准备黑盒浏览器。

## 验证

```bash
npm test
npm run build
npm run e2e
```

- Vitest + Testing Library：覆盖四条平台验收标准，并检查固定分配成员单选、保存二次确认。
- Playwright 黑盒复测：通过浏览器验证页面行为、角色权限和 mock 调用；负责人和主管视角截图输出到 `evidence/owner-view.png` 与 `evidence/supervisor-view.png`。

重排黑盒证据可在页面运行时查看 `window.__assignmentMockCalls` 中 `POST /api/sales/assignment-rules/reorder` 的记录。
