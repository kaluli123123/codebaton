# CodeBaton

> **本项目已于 2026-12-22 归档，不再维护。** 已知问题和替代工具见[英文 README](../../README.md)。

**为 Codex 或 Claude Code 提供原生角色配置与证据检查。**

[![CI](https://github.com/kaluli123123/codebaton/actions/workflows/ci.yml/badge.svg)](https://github.com/kaluli123123/codebaton/actions/workflows/ci.yml)
[![License: Apache-2.0](https://img.shields.io/badge/License-Apache--2.0-blue.svg)](../../LICENSE)
[![Node.js](https://img.shields.io/badge/Node.js-%3E%3D22.18-green.svg)](../../package.json)

[English](../../README.md) · 简体中文 · [繁體中文](README.zh-TW.md) · [日本語](README.ja.md) · [한국어](README.ko.md) · [Deutsch](README.de.md) · [Français](README.fr.md) · [Español](README.es.md)

CodeBaton 为 **Codex** 和 **Claude Code** 生成原生角色配置。为探索、实现、测试和审查分别声明模型。保护本地修改，并区分配置声明与运行时证据实际表明的行为。

这是一个本地 CLI，而非另一个代理运行时：没有模型代理、自定义调度器或云端控制台。你仍需自行运行 `codex` 或 `claude`。 **CodeBaton 不会在 Claude Code 与 Codex 之间转移会话或对话历史，不会自动切换执行器，也不会恢复中断的任务。**

> **早期项目。** 可从源码安装；软件包尚未发布到 npm。Claude Code 支持离线配置与检查，以及部分观测记录计数，不代表已验证运行时模型路由。

证据仅适用于特定版本。CI 徽章不验证未发布的本地改动或原生 CLI 兼容性。请参阅[带日期的证据与兼容性矩阵](../evidence-and-compatibility.md)；本地测试数量不是生产可靠性或上下文保留能力的基准。

## 为什么选择 CodeBaton

- **保留原生工作流程。** 生成角色文件后，自行运行 `codex` 或 `claude`。CodeBaton 不添加调度器或模型代理。
- **预览改动并保留本地修改。** 根据所有权执行的更新和清理会保护已修改或不属于 CodeBaton 的配置内容。这些检查不是工作区锁或事务。
- **区分意图与证据。** 分别检查配置意图、原生声明和可用观测。未知用量保持未知，而非零；Claude 的部分计数不能证明运行时模型路由。
- **逐个平台采用。** 无需安装两个原生 CLI，即可离线生成和检查配置。帮助和常见提示支持八种语言，但并非所有技术诊断都已翻译。
- **检查并调整工具。** CodeBaton 使用 Apache-2.0，允许按其条款检查、修改和再分发。这不授予原生模型的访问权限，也不意味着模型可免费使用。

### 何时适合其他方案

如果只有少量固定角色，手写原生配置可能就已足够。如果需要自动执行和恢复任务、切换提供商、GUI 或专门的详细用量分析，请考虑为这些需求设计的工具。CodeBaton 专注于角色配置和有限范围的证据检查，而不是完整的执行框架或计费系统。

## 已支持的功能

| 功能 | Codex | Claude Code |
|---|---|---|
| 原生角色文件与委派 Skill | 支持 | 支持 |
| 离线配置与所有权检查 | 支持 | 支持 |
| 安全更新与指定平台清理 | 支持 | 支持 |
| 从日志对比观测到的模型与推理强度 | 支持，但证据有限 | 未实现 |
| 本地 token 用量与可选费用估算 | 支持 | 仅部分观测计数；无费用估算 |

五个子角色为 `explorer`、`researcher`、`worker`、`tester` 和 `reviewer`。Codex 使用 `pro` 配置档。Claude 默认以 `native` Auto 启动：除非显式覆盖，否则子角色继承会话模型。平台之间不会转换模型名称或推理强度。

## 从源码安装

需要 **Node.js ≥22.18** 和 npm。

```bash
git clone https://github.com/kaluli123123/codebaton.git
cd codebaton
npm ci
npm run build
npm link
```

`npm link` 让 `baton` 在本地可用。也可以运行 `node /path/to/codebaton/dist/cli/main.js` 来代替 `baton`。

## 快速开始：选择一个平台

你**不需要**同时安装两个原生 CLI。安装原生运行时之前，CodeBaton 就能生成文件并执行离线检查。要执行代理，需另外安装所选 CLI，并使用有权访问其模型的账号完成认证。CodeBaton 不安装运行时，也不管理认证。

在要配置的项目中运行所选路径的命令。确认写入前，请先检查 dry-run 输出。

### Codex 路径

原生安装与认证请遵循 [Codex CLI 说明](https://developers.openai.com/codex/cli)。不需要 Claude Code。

```bash
cd /path/to/your/project
baton init --profile pro --dry-run
baton init --profile pro --yes
baton doctor
# Start the native executor yourself.
codex
```

### 可选的 Claude Code 路径

原生安装与认证请遵循 [Claude Code 快速入门](https://code.claude.com/docs/en/quickstart)。不需要 Codex。默认的 `native` Auto 初始配置继承会话模型，不会自动请求多个不同模型。

```bash
cd /path/to/your/project
baton init --platform claude --dry-run
baton init --platform claude --yes
baton doctor --platform claude
# Start the native executor yourself.
claude
```

离线 doctor 成功只表示检查了声明和本地证据，不代表账号访问权限或原生角色执行成功。以后是否添加另一个适配器由你选择，且会保留所选平台的所有权边界。

### 可选诊断：选择对应平台

以下是可选的后续命令，不是要求你另外安装两个 CLI。

```bash
# Codex only.
baton doctor --fixed
baton usage --since 2026-09-14
```

```bash
# Claude Code only. Select your project logs explicitly.
baton usage --platform claude --sessions-dir /path/to/project-logs --json
baton clean --platform claude --dry-run
```

`--yes` 无需交互提示即可确认写入。清理会保留已修改的文件和不属于 CodeBaton 的文件。不加 `--yes` 时，确认默认选择**否**。

## Claude 部分记录计数

Claude `usage` 必须显式指定 `--sessions-dir` 项目日志目录，且仅执行读取。它只读取顶层普通 JSONL 文件，不递归、不自动查找主目录，也不读取配置。记录的 `cwd` 必须与当前项目的规范路径完全匹配，且 `isSidechain` 必须为 `false`：这些只是元数据过滤条件，不是经过认证的所有权或根会话证明。覆盖范围始终为部分；解析完整性单独报告。跨文件重复记录采用保守去重；缺失、无效或冲突的计数保持未知，而非零。没有接受的记录时，计数为 `null`，不代表零用量。

四个原始计数分别保留：`input_tokens`、`output_tokens`、`cache_creation_input_tokens` 和 `cache_read_input_tokens`。不计算衍生总量、费用或缓存运算，不提供推理强度或角色归属、配额报告或快照。按模型分组的标签仅接受受限的可识别语法；自定义或无法识别的标签隐藏为未知，不代表已验证模型身份。文本和 JSON 仅显示报告元数据，不显示原始路径、会话/请求/消息 ID 或内容。有限读取器拒绝链接和非普通文件，并限制累计字节数、行长度、文件数、身份数和模型数；警告绝不表示完整覆盖。Claude `--since` 和非空 `CLAUDE_CONFIG_DIR` 在读取前被拒绝。Codex 用量、`--since`、价格和快照保持不变。

## 一个设置文件，模型独立配置

`.baton/baton.yaml` 在顶层保留原有 Codex 设置，并将 Claude 设置放在 `platforms.claude` 下：

```yaml
mode: fixed
profile: pro
platforms:
  claude:
    mode: auto
    profile: native
    roles:
      worker:
        model: sonnet
        effort: high
      reviewer:
        model: opus
        effort: low
```

这些 Claude 别名仅为**示例**，不保证账号有权访问，也不保证模型身份不变。默认初始配置不设置这些别名。编辑设置后，重新运行所选平台的 `init`；直接修改过的角色文件会保留，不会被覆盖。

Codex 写入 `.codex/agents/*.toml`；Claude 写入 `.claude/agents/*.md`。两者的所有权指纹相互独立。添加平台时可能会规范共享 YAML 的格式，但会保留现有设置和注释。重复初始化不会改变已有的所选平台设置。

全局路径、显式 Fixed 声明和清理规则见[双平台指南](../dual-platform-guide.md)。

## 八种语言

README 简介、CLI 帮助和常见用户提示支持：

`en` · `zh-CN` · `zh-TW` · `ja` · `ko` · `de` · `fr` · `es`

```bash
baton --lang ja --help
baton init --platform claude --lang zh-CN --dry-run
CODEBATON_LANG=de baton --help
```

选择顺序：`--lang` → `CODEBATON_LANG` → 英语。显式指定的无效语言标签会被拒绝；不受支持的环境变量值会回退到英语。确认输入仍为 `y`/`yes`，提示为默认拒绝的 `[y/N]`。

**本地化边界：**命令、配置键、模型 ID、路径、JSON 输出、生成的代理指令，以及详细技术诊断和原生诊断保持英语或原样不变。详细工程指南和证据报告目前为英语。这不意味着所有诊断信息都已翻译。

## 安全与证据限制

- CodeBaton 保留用户修改，拒绝不安全链接，仅移除未被修改且归其所有的内容。文件系统防护**不是**抵御恶意并发重命名的沙箱。
- Fixed 检查对比声明与可用观测；当前指纹未与历史运行绑定。无法证明缺失角色的行为或服务端路由。
- Codex 0.153.4 的本地探测发现，角色级沙箱设置未强制实施独立的子角色权限。只读指令不是操作系统安全边界。
- 不修改 Claude 的主模型或设置。原生目录验证和观测计数不能验证运行时的角色、模型或推理强度行为。Claude `doctor` 仍拒绝 `--fixed`、`--online` 和 `--sessions-dir`；不会调用模型。
- CodeBaton 不管理凭据文件。主动启用 `doctor --online` 会调用原生 Codex 可执行文件，该进程继承环境并可使用原生认证。`BATON_CODEX` 用于选择这个受信任的可执行文件。
- 未知计数或价格保持未知，不会当作零。配额窗口覆盖整个账号；可选的本地价格生成的是估算，而不是账单。

## 手动交接与共享工作区

如果你决定自行切换工具，请使用[手动交接清单](../manual-handoff.md)和[空白交接记录](../../templates/manual-handoff.md)。它们用于整理可审查的任务状态，不会迁移会话。CodeBaton 不填写、验证或强制执行该记录。接收任务的助手必须重新检查当前基线、相关文件、待处理改动和证据，而不能仅信任摘要或先前的“已完成”声明。

每个 worktree 同时只允许一个正在写入的 CLI。转移责任前，停止上一位写入者及其正在执行的任务，并明确协调交接。跨 CLI 并行工作应使用独立 worktree，再经人工审查后整合。这些是操作规则，不是锁或自动隔离。配置所有权保护的是 CodeBaton 生成的文件，而非并发修改的业务代码。不承诺无损上下文、无冲突并行写入、事务回滚或自动恢复。

## 开发与验证

```bash
npm test
npm run build
npm pack --dry-run
```

测试覆盖两个平台、所有权安全、语言行为和日志解析。历史 Codex 六角色汇总与参考脚本完全一致。参见[验证报告](https://github.com/kaluli123123/codebaton/blob/main/docs/dual-platform-verification.md)、[路线图](../ROADMAP.md)和[贡献指南](../../CONTRIBUTING.md)。

## 许可证与参考

[Apache-2.0](../../LICENSE)。参见[第三方声明](../../THIRD_PARTY_NOTICES.md)。

- [codex-astra-luna-orchestrator](https://github.com/donvito/codex-astra-luna-orchestrator)：角色矩阵与用量统计参考。
- [Pilot Shell](https://pilot-shell.com/)：安装与透明报告行为参考；本项目不分发 Pilot 源码或提示词。

CodeBaton 是独立项目，未获上述项目、OpenAI 或 Anthropic 背书。
