# CodeBaton

> **本專案已於 2026-12-22 封存，不再維護。** 已知問題與替代工具請見[英文 README](../../README.md)。

**為 Codex 或 Claude Code 提供原生角色設定與證據檢查。**

[![CI](https://github.com/kaluli123123/codebaton/actions/workflows/ci.yml/badge.svg)](https://github.com/kaluli123123/codebaton/actions/workflows/ci.yml)
[![License: Apache-2.0](https://img.shields.io/badge/License-Apache--2.0-blue.svg)](../../LICENSE)
[![Node.js](https://img.shields.io/badge/Node.js-%3E%3D22.18-green.svg)](../../package.json)

[English](../../README.md) · [简体中文](README.zh-CN.md) · 繁體中文 · [日本語](README.ja.md) · [한국어](README.ko.md) · [Deutsch](README.de.md) · [Français](README.fr.md) · [Español](README.es.md)

CodeBaton 為 **Codex** 和 **Claude Code** 產生原生角色設定。為探索、實作、測試和審查分別宣告模型。保護本機修改，並區分設定宣告與執行階段證據實際呈現的行為。

這是本機 CLI，而非另一個代理執行環境：沒有模型代理、自訂排程器或雲端儀表板。你仍需自行執行 `codex` 或 `claude`。 **CodeBaton 不會在 Claude Code 與 Codex 之間轉移工作階段或對話歷史，不會自動切換執行器，也不會復原中斷的任務。**

> **早期專案。** 可從原始碼安裝；套件尚未發佈至 npm。Claude Code 支援離線設定與檢查，以及部分觀測紀錄計數，不代表已驗證執行階段模型路由。

證據僅適用於特定版本。CI 徽章不驗證尚未發佈的本機變更或原生 CLI 相容性。請參閱[附日期的證據與相容性矩陣](../evidence-and-compatibility.md)；本機測試數量不是正式環境可靠性或上下文保留能力的基準。

## 為什麼選擇 CodeBaton

- **保留原生工作流程。** 產生角色檔案後，自行執行 `codex` 或 `claude`。CodeBaton 不新增排程器或模型代理。
- **預覽變更並保留本機修改。** 依所有權執行的更新和清理會保護已修改或不屬於 CodeBaton 的設定內容。這些檢查不是工作區鎖或交易。
- **區分意圖與證據。** 分別檢查設定意圖、原生宣告和可用觀測。未知用量維持未知，而非零；Claude 的部分計數不能證明執行階段模型路由。
- **逐一採用平台。** 不需安裝兩個原生 CLI，即可離線產生和檢查設定。說明和常見提示支援八種語言，但並非所有技術診斷都已翻譯。
- **檢查並調整工具。** CodeBaton 使用 Apache-2.0，允許依其條款檢查、修改和再散布。這不授予原生模型的存取權限，也不表示模型可免費使用。

### 何時適合其他方案

如果只有少量固定角色，手寫原生設定可能就已足夠。如果需要自動執行和復原任務、切換供應商、GUI 或專門的詳細用量分析，請考慮為這些需求設計的工具。CodeBaton 專注於角色設定和有限範圍的證據檢查，而不是完整的執行框架或計費系統。

## 已支援的功能

| 功能 | Codex | Claude Code |
|---|---|---|
| 原生角色檔案與委派 Skill | 支援 | 支援 |
| 離線設定與所有權檢查 | 支援 | 支援 |
| 安全更新與指定平台清理 | 支援 | 支援 |
| 從日誌比對觀測到的模型與推理強度 | 支援，但證據有限 | 尚未實作 |
| 本機 token 用量與選用費用估算 | 支援 | 僅部分觀測計數；無費用估算 |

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

## 快速開始：選擇一個平台

你**不需要**同時安裝兩個原生 CLI。安裝原生執行環境之前，CodeBaton 就能產生檔案並執行離線檢查。要執行代理，需另外安裝所選 CLI，並使用有權存取其模型的帳號完成驗證。CodeBaton 不安裝執行環境，也不管理驗證。

在要設定的專案中執行所選路徑的指令。確認寫入前，請先檢查 dry-run 輸出。

### Codex 路徑

原生安裝與驗證請遵循 [Codex CLI 說明](https://developers.openai.com/codex/cli)。不需要 Claude Code。

```bash
cd /path/to/your/project
baton init --profile pro --dry-run
baton init --profile pro --yes
baton doctor
# Start the native executor yourself.
codex
```

### 選用的 Claude Code 路徑

原生安裝與驗證請遵循 [Claude Code 快速入門](https://code.claude.com/docs/en/quickstart)。不需要 Codex。預設的 `native` Auto 初始設定繼承工作階段模型，不會自動要求多個不同模型。

```bash
cd /path/to/your/project
baton init --platform claude --dry-run
baton init --platform claude --yes
baton doctor --platform claude
# Start the native executor yourself.
claude
```

離線 doctor 成功只表示檢查了宣告和本機證據，不代表帳號存取權限或原生角色執行成功。日後是否新增另一個介接器由你選擇，且會保留所選平台的所有權邊界。

### 選用診斷：選擇對應平台

以下是選用的後續指令，並非要求你另外安裝兩個 CLI。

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

`--yes` 不需互動提示即可確認寫入。清理會保留已修改的檔案及不屬於 CodeBaton 的檔案。未加 `--yes` 時，確認預設選擇**否**。

## Claude 部分紀錄計數

Claude `usage` 必須明確指定 `--sessions-dir` 專案日誌目錄，且僅執行讀取。它只讀取頂層一般 JSONL 檔案，不遞迴、不自動搜尋家目錄，也不讀取設定。紀錄的 `cwd` 必須與目前專案的正規路徑完全相符，且 `isSidechain` 必須為 `false`：這些只是中繼資料篩選條件，不是經過驗證的所有權或根工作階段證明。涵蓋範圍始終為部分；解析完整性另外報告。跨檔案重複紀錄採保守去重；缺失、無效或衝突的計數維持未知，而非零。沒有接受的紀錄時，計數為 `null`，不代表零用量。

四個原始計數分別保留：`input_tokens`、`output_tokens`、`cache_creation_input_tokens` 和 `cache_read_input_tokens`。不計算衍生總量、費用或快取運算，不提供推理強度或角色歸屬、配額報告或快照。依模型分組的標籤僅接受受限的可辨識語法；自訂或無法辨識的標籤隱藏為未知，不代表已驗證模型身分。文字和 JSON 僅顯示報告中繼資料，不顯示原始路徑、工作階段/請求/訊息 ID 或內容。有界讀取器拒絕連結和非一般檔案，並限制累計位元組數、行長度、檔案數、身分數和模型數；警告絕不表示完整涵蓋。Claude `--since` 和非空 `CLAUDE_CONFIG_DIR` 在讀取前被拒絕。Codex 用量、`--since`、價格和快照保持不變。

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
- 不修改 Claude 的主模型或設定。原生目錄驗證和觀測計數不能驗證執行階段的角色、模型或推理強度行為。Claude `doctor` 仍拒絕 `--fixed`、`--online` 和 `--sessions-dir`；不會呼叫模型。
- CodeBaton 不管理憑證檔案。主動啟用 `doctor --online` 會呼叫原生 Codex 執行檔，該程序繼承環境並可使用原生驗證。`BATON_CODEX` 用於選擇這個受信任的執行檔。
- 未知計數或價格維持未知，不會當作零。配額視窗涵蓋整個帳號；選用的本機價格產生的是估算，而非帳單。

## 手動交接與共用工作區

如果你決定自行切換工具，請使用[手動交接清單](../manual-handoff.md)和[空白交接紀錄](../../templates/manual-handoff.md)。它們用於整理可審查的任務狀態，不會遷移工作階段。CodeBaton 不填寫、驗證或強制執行該紀錄。接收任務的助手必須重新檢查目前基準、相關檔案、待處理變更和證據，而不能只信任摘要或先前的「已完成」聲明。

每個 worktree 同時只允許一個正在寫入的 CLI。轉移責任前，停止上一位寫入者及其正在執行的任務，並明確協調交接。跨 CLI 並行工作應使用獨立 worktree，再經人工審查後整合。這些是操作規則，不是鎖或自動隔離。設定所有權保護的是 CodeBaton 產生的檔案，而非並行修改的業務程式碼。不承諾無損上下文、無衝突並行寫入、交易回復或自動復原。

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
