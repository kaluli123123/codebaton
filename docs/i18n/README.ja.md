# CodeBaton

> **このプロジェクトは 2026-12-22 にアーカイブされ、今後メンテナンスされません。** 既知の問題と代替ツールは[英語版 README](../../README.md)をご覧ください。

**Codex または Claude Code 向けのネイティブなロール設定と証拠のチェック。**

[![CI](https://github.com/kaluli123123/codebaton/actions/workflows/ci.yml/badge.svg)](https://github.com/kaluli123123/codebaton/actions/workflows/ci.yml)
[![License: Apache-2.0](https://img.shields.io/badge/License-Apache--2.0-blue.svg)](../../LICENSE)
[![Node.js](https://img.shields.io/badge/Node.js-%3E%3D22.18-green.svg)](../../package.json)

[English](../../README.md) · [简体中文](README.zh-CN.md) · [繁體中文](README.zh-TW.md) · 日本語 · [한국어](README.ko.md) · [Deutsch](README.de.md) · [Français](README.fr.md) · [Español](README.es.md)

CodeBaton は **Codex** と **Claude Code** のネイティブなロール設定を生成します。探索、実装、テスト、レビューにそれぞれモデルを宣言できます。ローカルの編集を保護し、設定上の宣言と実行時の証拠が実際に示す動作を区別します。

これはローカル CLI であり、新たなエージェント実行基盤ではありません。モデルプロキシ、独自スケジューラー、クラウドダッシュボードはありません。`codex` または `claude` は引き続き自分で実行します。 **CodeBaton は Claude Code と Codex の間でセッションや会話履歴を移行せず、実行ツールの自動切り替えや中断したタスクの復旧も行いません。**

> **開発初期のプロジェクトです。** ソースからインストールできますが、パッケージは npm に未公開です。Claude Code はオフライン設定・チェックと部分的な記録カウンターに対応しますが、実行時のモデルルーティングは検証していません。

証拠は特定のバージョンに限られます。CI バッジは未公開のローカル変更やネイティブ CLI の互換性を検証しません。[日付付きの証拠と互換性マトリクス](../evidence-and-compatibility.md)を参照してください。ローカルのテスト件数は、本番での信頼性やコンテキスト保持能力のベンチマークではありません。

## CodeBaton を選ぶ理由

- **ネイティブのワークフローを維持。** ロールファイルを生成した後、`codex` または `claude` を自分で実行します。CodeBaton はスケジューラーやモデルプロキシを追加しません。
- **変更をプレビューし、ローカルの編集を保持。** 所有権を考慮した更新とクリーンアップにより、編集済みの設定内容や CodeBaton が所有していない設定内容を保護します。これらのチェックはワークスペースのロックやトランザクションではありません。
- **意図と証拠を分ける。** 設定の意図、ネイティブの宣言、利用可能な観測を個別に確認します。不明な使用量はゼロではなく不明のままです。Claude の部分的なカウンターは実行時のモデルルーティングを証明しません。
- **ひとつずつプラットフォームを導入。** 両方のネイティブ CLI をインストールせずに、オフラインで設定の生成とチェックができます。ヘルプと一般的な通知は8言語に対応しますが、すべての技術診断が翻訳されているわけではありません。
- **ツールを確認し、調整できる。** CodeBaton は Apache-2.0 を採用し、その条件に従って内容の確認、変更、再配布が可能です。これはネイティブモデルへのアクセス権を付与するものでも、その利用を無料にするものでもありません。

### 別の方法が適する場合

少数の固定ロールなら、ネイティブ設定を手書きするだけで十分な場合があります。タスクの自動実行と復旧、プロバイダーの切り替え、GUI、専用の詳細な使用量分析が必要なら、その目的で作られたツールを検討してください。CodeBaton はロール設定と範囲を限定した証拠のチェックに特化しており、完全な実行基盤や使用量・料金の集計システムではありません。

## 対応機能

| 機能 | Codex | Claude Code |
|---|---|---|
| ネイティブなロールファイルと委任 Skill | 対応 | 対応 |
| オフライン設定と所有権チェック | 対応 | 対応 |
| 安全な更新と選択したプラットフォームのクリーンアップ | 対応 | 対応 |
| ログで観測したモデルと推論強度の比較 | 対応（証拠に制限あり） | 未実装 |
| ローカルのトークン使用量と任意の費用見積もり | 対応 | 部分的な観測カウンターのみ。費用見積もりなし |

子ロールは `explorer`、`researcher`、`worker`、`tester`、`reviewer` の5つです。Codex は `pro` プロファイルを使います。Claude は `native` Auto で開始し、明示的に上書きしない限り、子ロールはセッションのモデルを継承します。プラットフォーム間でモデル名や推論強度のレベルを変換することはありません。

## ソースからインストール

**Node.js ≥22.18** と npm が必要です。

```bash
git clone https://github.com/kaluli123123/codebaton.git
cd codebaton
npm ci
npm run build
npm link
```

`npm link` により、ローカルで `baton` が使えるようになります。代わりに `node /path/to/codebaton/dist/cli/main.js` を実行することもできます。

## クイックスタート：ひとつのプラットフォームを選ぶ

両方のネイティブ CLI は**不要**です。CodeBaton はネイティブ実行環境のインストール前でもファイル生成とオフラインチェックを実行できます。エージェントを実行するには、選んだ CLI を別途インストールし、そのモデルを利用できるアカウントで認証してください。CodeBaton は実行環境のインストールや認証の管理を行いません。

設定したいプロジェクトで、選んだ手順を実行してください。書き込みを承認する前に dry-run の出力を確認してください。

### Codex の手順

ネイティブ環境のインストールと認証は [Codex CLI の手順](https://developers.openai.com/codex/cli)に従ってください。Claude Code は不要です。

```bash
cd /path/to/your/project
baton init --profile pro --dry-run
baton init --profile pro --yes
baton doctor
# Start the native executor yourself.
codex
```

### 任意の Claude Code の手順

ネイティブ環境のインストールと認証は [Claude Code クイックスタート](https://code.claude.com/docs/en/quickstart)に従ってください。Codex は不要です。既定の `native` Auto 初期設定はセッションのモデルを継承し、複数の異なるモデルを自動で要求することはありません。

```bash
cd /path/to/your/project
baton init --platform claude --dry-run
baton init --platform claude --yes
baton doctor --platform claude
# Start the native executor yourself.
claude
```

オフラインの doctor 成功は宣言とローカルの証拠のチェックであり、アカウントのアクセス権やネイティブロールの実行成功を示しません。後からもう一方のアダプターを追加するかは任意であり、選択したプラットフォームの所有権境界は保持されます。

### 任意の診断：対応するプラットフォームを選ぶ

以下は任意の追加コマンドであり、両方の CLI をインストールする必要があるという意味ではありません。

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

`--yes` は対話プロンプトなしで書き込みを承認します。クリーンアップでは編集済みのファイルと CodeBaton が所有していないファイルを保持します。`--yes` がない場合、確認の既定値は**いいえ**です。

## Claude の部分的な記録カウンター

Claude `usage` は `--sessions-dir` にプロジェクトログのディレクトリを明示する必要があり、読み取り専用です。最上位の通常の JSONL ファイルだけを読み取り、再帰探索、ホームディレクトリの自動探索、設定の読み取りは行いません。記録の `cwd` は現在のプロジェクトの正規パスと完全一致し、`isSidechain` は `false` である必要があります。これはメタデータによるフィルターであり、認証された所有権やルートセッションの証明ではありません。対象範囲は常に部分的で、解析の完全性は別に報告します。ファイル間の重複は保守的に除去し、欠落・無効・競合するカウンターはゼロではなく不明のままです。受理した記録がなければカウンターは `null` であり、使用量ゼロではありません。

生の4カウンター `input_tokens`、`output_tokens`、`cache_creation_input_tokens`、`cache_read_input_tokens` は別々に保持します。派生合計、費用、キャッシュ計算、推論強度・ロールへの帰属、クォータ報告、スナップショットはありません。モデル別ラベルは認識可能な制限付き構文のみを許可し、独自または認識不能なラベルは不明として隠します。モデルの実際の識別を検証するものではありません。テキストと JSON は報告用メタデータのみを表示し、生のパス、セッション/リクエスト/メッセージ ID、内容は表示しません。有界リーダーはリンクと通常以外のファイルを拒否し、累積バイト数、行の長さ、ファイル数、識別子数、モデル数を制限します。警告は完全な対象範囲を意味しません。Claude の `--since` と空でない `CLAUDE_CONFIG_DIR` は読み取り前に拒否します。Codex の使用量、`--since`、価格、スナップショットは変更しません。

## ひとつの設定ファイルでモデルを個別に指定

`.baton/baton.yaml` は既存の Codex 設定をトップレベルに保持し、Claude 設定を `platforms.claude` の下に置きます。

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

これらの Claude エイリアスは**例**です。アカウントからの利用可否や、不変のモデル識別を保証しません。既定の初期設定では指定しません。設定を編集したら、対象プラットフォームの `init` を再実行してください。直接編集されたロールファイルは上書きせず保持します。

Codex は `.codex/agents/*.toml`、Claude は `.claude/agents/*.md` に書き込みます。所有権のフィンガープリントは別々です。プラットフォームを追加すると共有 YAML の書式が正規化される場合がありますが、既存の設定とコメントは保持します。初期化を繰り返しても、選択したプラットフォームの既存設定は変わりません。

グローバルパス、明示的な Fixed 宣言、クリーンアップ規則は[両プラットフォーム向けガイド](../dual-platform-guide.md)を参照してください。

## 8言語に対応

README の紹介、CLI ヘルプ、一般的なユーザー向け通知は次の言語に対応します。

`en` · `zh-CN` · `zh-TW` · `ja` · `ko` · `de` · `fr` · `es`

```bash
baton --lang ja --help
baton init --platform claude --lang zh-CN --dry-run
CODEBATON_LANG=de baton --help
```

選択順序は `--lang` → `CODEBATON_LANG` → 英語です。明示された無効な言語タグは拒否します。環境変数の値が未対応なら英語に戻ります。確認入力は `y`/`yes` のままで、プロンプトは既定で拒否する `[y/N]` です。

**翻訳の範囲：**コマンド、設定キー、モデル ID、パス、JSON 出力、生成するエージェント指示、詳細な技術診断とネイティブ診断は英語または変更なしのままです。詳細な技術ガイドと証拠レポートは現在英語です。すべての診断が翻訳されているという意味ではありません。

## 安全性と証拠の限界

- CodeBaton はユーザーの編集を保持し、安全でないリンクを拒否し、所有する未変更の内容だけを削除します。ファイルシステムの保護は、悪意ある並行リネームに対するサンドボックスでは**ありません**。
- Fixed チェックは宣言と利用可能な観測を比較します。現在のフィンガープリントは過去の実行に結び付いていません。欠落したロールの動作やサーバー側のルーティングは証明できません。
- Codex 0.153.4 のローカル検証では、ロール単位のサンドボックス設定は子ロールごとの権限分離を強制しませんでした。読み取り専用の指示は OS のセキュリティ境界ではありません。
- Claude のメインモデルや設定は変更しません。ネイティブディレクトリ検証と観測カウンターは実行時のロール・モデル・推論強度を検証しません。Claude の `doctor` は引き続き `--fixed`、`--online`、`--sessions-dir` を拒否し、モデル呼び出しは行いません。
- CodeBaton は認証情報ファイルを管理しません。明示的に有効にする `doctor --online` はネイティブの Codex 実行ファイルを呼び出します。このプロセスは環境を継承し、ネイティブ認証を利用できます。`BATON_CODEX` でその信頼済み実行ファイルを選びます。
- 不明なカウンターや価格は不明のままで、ゼロとは扱いません。クォータ期間はアカウント全体が対象です。任意のローカル価格による計算は見積もりであり、請求書ではありません。

## 手動の引き継ぎと共有ワークスペース

自分でツールを切り替える場合は、[手動引き継ぎチェックリスト](../manual-handoff.md)と[空の引き継ぎ記録](../../templates/manual-handoff.md)を使ってください。これらはレビュー可能なタスク状態を整理するものであり、セッションを移行するものではありません。CodeBaton は記録の記入、検証、強制適用を行いません。受け取るアシスタントは要約や以前の「完了」という主張を信頼するだけでなく、現在のベースライン、関連ファイル、保留中の変更、証拠を再確認する必要があります。

各 worktree では、書き込み中の CLI をひとつだけにしてください。責任を引き継ぐ前に、前の書き込み担当とその実行中タスクを停止し、引き継ぎを明示的に調整してください。異なる CLI で並行作業する場合は別々の worktree を使い、人がレビューして統合してください。これらは運用ルールであり、ロックや自動分離ではありません。設定の所有権が保護するのは CodeBaton が生成したファイルであり、業務コードの同時編集ではありません。コンテキストの無損失保持、競合のない並行書き込み、トランザクションによるロールバック、自動復旧は保証しません。

## 開発と検証

```bash
npm test
npm run build
npm pack --dry-run
```

テストは両プラットフォーム、所有権の安全性、言語の動作、ログ解析を対象にしています。過去の Codex の6ロール集計は参照スクリプトと完全に一致しました。[検証レポート](https://github.com/kaluli123123/codebaton/blob/main/docs/dual-platform-verification.md)、[ロードマップ](../ROADMAP.md)、[貢献ガイド](../../CONTRIBUTING.md)を参照してください。

## ライセンスと参考資料

[Apache-2.0](../../LICENSE)。[サードパーティーに関する通知](../../THIRD_PARTY_NOTICES.md)も参照してください。

- [codex-astra-luna-orchestrator](https://github.com/donvito/codex-astra-luna-orchestrator)：ロールマトリクスと使用量集計の参考。
- [Pilot Shell](https://pilot-shell.com/)：インストールと透明なレポート動作の参考。本プロジェクトでは Pilot のソースコードやプロンプトを配布しません。

CodeBaton は独立したプロジェクトです。これらのプロジェクト、OpenAI、Anthropic による推奨や公認を受けていません。
