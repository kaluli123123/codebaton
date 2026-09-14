# CodeBaton

**在同一個程式開發代理中，讓模型接棒協作。**

[![CI](https://github.com/kaluli123123/codebaton/actions/workflows/ci.yml/badge.svg)](https://github.com/kaluli123123/codebaton/actions/workflows/ci.yml)
[![License: Apache-2.0](https://img.shields.io/badge/License-Apache--2.0-blue.svg)](../../LICENSE)
[![Node.js](https://img.shields.io/badge/Node.js-%3E%3D22.18-green.svg)](../../package.json)

[English](../../README.md) · [简体中文](README.zh-CN.md) · 繁體中文 · [日本語](README.ja.md) · [한국어](README.ko.md) · [Deutsch](README.de.md) · [Français](README.fr.md) · [Español](README.es.md)

CodeBaton 為 **Codex** 和 **Claude Code** 產生原生角色設定。為探索、實作、測試和審查分別宣告模型。保護本機修改，並區分設定宣告與執行階段證據實際呈現的行為。

這是本機 CLI，而非另一個代理執行環境：沒有模型代理、自訂排程器或雲端儀表板。你仍需自行執行 `codex` 或 `claude`。

> **早期專案。** 可從原始碼安裝；套件尚未發佈至 npm。Claude Code 支援離線設定與檢查，不代表已驗證執行階段的模型路由。

## 已支援的功能

| 功能 | Codex | Claude Code |
|---|---|---|
| 原生角色檔案與委派 Skill | 支援 | 支援 |
| 離線設定與所有權檢查 | 支援 | 支援 |
| 安全更新與指定平台清理 | 支援 | 支援 |
| 從日誌比對觀測到的模型與推理強度 | 支援，但證據有限 | 尚未實作 |
| 本機 token 用量與選用費用估算 | 支援 | 尚未實作 |

五個子角色為 `explorer`、`researcher`、`worker`、`tester` 和 `reviewer`。Codex 使用 `pro` 設定檔。Claude 預設以 `native` Auto 啟動：除非明確覆寫，否則子角色繼承工作階段模型。平台之間不會轉換模型名稱或推理強度。

## 從原始碼安裝

需要 **Node.js ≥22.18** 和 npm。

```bash
git clone https://github.com/kaluli123123/codebaton.git
cd codebaton
npm ci
npm run build
npm link
```

`npm link` 讓 `baton` 可在本機使用。也可以執行 `node /path/to/codebaton/dist/cli/main.js` 來取代 `baton`。

## 快速開始

在你要設定的專案目錄中執行以下指令：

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

接著查看可用的 Codex 證據，或預覽清理操作：

```bash
baton doctor --fixed
baton usage --since 2026-09-14
baton clean --platform claude --dry-run
```

`--yes` 不需互動提示即可確認寫入。清理會保留已修改的檔案及不屬於 CodeBaton 的檔案。未加 `--yes` 時，確認預設選擇**否**。

## 一個設定檔，模型獨立設定

`.baton/baton.yaml` 在頂層保留既有 Codex 設定，並將 Claude 設定放在 `platforms.claude` 下：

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

這些 Claude 別名僅為**範例**，不保證帳號有權存取，也不保證模型身分不變。預設初始設定不指定這些別名。編輯設定後，重新執行所選平台的 `init`；直接修改過的角色檔案會保留，不會被覆寫。

Codex 寫入 `.codex/agents/*.toml`；Claude 寫入 `.claude/agents/*.md`。兩者的所有權指紋相互獨立。新增平台時可能會正規化共用 YAML 格式，但會保留現有設定和註解。重複初始化不會改變所選平台的既有設定。

全域路徑、明確的 Fixed 宣告和清理規則請見[雙平台指南](../dual-platform-guide.md)。

## 八種語言

README 簡介、CLI 說明及常見使用者提示支援：

`en` · `zh-CN` · `zh-TW` · `ja` · `ko` · `de` · `fr` · `es`

```bash
baton --lang ja --help
baton init --platform claude --lang zh-CN --dry-run
CODEBATON_LANG=de baton --help
```

選擇順序：`--lang` → `CODEBATON_LANG` → 英語。明確指定的無效語言標籤會被拒絕；不支援的環境變數值會退回英語。確認輸入仍為 `y`/`yes`，提示為預設拒絕的 `[y/N]`。

**在地化範圍：**指令、設定鍵、模型 ID、路徑、JSON 輸出、產生的代理指令，以及詳細技術診斷與原生診斷維持英語或原樣不變。詳細工程指南和證據報告目前為英語。這不表示所有診斷訊息都已翻譯。

## 安全與證據限制

- CodeBaton 保留使用者修改，拒絕不安全的連結，僅移除未經修改且歸其所有的內容。檔案系統防護**不是**抵禦惡意並行重新命名的沙箱。
- Fixed 檢查比對宣告與可用觀測；目前指紋未與歷史執行綁定。無法證明缺失角色的行為或伺服器端路由。
- Codex 0.153.4 的本機探測發現，角色層級的沙箱設定未強制實施獨立的子角色權限。唯讀指令不是作業系統安全邊界。
- 不修改 Claude 的主模型或設定。原生目錄驗證不能證明實際的角色、模型或推理強度行為。Claude 執行階段的 `--fixed`、`--online` 和 `usage` 請求會被明確拒絕。
- CodeBaton 不管理憑證檔案。主動啟用 `doctor --online` 會呼叫原生 Codex 執行檔，該程序繼承環境並可使用原生驗證。`BATON_CODEX` 用於選擇這個受信任的執行檔。
- 未知計數或價格維持未知，不會當作零。配額視窗涵蓋整個帳號；選用的本機價格產生的是估算，而非帳單。

## 開發與驗證

```bash
npm test
npm run build
npm pack --dry-run
```

測試涵蓋兩個平台、所有權安全、語言行為和日誌解析。歷史 Codex 六角色彙總與參考指令碼完全一致。請見[驗證報告](https://github.com/kaluli123123/codebaton/blob/main/docs/dual-platform-verification.md)、[路線圖](../ROADMAP.md)和[貢獻指南](../../CONTRIBUTING.md)。

## 授權與參考

[Apache-2.0](../../LICENSE)。請見[第三方聲明](../../THIRD_PARTY_NOTICES.md)。

- [codex-astra-luna-orchestrator](https://github.com/donvito/codex-astra-luna-orchestrator)：角色矩陣與用量統計參考。
- [Pilot Shell](https://pilot-shell.com/)：安裝與透明報告行為參考；本專案不散布 Pilot 原始碼或提示詞。

CodeBaton 是獨立專案，未獲上述專案、OpenAI 或 Anthropic 背書。
