# AceShell AI 协作规范

本文件是 AceShell 仓库内所有 AI 编程助手（OpenCode、Codex、Claude Code、Cursor 等）的统一协作规范，纳入版本控制。开始任何任务前先阅读本文件与相关代码；若本文件与历史对话、个人配置或旧 skill 冲突，以仓库当前代码和本文件为准。

## 1. 项目概览

- **定位**：跨平台终端管理器，集成 SSH / Telnet / 串口 / SFTP / HTTP / RDP / VNC / 本地终端，并提供可扩展的 gRPC 插件系统。
- **后端**：Go 1.25+、Wails v3（alpha/beta 阶段，以 `go.mod` 和 CI 固定版本为准）。
- **前端**：Vue 3 + TypeScript + Vite + Fluent UI Web Components（`@fluentui/web-components`、`@fluentui/tokens`）+ vue-i18n。
- **终端/编辑器**：xterm.js（终端）与 CodeMirror（脚本/多行粘贴编辑）。
- **数据**：modernc.org/sqlite（纯 Go）+ GORM；会话文件、配置使用 TOML/JSON。
- **插件**：独立进程，gRPC + AutoMTLS 与宿主通信；插件前端 ESM 同源加载，复用宿主 Vue 实例。

## 2. 目录与职责

| 路径 | 职责 |
|---|---|
| `main.go` / `main_*.go` | 应用入口、Wails 服务注册与生命周期 |
| `internal/services/*.go` | 后端业务服务（每个服务一个文件，方法暴露给前端） |
| `frontend/src/components/*.vue` | 页面与业务组件 |
| `frontend/src/components/fluent/` | Fluent UI 封装组件（统一优先使用） |
| `frontend/src/stores/tokens.ts` | 设计令牌唯一来源（CSS 变量 + Fluent 主题） |
| `frontend/src/stores/theme.ts` | 主题状态、`setTheme` 注入 |
| `frontend/src/composables/` | 组合式逻辑（终端、会话认证、插件桥、诊断、Toast 等） |
| `frontend/src/i18n/locales/` | 中英文文案（`zh-CN.ts` / `en-US.ts` 成对维护） |
| `frontend/src/fluent.css` | Fluent 集成全局样式（控件宽度、弹窗、下拉、文本对比度等） |
| `pluginsdk/`、`proto/` | 插件 SDK、协议定义与生成代码 |
| `build/`、`Taskfile.yml` | Wails 构建、打包、CI 配置 |

注意：`frontend/bindings/`、`frontend/dist/`、`frontend/node_modules/`、`bin/`、`.opencode/`、`opencode.json` 等为本地生成或本地配置，不提交到仓库。

## 3. 通用协作原则

1. **先读后改**：修改前确认相关文件、调用链、类型定义与现有约定；不确定时先搜索和验证，不凭记忆臆断。
2. **最小充分修改**：只做完成目标所需的最小改动，不顺手重构无关代码，不改已有脚手架结构，不引入无必要的新依赖。
3. **保护用户工作**：不回退、不覆盖与当前任务无关的未提交改动；删除文件或大范围重写前先确认必要性。
4. **不吞错、不 panic**：Go 端错误带上下文返回；前端捕获异常并给出可理解的提示；禁止在生产代码中 `panic`。
5. **安全优先**：不在日志或界面泄露密码、Token、私钥；涉及文件路径、导入导出、命令执行时做必要校验。
6. **及时验证**：编码后必须运行与改动相匹配的类型检查、构建或测试，并如实报告结果与未解决风险。

## 4. 后端开发规范（Go / Wails）

- 服务按职责拆分文件：`sshservice.go`、`sftpservice.go`、`configservice.go` 等；测试文件同名 `*_test.go`。
- 函数保持单一职责，建议不超过 50 行；复杂流程拆成校验、连接、执行、保存、通知等小函数。
- 错误处理示例：
  - ❌ `result, _ := doSomething()`、`panic(err)`
  - ✅ `return fmt.Errorf("failed to connect to %s: %w", host, err)`
- 事件发送必须做空保护：
  ```go
  func (s *Service) emit(event string, data any) {
      if s.app != nil {
          s.app.Event.Emit(event, data)
      }
  }
  ```
- 修改公开方法签名、模型字段或导出结构体后，必须重新生成前端绑定：
  ```bash
  wails3 generate bindings -ts
  ```
- 修改 `proto/aceshell.proto` 后按需运行 `buf generate proto`；保持插件 SDK 与宿主协议兼容。
- 涉及配置持久化时，结构体字段必须同时正确维护 `toml:"..."` 与 `json:"..."`，并核对前端实际访问的字段名。

## 5. 前端开发规范（Vue 3 / Fluent UI）

### 5.1 UI 组件策略

- **除终端/画布等专有区域外，所有通用控件优先使用 Fluent UI Web Components**，统一通过 `frontend/src/components/fluent/` 封装使用：
  `FButton`、`FInput`、`FInputNumber`、`FSelect`、`FAutoComplete`、`FCheckbox`、`FSwitch`、`FRadioGroup`、`FSlider`、`FModal`、`FMenu`、`FContextMenu`、`FTooltip`、`FPopconfirm`、`FBadge`、`FProgress`、`FScrollbar`、`FEmpty`、`FDescriptions`、`FColorPicker`、`FIcon`、`FToastHost`。
- 保留专有实现、不强行套 Fluent 的区域：**xterm.js 终端区域及其配色/字体/交互、CodeMirror 编辑器、RDP/VNC 画布、分屏与树形拖拽布局**。这些区域内部可保留原生实现，但周围通用按钮/表单仍优先 Fluent。
- Fluent 无法直接提供的控件（颜色选择器、Popconfirm、描述列表、空状态、滚动容器等）允许用 Fluent 令牌/组件组合兜底，样式必须走设计令牌。
- 禁止重新引入 `naive-ui`。历史文档或旧 skill 中若出现 Naive UI 规范，视为过时。

### 5.2 Vue 与 Fluent Web Components 注意事项

- `vite.config.ts` 已通过 `compilerOptions.isCustomElement` 将 `fluent-*` 作为原生自定义元素处理；组件注册在 `main.ts` 导入 `@fluentui/web-components/web-components.js`。
- Fluent 下拉选项标签是 **`fluent-option`**（不是 `fluent-dropdown-option`）。
- Vue 对自定义元素默认按 attribute 绑定，Fluent 的响应式属性/状态必须使用 `.prop`：
  - `:value.prop`、`:checked.prop`、`:selected.prop`、`:indeterminate.prop`、`:disabled.prop` 等。
- 布尔 attribute（如 `disabled`、`checked`）不要传 `false`，否则会生成 `disabled="false"` 仍被浏览器视为存在；统一写成 `cond ? true : undefined` 或使用 `.prop`。
- Fluent 弹窗 `toggle` 事件的状态在 `event.detail.newState`（不是 `event.newState`）。
- 全局样式重置只作用于原生元素，不要把 `* { margin: 0; padding: 0 }` 套到 Fluent 自定义元素宿主，否则会覆盖其 `:host` 间距；`public/style.css` 的脚手架样式不得压过 Fluent 控件（见 `fluent.css` 的针对性修正）。
- 全局消息提示统一使用 `frontend/src/composables/useMessage.ts`（Fluent MessageBar Toast），不要从 `naive-ui` 导入。
- 组件优先 `<script setup lang="ts">`，顺序为 `<script>` → `<template>` → `<style>`；复杂逻辑抽到 `composables/` 或 `stores/`。

### 5.3 主题与设计令牌

- 颜色/圆角/字体等令牌只允许在 `frontend/src/stores/tokens.ts` 定义；组件样式引用 CSS 变量（`--text-color`、`--icon-color`、`--text-color-2/3`、`--text-secondary`、`--tab-*` 等）或 Fluent token（`--colorNeutralForeground*` 等），禁止散落硬编码颜色。
- `buildFluentTheme()` 负责深浅色与强调色映射，`applyFluentTheme()` 通过 `setTheme` 注入 Fluent 控件；`buildCssVars()` 负责应用壳层变量，两者需保持语义和对比度一致。
- 主题切换、强调色变化必须同时更新深/浅色与 Fluent token；保证正文、次要文字、占位符、禁用态、标签页未选中/悬停/激活态在深浅色下都清晰可读。
- 标签页遵循 Windows Terminal 风格：圆角顶部标签、未选中为明显亮灰色、激活标签与终端背景衔接、间距紧凑。

### 5.4 国际化

- 所有用户可见文案优先走 `vue-i18n`；新增 key 必须同时补充 `zh-CN.ts` 与 `en-US.ts`，并保证 TypeScript `satisfies` 校验通过。

## 6. 前后端交互完整性检查（每次涉及接口/配置/绑定时必做）

1. **Go 结构体**：所有传给前端的字段检查 `json` tag，持久化字段检查 `toml` tag；父子嵌套每一层都要有 tag。
2. **字段名一致**：前端 `cfg.view?.theme` 等访问路径必须与 Go 的 json key 大小写完全一致。
3. **方法存在**：前端 import 的绑定方法在 Go 端为导出方法，且已重新 `wails3 generate bindings -ts`。
4. **编译验证**：`go build ./...`、`cd frontend && npm run build` 均通过。
5. **数据流追踪**：选一个配置值从 TOML → `load()` → `GetConfig()` → 前端解析 → UI 生效完整走通。

## 7. 测试与验证规范

- 后端：
  ```bash
  go build ./...
  go test ./...
  ```
  注意：`TestSSHConnect`、`TestSSHShell`、`TestSSHService_Real`、`TestConnectToSession` 依赖真实 SSH 主机/凭据，凭据不可用时会因 `unable to authenticate` 失败；这类环境依赖失败需说明原因，不要误报为业务回归。
- 前端：
  ```bash
  cd frontend
  npm run build        # vue-tsc + vite build
  ```
- 桌面构建/启动：
  ```bash
  wails3 build         # 生成 bin/AceShell.exe（Windows）
  wails3 dev           # 开发模式（前端 dev server 就绪可能慢于 Wails 探测，必要时先启动前端或改用生产构建）
  ```
- 测试要求：
  - 新逻辑覆盖正常路径与错误路径；后端单元测试不依赖外部服务（使用 mock / skip / 本地隔离数据目录）。
  - UI 改动至少完成 `vue-tsc`、构建，并在浏览器或无头 Chrome 中验证关键交互（弹窗、下拉、表单、主题、标签页）；终端/桌面区域避免破坏原有交互。
  - 修复 bug 时先验证问题、再改代码、最后回归验证。

## 8. Git 与提交规范

- 以仓库主线 `main` 为基线开发，不提交生成的 `bindings/`、`dist/`、`bin/`、依赖目录或本地 AI 配置。
- 提交保持聚焦、可回滚，使用约定式前缀（中文描述亦可）：
  `feat:`、`fix:`、`refactor:`、`docs:`、`ci:`、`chore:`。
- 提交前检查 `git status`、`git diff --check`，确认没有误带入无关改动、调试代码、临时文件或敏感信息。
- `.gitignore` 的调整需明确说明理由；`AGENTS.md` 作为团队协作规范需纳入版本控制。

## 9. AI 助手协作约定

1. 所有 AI 助手在开始工作前先读取本文件，并遵守项目内针对具体任务的规范。
2. 多个 AI 工具之间以本文件为唯一公共协作规范；个人工具配置、临时规则文件不覆盖本文件的项目级约定。
3. 协作时保持可追溯：说明修改了哪些文件、验证命令与结果、遗留风险与下一步；不夸大验证范围。
4. 发现规范与代码不一致时，优先保持行为安全与兼容，并在交付中明确指出差异，必要时同步更新本文件。
5. 不擅自提交、推送或重写历史；除非用户明确要求，否则保留当前分支与未提交改动的可恢复性。
