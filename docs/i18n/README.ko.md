# CodeBaton

**하나의 코딩 에이전트 안에서 모델 간에 바통을 넘기세요.**

[![CI](https://github.com/kaluli123123/codebaton/actions/workflows/ci.yml/badge.svg)](https://github.com/kaluli123123/codebaton/actions/workflows/ci.yml)
[![License: Apache-2.0](https://img.shields.io/badge/License-Apache--2.0-blue.svg)](../../LICENSE)
[![Node.js](https://img.shields.io/badge/Node.js-%3E%3D22.18-green.svg)](../../package.json)

[English](../../README.md) · [简体中文](README.zh-CN.md) · [繁體中文](README.zh-TW.md) · [日本語](README.ja.md) · 한국어 · [Deutsch](README.de.md) · [Français](README.fr.md) · [Español](README.es.md)

CodeBaton은 **Codex**와 **Claude Code**의 네이티브 역할 설정을 생성합니다. 탐색, 구현, 테스트, 검토에 각각 모델을 선언할 수 있습니다. 로컬 수정 사항을 보호하고, 설정에 선언된 내용과 런타임 증거가 실제로 보여 주는 동작을 구분합니다.

이 도구는 로컬 CLI이며 별도의 에이전트 런타임이 아닙니다. 모델 프록시, 자체 스케줄러, 클라우드 대시보드는 없습니다. `codex` 또는 `claude`는 여전히 직접 실행합니다.

> **초기 단계 프로젝트입니다.** 소스 설치는 가능하지만 패키지는 npm에 아직 게시되지 않았습니다. Claude Code 지원 범위는 오프라인 설정과 검사입니다. 런타임 모델 라우팅이 검증되었다는 뜻은 아닙니다.

## 지원 기능

| 기능 | Codex | Claude Code |
|---|---|---|
| 네이티브 역할 파일과 위임 Skill | 지원 | 지원 |
| 오프라인 설정 및 소유권 검사 | 지원 | 지원 |
| 안전한 업데이트 및 선택한 플랫폼 정리 | 지원 | 지원 |
| 로그에서 관측한 모델 및 추론 강도 비교 | 지원하나 증거에 한계 있음 | 미구현 |
| 로컬 토큰 사용량 및 선택적 비용 추정 | 지원 | 미구현 |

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

## 빠른 시작

설정하려는 프로젝트 디렉터리에서 다음 명령을 실행하세요.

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

그런 다음 사용 가능한 Codex 증거를 확인하거나 정리 작업을 미리 확인하세요.

```bash
baton doctor --fixed
baton usage --since 2026-09-14
baton clean --platform claude --dry-run
```

`--yes`는 대화형 프롬프트 없이 쓰기를 승인합니다. 정리 시 수정된 파일과 CodeBaton 소유가 아닌 파일은 보존합니다. `--yes`가 없으면 확인의 기본값은 **아니요**입니다.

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
- Claude의 주 모델이나 설정은 변경하지 않습니다. 네이티브 디렉터리 검증은 실제 역할, 모델, 추론 강도 동작을 입증하지 않습니다. Claude 런타임의 `--fixed`, `--online`, `usage` 요청은 명시적으로 거부합니다.
- CodeBaton은 자격 증명 파일을 관리하지 않습니다. 사용자가 선택하여 실행하는 `doctor --online`은 네이티브 Codex 실행 파일을 호출합니다. 이 프로세스는 환경을 상속하며 네이티브 인증을 사용할 수 있습니다. `BATON_CODEX`는 이 신뢰할 수 있는 실행 파일을 선택합니다.
- 알 수 없는 카운터나 가격은 미상으로 유지하며 0으로 처리하지 않습니다. 할당량 기간은 계정 전체에 적용됩니다. 선택적 로컬 가격으로 계산한 값은 추정치이며 청구서가 아닙니다.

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
