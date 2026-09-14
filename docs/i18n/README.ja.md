# CodeBaton

**ひとつのコーディングエージェントの中で、モデル間にバトンを渡す。**

[![CI](https://github.com/kaluli123123/codebaton/actions/workflows/ci.yml/badge.svg)](https://github.com/kaluli123123/codebaton/actions/workflows/ci.yml)
[![License: Apache-2.0](https://img.shields.io/badge/License-Apache--2.0-blue.svg)](../../LICENSE)
[![Node.js](https://img.shields.io/badge/Node.js-%3E%3D22.18-green.svg)](../../package.json)

[English](../../README.md) · [简体中文](README.zh-CN.md) · [繁體中文](README.zh-TW.md) · 日本語 · [한국어](README.ko.md) · [Deutsch](README.de.md) · [Français](README.fr.md) · [Español](README.es.md)

CodeBaton は **Codex** と **Claude Code** のネイティブなロール設定を生成します。探索、実装、テスト、レビューにそれぞれモデルを宣言できます。ローカルの編集を保護し、設定上の宣言と実行時の証拠が実際に示す動作を区別します。

これはローカル CLI であり、新たなエージェント実行基盤ではありません。モデルプロキシ、独自スケジューラー、クラウドダッシュボードはありません。`codex` または `claude` は引き続き自分で実行します。

> **開発初期のプロジェクトです。** ソースからインストールできますが、パッケージは npm に未公開です。Claude Code の対応範囲はオフライン設定とチェックです。実行時のモデルルーティングは検証していません。

## 対応機能

| 機能 | Codex | Claude Code |
|---|---|---|
| ネイティブなロールファイルと委任 Skill | 対応 | 対応 |
| オフライン設定と所有権チェック | 対応 | 対応 |
| 安全な更新と選択したプラットフォームのクリーンアップ | 対応 | 対応 |
| ログで観測したモデルと推論強度の比較 | 対応（証拠に制限あり） | 未実装 |
| ローカルのトークン使用量と任意の費用見積もり | 対応 | 未実装 |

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

## クイックスタート

設定したいプロジェクトのディレクトリで次のコマンドを実行します。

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

続いて、利用可能な Codex の証拠を確認するか、クリーンアップをプレビューします。

```bash
baton doctor --fixed
baton usage --since 2026-09-14
baton clean --platform claude --dry-run
```

`--yes` は対話プロンプトなしで書き込みを承認します。クリーンアップでは編集済みのファイルと CodeBaton が所有していないファイルを保持します。`--yes` がない場合、確認の既定値は**いいえ**です。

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
- Claude のメインモデルや設定は変更しません。ネイティブディレクトリの検証は、実際のロール、モデル、推論強度の動作を証明しません。Claude の実行時の `--fixed`、`--online`、`usage` 要求は明示的に拒否します。
- CodeBaton は認証情報ファイルを管理しません。明示的に有効にする `doctor --online` はネイティブの Codex 実行ファイルを呼び出します。このプロセスは環境を継承し、ネイティブ認証を利用できます。`BATON_CODEX` でその信頼済み実行ファイルを選びます。
- 不明なカウンターや価格は不明のままで、ゼロとは扱いません。クォータ期間はアカウント全体が対象です。任意のローカル価格による計算は見積もりであり、請求書ではありません。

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
