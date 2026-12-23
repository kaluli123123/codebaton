# CodeBaton

> **이 프로젝트는 2026-12-22에 보관 처리되었으며 더 이상 유지 관리되지 않습니다.** 알려진 문제와 대체 도구는 [영문 README](../../README.md)를 참고하세요.

**Codex 또는 Claude Code를 위한 네이티브 역할 설정과 증거 검사.**

[![CI](https://github.com/kaluli123123/codebaton/actions/workflows/ci.yml/badge.svg)](https://github.com/kaluli123123/codebaton/actions/workflows/ci.yml)
[![License: Apache-2.0](https://img.shields.io/badge/License-Apache--2.0-blue.svg)](../../LICENSE)
[![Node.js](https://img.shields.io/badge/Node.js-%3E%3D22.18-green.svg)](../../package.json)

[English](../../README.md) · [简体中文](README.zh-CN.md) · [繁體中文](README.zh-TW.md) · [日本語](README.ja.md) · 한국어 · [Deutsch](README.de.md) · [Français](README.fr.md) · [Español](README.es.md)

CodeBaton은 **Codex**와 **Claude Code**의 네이티브 역할 설정을 생성합니다. 탐색, 구현, 테스트, 검토에 각각 모델을 선언할 수 있습니다. 로컬 수정 사항을 보호하고, 설정에 선언된 내용과 런타임 증거가 실제로 보여 주는 동작을 구분합니다.

이 도구는 로컬 CLI이며 별도의 에이전트 런타임이 아닙니다. 모델 프록시, 자체 스케줄러, 클라우드 대시보드는 없습니다. `codex` 또는 `claude`는 여전히 직접 실행합니다. **CodeBaton은 Claude Code와 Codex 사이에서 세션이나 대화 기록을 이전하지 않으며, 실행기를 자동으로 전환하거나 중단된 작업을 복구하지 않습니다.**

> **초기 단계 프로젝트입니다.** 소스 설치는 가능하지만 패키지는 npm에 아직 게시되지 않았습니다. Claude Code는 오프라인 설정·검사와 관측 기록의 부분 카운터를 지원하지만 런타임 모델 라우팅은 검증하지 않습니다.

증거는 특정 버전에 한정됩니다. CI 배지는 게시되지 않은 로컬 변경이나 네이티브 CLI 호환성을 검증하지 않습니다. [날짜가 명시된 증거 및 호환성 매트릭스](../evidence-and-compatibility.md)를 참고하세요. 로컬 테스트 수는 운영 환경 신뢰성이나 컨텍스트 보존 성능의 벤치마크가 아닙니다.

## CodeBaton을 선택하는 이유

- **네이티브 작업 흐름 유지.** 역할 파일을 생성한 뒤 `codex` 또는 `claude`를 직접 실행합니다. CodeBaton은 스케줄러나 모델 프록시를 추가하지 않습니다.
- **변경 미리 보기와 로컬 수정 보존.** 소유권을 고려한 업데이트와 정리는 수정된 설정 내용이나 CodeBaton 소유가 아닌 설정 내용을 보호합니다. 이 검사는 작업 공간 잠금이나 트랜잭션이 아닙니다.
- **의도와 증거 구분.** 설정 의도, 네이티브 선언, 사용 가능한 관측을 각각 확인합니다. 알 수 없는 사용량은 0이 아닌 미상으로 유지합니다. Claude의 부분 카운터는 런타임 모델 라우팅을 증명하지 않습니다.
- **한 번에 하나의 플랫폼 도입.** 두 네이티브 CLI를 모두 설치하지 않아도 오프라인으로 설정을 생성하고 검사할 수 있습니다. 도움말과 일반 안내는 8개 언어를 지원하지만 모든 기술 진단이 번역된 것은 아닙니다.
- **도구 검토와 수정.** CodeBaton은 Apache-2.0을 사용하며 해당 조건에 따라 검토, 수정, 재배포할 수 있습니다. 이것이 네이티브 모델 접근 권한을 부여하거나 모델 사용을 무료로 만드는 것은 아닙니다.

### 다른 접근 방식이 적합한 경우

고정된 역할이 몇 개뿐이라면 네이티브 설정을 직접 작성하는 것으로 충분할 수 있습니다. 자동 작업 실행과 복구, 제공업체 전환, GUI 또는 전문적인 상세 사용량 분석이 필요하다면 해당 목적에 맞게 설계된 도구를 고려하세요. CodeBaton은 역할 설정과 범위가 제한된 증거 검사에 집중하며, 완전한 실행 프레임워크나 사용량·요금 집계 시스템이 아닙니다.

## 지원 기능

| 기능 | Codex | Claude Code |
|---|---|---|
| 네이티브 역할 파일과 위임 Skill | 지원 | 지원 |
| 오프라인 설정 및 소유권 검사 | 지원 | 지원 |
| 안전한 업데이트 및 선택한 플랫폼 정리 | 지원 | 지원 |
| 로그에서 관측한 모델 및 추론 강도 비교 | 지원하나 증거에 한계 있음 | 미구현 |
| 로컬 토큰 사용량 및 선택적 비용 추정 | 지원 | 관측된 부분 카운터만 지원; 비용 추정 없음 |

하위 역할은 `explorer`, `researcher`, `worker`, `tester`, `reviewer`의 5개입니다. Codex는 `pro` 프로필을 사용합니다. Claude는 `native` Auto로 시작합니다. 명시적으로 재정의하지 않으면 하위 역할은 세션 모델을 상속합니다. 플랫폼 간에 모델 이름이나 추론 강도 수준을 변환하지 않습니다.

## 소스에서 설치

**Node.js ≥22.18**과 npm이 필요합니다.

```bash
git clone https://github.com/kaluli123123/codebaton.git
cd codebaton
npm ci
npm run build
npm link
```

`npm link`를 실행하면 로컬에서 `baton`을 사용할 수 있습니다. `baton` 대신 `node /path/to/codebaton/dist/cli/main.js`를 실행해도 됩니다.

## 빠른 시작: 플랫폼 하나 선택

두 네이티브 CLI가 모두 **필요하지는 않습니다**. CodeBaton은 네이티브 런타임을 설치하기 전에도 파일을 생성하고 오프라인 검사를 실행할 수 있습니다. 에이전트를 실행하려면 선택한 CLI를 별도로 설치하고 해당 모델을 사용할 수 있는 계정으로 인증하세요. CodeBaton은 런타임을 설치하거나 인증을 관리하지 않습니다.

설정하려는 프로젝트에서 선택한 경로의 명령을 실행하세요. 쓰기를 승인하기 전에 dry-run 출력을 검토하세요.

### Codex 경로

네이티브 설치와 인증은 [Codex CLI 안내](https://developers.openai.com/codex/cli)를 따르세요. Claude Code는 필요하지 않습니다.

```bash
cd /path/to/your/project
baton init --profile pro --dry-run
baton init --profile pro --yes
baton doctor
# Start the native executor yourself.
codex
```

### 선택 사항: Claude Code 경로

네이티브 설치와 인증은 [Claude Code 빠른 시작](https://code.claude.com/docs/en/quickstart)을 따르세요. Codex는 필요하지 않습니다. 기본 `native` Auto 초기 설정은 세션 모델을 상속하며 여러 다른 모델을 자동으로 요청하지 않습니다.

```bash
cd /path/to/your/project
baton init --platform claude --dry-run
baton init --platform claude --yes
baton doctor --platform claude
# Start the native executor yourself.
claude
```

오프라인 doctor 성공은 선언과 로컬 증거를 검사했다는 뜻이며, 계정 접근 권한이나 네이티브 역할 실행 성공을 뜻하지 않습니다. 나중에 다른 어댑터를 추가하는 것은 선택 사항이며, 선택한 플랫폼의 소유권 경계는 보존됩니다.

### 선택적 진단: 해당 플랫폼 선택

다음은 선택적인 후속 명령이며 두 CLI를 모두 설치해야 한다는 추가 요구 사항이 아닙니다.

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

`--yes`는 대화형 프롬프트 없이 쓰기를 승인합니다. 정리 시 수정된 파일과 CodeBaton 소유가 아닌 파일은 보존합니다. `--yes`가 없으면 확인의 기본값은 **아니요**입니다.

## Claude 기록의 부분 카운터

Claude `usage`는 `--sessions-dir`로 프로젝트 로그 디렉터리를 명시해야 하며 읽기 전용입니다. 최상위 일반 JSONL 파일만 읽고 재귀 탐색, 홈 디렉터리 자동 탐색, 설정 읽기는 하지 않습니다. 기록의 `cwd`는 현재 프로젝트의 정규 경로와 정확히 일치해야 하며 `isSidechain`은 `false`여야 합니다. 이는 메타데이터 필터이며 인증된 소유권이나 루트 세션의 증거가 아닙니다. 범위는 항상 부분적이며 파싱 무결성은 별도로 보고합니다. 파일 간 중복은 보수적으로 제거하며 누락·무효·충돌 카운터는 0이 아닌 미상으로 유지합니다. 수락한 기록이 없으면 카운터는 `null`이며 사용량 0을 의미하지 않습니다.

네 가지 원시 카운터 `input_tokens`, `output_tokens`, `cache_creation_input_tokens`, `cache_read_input_tokens`는 분리하여 유지합니다. 파생 합계, 비용, 캐시 계산, 추론 강도·역할 귀속, 할당량 보고, 스냅샷은 없습니다. 모델별 라벨은 제한된 인식 가능 구문만 허용하며 사용자 정의 또는 인식 불가능한 라벨은 미상으로 숨깁니다. 실제 모델 식별을 검증하지 않습니다. 텍스트와 JSON은 보고서 메타데이터만 표시하며 원시 경로, 세션/요청/메시지 ID, 내용은 표시하지 않습니다. 제한된 리더는 링크와 일반 파일이 아닌 항목을 거부하고 누적 바이트 수, 줄 길이, 파일 수, 식별자 수, 모델 수를 제한합니다. 경고는 전체 범위를 의미하지 않습니다. Claude `--since`와 비어 있지 않은 `CLAUDE_CONFIG_DIR`는 읽기 전에 거부합니다. Codex 사용량, `--since`, 가격, 스냅샷은 변경하지 않습니다.

## 하나의 설정 파일, 독립적인 모델 설정

`.baton/baton.yaml`은 기존 Codex 설정을 최상위에 유지하고 Claude 설정을 `platforms.claude` 아래에 둡니다.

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

이 Claude 별칭은 **예시**입니다. 계정의 접근 권한이나 변하지 않는 모델 식별을 보장하지 않습니다. 기본 초기 설정은 이 별칭을 지정하지 않습니다. 설정을 편집한 후 선택한 플랫폼의 `init`을 다시 실행하세요. 직접 수정한 역할 파일은 덮어쓰지 않고 보존합니다.

Codex는 `.codex/agents/*.toml`에, Claude는 `.claude/agents/*.md`에 기록합니다. 소유권 지문은 서로 분리되어 있습니다. 플랫폼을 추가하면 공유 YAML 형식이 정규화될 수 있지만 기존 설정과 주석은 보존합니다. 초기화를 반복해도 선택한 플랫폼의 기존 설정은 바뀌지 않습니다.

전역 경로, 명시적 Fixed 선언, 정리 규칙은[두 플랫폼 가이드](../dual-platform-guide.md)를 참고하세요.

## 8개 언어

README 소개, CLI 도움말, 일반적인 사용자 안내는 다음 언어를 지원합니다.

`en` · `zh-CN` · `zh-TW` · `ja` · `ko` · `de` · `fr` · `es`

```bash
baton --lang ja --help
baton init --platform claude --lang zh-CN --dry-run
CODEBATON_LANG=de baton --help
```

선택 순서는 `--lang` → `CODEBATON_LANG` → 영어입니다. 명시적으로 지정한 잘못된 언어 태그는 거부합니다. 환경 변수 값이 지원되지 않으면 영어로 돌아갑니다. 확인 입력은 `y`/`yes`로 유지되며, 프롬프트는 기본 거부인 `[y/N]`입니다.

**현지화 범위:** 명령, 설정 키, 모델 ID, 경로, JSON 출력, 생성된 에이전트 지침, 상세 기술 진단 및 네이티브 진단은 영어 또는 원래 값 그대로 유지됩니다. 상세 엔지니어링 가이드와 증거 보고서는 현재 영어로 제공됩니다. 모든 진단을 번역했다는 뜻은 아닙니다.

## 안전 및 증거의 한계

- CodeBaton은 사용자 수정 사항을 보존하고, 안전하지 않은 링크를 거부하며, 소유한 내용 중 변경되지 않은 것만 제거합니다. 파일 시스템 보호 장치는 악의적인 동시 이름 변경을 막는 샌드박스가 **아닙니다**.
- Fixed 검사는 선언과 사용 가능한 관측을 비교합니다. 현재 지문은 과거 실행과 연결되어 있지 않습니다. 누락된 역할의 동작이나 서버 측 라우팅은 입증하지 못합니다.
- Codex 0.153.4 로컬 점검에서는 역할별 샌드박스 설정이 하위 역할의 권한 분리를 강제하지 않는 것으로 확인되었습니다. 읽기 전용 지침은 OS 보안 경계가 아닙니다.
- Claude의 주 모델이나 설정은 변경하지 않습니다. 네이티브 디렉터리 검증과 관측 카운터는 런타임 역할·모델·추론 강도 동작을 검증하지 않습니다. Claude `doctor`는 여전히 `--fixed`, `--online`, `--sessions-dir`를 거부하며 모델을 호출하지 않습니다.
- CodeBaton은 자격 증명 파일을 관리하지 않습니다. 사용자가 선택하여 실행하는 `doctor --online`은 네이티브 Codex 실행 파일을 호출합니다. 이 프로세스는 환경을 상속하며 네이티브 인증을 사용할 수 있습니다. `BATON_CODEX`는 이 신뢰할 수 있는 실행 파일을 선택합니다.
- 알 수 없는 카운터나 가격은 미상으로 유지하며 0으로 처리하지 않습니다. 할당량 기간은 계정 전체에 적용됩니다. 선택적 로컬 가격으로 계산한 값은 추정치이며 청구서가 아닙니다.

## 수동 인계와 공유 작업 공간

직접 도구를 전환하기로 했다면 [수동 인계 체크리스트](../manual-handoff.md)와 [빈 인계 기록](../../templates/manual-handoff.md)을 사용하세요. 검토 가능한 작업 상태를 정리하는 문서이며 세션을 이전하지 않습니다. CodeBaton은 이 기록을 작성하거나 검증하거나 강제 적용하지 않습니다. 인계받는 어시스턴트는 요약이나 이전의 “완료” 주장을 그대로 믿지 말고 현재 기준 상태, 관련 파일, 보류 중인 변경, 증거를 다시 확인해야 합니다.

worktree마다 쓰기 작업 중인 CLI는 하나만 사용하세요. 책임을 넘기기 전에 이전 작성자와 진행 중인 작업을 중지하고 인계를 명확히 조율하세요. 서로 다른 CLI로 병렬 작업을 할 때는 별도의 worktree를 사용하고 사람이 검토하여 통합하세요. 이는 운영 규칙이지 잠금이나 자동 격리가 아닙니다. 설정 소유권은 CodeBaton이 생성한 파일을 보호하며 비즈니스 코드의 동시 수정을 보호하지 않습니다. 컨텍스트 무손실 보존, 충돌 없는 병렬 쓰기, 트랜잭션 롤백, 자동 복구를 보장하지 않습니다.

## 개발 및 검증

```bash
npm test
npm run build
npm pack --dry-run
```

테스트는 두 플랫폼, 소유권 안전, 언어 동작, 로그 파싱을 다룹니다. 과거 Codex의 6개 역할 합계는 참조 스크립트와 정확히 일치했습니다. [검증 보고서](https://github.com/kaluli123123/codebaton/blob/main/docs/dual-platform-verification.md), [로드맵](../ROADMAP.md), [기여 가이드](../../CONTRIBUTING.md)를 참고하세요.

## 라이선스 및 참고 자료

[Apache-2.0](../../LICENSE). [서드 파티 고지](../../THIRD_PARTY_NOTICES.md)를 참고하세요.

- [codex-astra-luna-orchestrator](https://github.com/donvito/codex-astra-luna-orchestrator): 역할 매트릭스 및 사용량 집계 참고 자료.
- [Pilot Shell](https://pilot-shell.com/): 설치 및 투명한 보고 동작 참고 자료. 이 프로젝트는 Pilot 소스 코드나 프롬프트를 배포하지 않습니다.

CodeBaton은 독립 프로젝트이며, 위 프로젝트나 OpenAI 또는 Anthropic의 공식 지지를 받지 않습니다.
