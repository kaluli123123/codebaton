# CodeBaton

**Passez le relais entre modèles, au sein d’un seul agent de programmation.**

[![CI](https://github.com/kaluli123123/codebaton/actions/workflows/ci.yml/badge.svg)](https://github.com/kaluli123123/codebaton/actions/workflows/ci.yml)
[![License: Apache-2.0](https://img.shields.io/badge/License-Apache--2.0-blue.svg)](../../LICENSE)
[![Node.js](https://img.shields.io/badge/Node.js-%3E%3D22.18-green.svg)](../../package.json)

[English](../../README.md) · [简体中文](README.zh-CN.md) · [繁體中文](README.zh-TW.md) · [日本語](README.ja.md) · [한국어](README.ko.md) · [Deutsch](README.de.md) · Français · [Español](README.es.md)

CodeBaton génère des configurations de rôles natives pour **Codex** et **Claude Code**. Attribuez des déclarations de modèles distinctes à l’exploration, à l’implémentation, aux tests et à la revue. Protégez les modifications locales et distinguez la configuration de ce que les preuves d’exécution montrent réellement.

C’est une CLI locale, pas un nouvel environnement d’exécution d’agents : aucun proxy de modèles, ordonnanceur personnalisé ou tableau de bord cloud. Vous lancez toujours `codex` ou `claude` vous-même.

> **Projet à un stade précoce.** L’installation depuis les sources est disponible ; le paquet n’est pas publié sur npm. La prise en charge de Claude Code couvre la configuration et les vérifications hors ligne, pas un routage des modèles vérifié à l’exécution.

## Fonctionnalités disponibles

| Fonctionnalité | Codex | Claude Code |
|---|---|---|
| Fichiers de rôles natifs et Skill de délégation | Oui | Oui |
| Configuration hors ligne et vérification de propriété | Oui | Oui |
| Mises à jour sûres et nettoyage de la plateforme sélectionnée | Oui | Oui |
| Comparaison modèle/effort observés dans les journaux | Oui, avec des limites de preuve | Non implémenté |
| Consommation locale de tokens et estimations de coûts facultatives | Oui | Non implémenté |

Les cinq rôles enfants sont `explorer`, `researcher`, `worker`, `tester` et `reviewer`. Codex utilise le profil `pro`. Claude démarre avec `native` Auto : les agents enfants héritent du modèle de la session, sauf remplacement explicite. Aucun nom de modèle ni niveau d’effort n’est traduit entre plateformes.

## Installer depuis les sources

Nécessite **Node.js ≥22.18** et npm.

```bash
git clone https://github.com/kaluli123123/codebaton.git
cd codebaton
npm ci
npm run build
npm link
```

`npm link` rend `baton` disponible localement. Vous pouvez aussi exécuter `node /path/to/codebaton/dist/cli/main.js` à la place de `baton`.

## Démarrage rapide

Exécutez ces commandes depuis le projet à configurer :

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

Examinez ensuite les preuves Codex disponibles ou prévisualisez le nettoyage :

```bash
baton doctor --fixed
baton usage --since 2026-09-14
baton clean --platform claude --dry-run
```

`--yes` confirme les écritures sans demande interactive. Le nettoyage conserve les fichiers modifiés et ceux sans propriété reconnue. Sans `--yes`, la réponse par défaut est **Non**.

## Un fichier de paramètres, des modèles indépendants

`.baton/baton.yaml` conserve les anciens paramètres Codex au premier niveau et les paramètres Claude sous `platforms.claude` :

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

Ces alias Claude sont des **exemples**, pas des garanties d’accès avec votre compte ni d’identité immuable du modèle. La configuration de départ par défaut ne les définit pas. Relancez `init` pour la plateforme sélectionnée après avoir modifié les paramètres ; les fichiers de rôles modifiés directement sont conservés plutôt qu’écrasés.

Codex écrit dans `.codex/agents/*.toml` ; Claude écrit dans `.claude/agents/*.md`. Leurs empreintes de propriété sont distinctes. L’ajout d’une plateforme peut normaliser la mise en forme du YAML partagé tout en préservant les paramètres et commentaires existants. Répéter l’initialisation laisse les paramètres existants de la plateforme sélectionnée inchangés.

Consultez le [guide des deux plateformes](../dual-platform-guide.md) pour les chemins globaux, les déclarations Fixed explicites et les règles de nettoyage.

## Huit langues

Les introductions README, l’aide CLI et les messages courants destinés aux utilisateurs prennent en charge :

`en` · `zh-CN` · `zh-TW` · `ja` · `ko` · `de` · `fr` · `es`

```bash
baton --lang ja --help
baton init --platform claude --lang zh-CN --dry-run
CODEBATON_LANG=de baton --help
```

Sélection : `--lang` → `CODEBATON_LANG` → anglais. Les codes de langue explicites invalides sont rejetés ; une valeur d’environnement non prise en charge entraîne un retour à l’anglais. La confirmation reste `y`/`yes`, avec une invite `[y/N]` négative par défaut.

**Limites de la traduction :** les commandes, clés de configuration, identifiants de modèles, chemins, sorties JSON, instructions d’agents générées et diagnostics techniques/natifs détaillés restent en anglais ou inchangés. Les guides techniques détaillés et rapports de preuves sont actuellement en anglais. Cela ne signifie pas que chaque diagnostic est traduit.

## Sécurité et limites des preuves

- CodeBaton préserve les modifications utilisateur, rejette les liens dangereux et ne supprime que le contenu inchangé dont il est propriétaire. Ses protections du système de fichiers ne constituent **pas** un bac à sable contre les renommages concurrents malveillants.
- Les vérifications Fixed comparent les déclarations et les observations disponibles ; les empreintes actuelles ne sont pas liées aux exécutions historiques. Les rôles manquants et le routage côté serveur ne sont pas prouvés.
- Des essais locaux avec Codex 0.153.4 ont montré que les paramètres de bac à sable par rôle n’imposaient pas de permissions distinctes aux agents enfants. Les instructions de lecture seule ne constituent pas une frontière de sécurité du système d’exploitation.
- Le modèle principal et les paramètres principaux de Claude restent intacts. La validation des répertoires natifs ne prouve pas le comportement réel des rôles, modèles ou niveaux d’effort. Les demandes Claude d’exécution `--fixed`, `--online` et `usage` sont explicitement rejetées.
- CodeBaton ne gère pas les fichiers d’identifiants. La commande facultative `doctor --online` appelle l’exécutable natif Codex, qui hérite de l’environnement et peut utiliser l’authentification native. `BATON_CODEX` sélectionne cet exécutable de confiance.
- Les compteurs et prix inconnus restent inconnus, pas nuls. Les fenêtres de quota s’appliquent à tout le compte ; les prix locaux facultatifs produisent des estimations, pas des factures.

## Développement et vérification

```bash
npm test
npm run build
npm pack --dry-run
```

Les tests couvrent les deux plateformes, la sécurité de propriété, le comportement des langues et l’analyse des journaux. Les totaux historiques des six rôles Codex correspondaient exactement au script de référence. Consultez les [rapports de vérification](https://github.com/kaluli123123/codebaton/blob/main/docs/dual-platform-verification.md), la [feuille de route](../ROADMAP.md) et le [guide de contribution](../../CONTRIBUTING.md).

## Licence et références

[Apache-2.0](../../LICENSE). Consultez les [mentions tierces](../../THIRD_PARTY_NOTICES.md).

- [codex-astra-luna-orchestrator](https://github.com/donvito/codex-astra-luna-orchestrator) : référence pour la matrice de rôles et le décompte de consommation.
- [Pilot Shell](https://pilot-shell.com/) : référence pour l’installation et la transparence des rapports ; aucun code source ni prompt de Pilot n’est distribué ici.

CodeBaton est indépendant et n’est pas approuvé par ces projets, OpenAI ou Anthropic.
