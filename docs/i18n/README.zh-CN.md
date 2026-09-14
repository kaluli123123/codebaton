# CodeBaton

**在同一个编码代理中，让模型接棒协作。**

[![CI](https://github.com/kaluli123123/codebaton/actions/workflows/ci.yml/badge.svg)](https://github.com/kaluli123123/codebaton/actions/workflows/ci.yml)
[![License: Apache-2.0](https://img.shields.io/badge/License-Apache--2.0-blue.svg)](../../LICENSE)
[![Node.js](https://img.shields.io/badge/Node.js-%3E%3D22.18-green.svg)](../../package.json)

[English](../../README.md) · 简体中文 · [繁體中文](README.zh-TW.md) · [日本語](README.ja.md) · [한국어](README.ko.md) · [Deutsch](README.de.md) · [Français](README.fr.md) · [Español](README.es.md)

CodeBaton 为 **Codex** 和 **Claude Code** 生成原生角色配置。为探索、实现、测试和审查分别声明模型。保护本地修改，并区分配置声明与运行时证据实际表明的行为。

这是一个本地 CLI，而非另一个代理运行时：没有模型代理、自定义调度器或云端控制台。你仍需自行运行 `codex` 或 `claude`。

> **早期项目。** 可从源码安装；软件包尚未发布到 npm。Claude Code 支持离线配置与检查，不代表已验证运行时模型路由。

## 已支持的功能

| 功能 | Codex | Claude Code |
|---|---|---|
| 原生角色文件与委派 Skill | 支持 | 支持 |
| 离线配置与所有权检查 | 支持 | 支持 |
| 安全更新与指定平台清理 | 支持 | 支持 |
| 从日志对比观测到的模型与推理强度 | 支持，但证据有限 | 未实现 |
| 本地 token 用量与可选费用估算 | 支持 | 未实现 |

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

## 快速开始

在你要配置的项目目录中运行以下命令：

```bash
# Preview first. Codex is the default platform.
baton init --profile pro --dry-run
baton init --profile pro --yes
baton doctor

# Add Claude Code without replacing Codex files.
baton init --platform claude --yes
baton doctor --platform claude

# The native executor still runs the agent.
codex
# or: claude
```

然后查看可用的 Codex 证据，或预览清理操作：

```bash
baton doctor --fixed
baton usage --since 2026-09-14
baton clean --platform claude --dry-run
```

`--yes` 无需交互提示即可确认写入。清理会保留已修改的文件和不属于 CodeBaton 的文件。不加 `--yes` 时，确认默认选择**否**。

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
- 不修改 Claude 的主模型或设置。原生目录验证不能证明实际的角色、模型或推理强度行为。Claude 运行时的 `--fixed`、`--online` 和 `usage` 请求会被明确拒绝。
- CodeBaton 不管理凭据文件。主动启用 `doctor --online` 会调用原生 Codex 可执行文件，该进程继承环境并可使用原生认证。`BATON_CODEX` 用于选择这个受信任的可执行文件。
- 未知计数或价格保持未知，不会当作零。配额窗口覆盖整个账号；可选的本地价格生成的是估算，而不是账单。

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
