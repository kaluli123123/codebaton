# CodeBaton

> **Ce projet a été archivé le 2026-12-22 et n’est plus maintenu.** Les problèmes connus et les alternatives figurent dans le [README en anglais](../../README.md).

**Configuration de rôles natifs et vérification des preuves pour Codex ou Claude Code.**

[![CI](https://github.com/kaluli123123/codebaton/actions/workflows/ci.yml/badge.svg)](https://github.com/kaluli123123/codebaton/actions/workflows/ci.yml)
[![License: Apache-2.0](https://img.shields.io/badge/License-Apache--2.0-blue.svg)](../../LICENSE)
[![Node.js](https://img.shields.io/badge/Node.js-%3E%3D22.18-green.svg)](../../package.json)

[English](../../README.md) · [简体中文](README.zh-CN.md) · [繁體中文](README.zh-TW.md) · [日本語](README.ja.md) · [한국어](README.ko.md) · [Deutsch](README.de.md) · Français · [Español](README.es.md)

CodeBaton génère des configurations de rôles natives pour **Codex** et **Claude Code**. Attribuez des déclarations de modèles distinctes à l’exploration, à l’implémentation, aux tests et à la revue. Protégez les modifications locales et distinguez la configuration de ce que les preuves d’exécution montrent réellement.

C’est une CLI locale, pas un nouvel environnement d’exécution d’agents : aucun proxy de modèles, ordonnanceur personnalisé ou tableau de bord cloud. Vous lancez toujours `codex` ou `claude` vous-même. **CodeBaton ne transfère ni sessions ni historique de conversation entre Claude Code et Codex, ne change pas automatiquement d’exécuteur et ne reprend pas les tâches interrompues.**

> **Projet à un stade précoce.** L’installation depuis les sources est disponible ; le paquet n’est pas publié sur npm. Claude Code prend en charge la configuration et les vérifications hors ligne ainsi que des compteurs partiels observés dans les transcriptions, sans vérification du routage des modèles à l’exécution.

Les preuves sont propres à chaque version. Le badge CI ne valide ni les modifications locales non publiées ni la compatibilité avec les CLI natives. Consultez la [matrice datée des preuves et de compatibilité](../evidence-and-compatibility.md) ; les nombres de tests locaux ne mesurent ni la fiabilité en production ni la conservation du contexte.

## Pourquoi CodeBaton

- **Conserver votre flux de travail natif.** Générez les fichiers de rôles, puis lancez vous-même `codex` ou `claude`. CodeBaton n’ajoute ni ordonnanceur ni proxy de modèles.
- **Prévisualiser les changements et préserver les modifications locales.** Les mises à jour et le nettoyage tiennent compte de la propriété et protègent le contenu de configuration modifié ou sans propriété reconnue. Ces vérifications ne sont ni des verrous d’espace de travail ni des transactions.
- **Séparer l’intention des preuves.** Vérifiez séparément l’intention configurée, les déclarations natives et les observations disponibles. La consommation inconnue reste inconnue, pas nulle ; les compteurs partiels de Claude ne prouvent pas le routage des modèles à l’exécution.
- **Adopter une plateforme à la fois.** Générez et vérifiez les configurations hors ligne sans installer les deux CLI natives. L’aide et les messages courants prennent en charge huit langues, mais pas tous les diagnostics techniques.
- **Examiner et adapter l’outil.** CodeBaton utilise la licence Apache-2.0, qui permet l’examen, la modification et la redistribution selon ses conditions. Elle ne donne pas accès aux modèles natifs et ne rend pas leur utilisation gratuite.

### Quand une autre approche convient

Pour quelques rôles fixes, une configuration native écrite à la main peut suffire. Si vous avez besoin d’exécution et de reprise automatiques des tâches, de changement de fournisseur, d’une interface graphique ou d’une analyse détaillée et spécialisée de la consommation, envisagez des outils conçus pour ces besoins. CodeBaton se concentre sur la configuration des rôles et des vérifications de preuves limitées, pas sur un environnement complet d’exécution ou un système de comptabilité.

## Fonctionnalités disponibles

| Fonctionnalité | Codex | Claude Code |
|---|---|---|
| Fichiers de rôles natifs et Skill de délégation | Oui | Oui |
| Configuration hors ligne et vérification de propriété | Oui | Oui |
| Mises à jour sûres et nettoyage de la plateforme sélectionnée | Oui | Oui |
| Comparaison modèle/effort observés dans les journaux | Oui, avec des limites de preuve | Non implémenté |
| Consommation locale de tokens et estimations de coûts facultatives | Oui | Compteurs partiels observés uniquement ; aucune estimation |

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

## Démarrage rapide : choisir une plateforme

Vous n’avez **pas** besoin des deux CLI natives. CodeBaton peut générer des fichiers et effectuer des vérifications hors ligne avant l’installation d’un environnement d’exécution natif. Pour exécuter un agent, installez séparément la CLI choisie et authentifiez-vous avec un compte ayant accès à ses modèles. CodeBaton n’installe pas les environnements d’exécution et ne gère pas l’authentification.

Suivez le parcours choisi depuis le projet à configurer. Examinez la sortie du dry-run avant de confirmer les écritures.

### Parcours Codex

Pour l’installation native et l’authentification, suivez les [instructions de la CLI Codex](https://developers.openai.com/codex/cli). Claude Code n’est pas requis.

```bash
cd /path/to/your/project
baton init --profile pro --dry-run
baton init --profile pro --yes
baton doctor
# Start the native executor yourself.
codex
```

### Parcours Claude Code facultatif

Pour l’installation native et l’authentification, suivez le [démarrage rapide de Claude Code](https://code.claude.com/docs/en/quickstart). Codex n’est pas requis. La configuration de départ `native` Auto hérite du modèle de la session ; elle ne demande pas automatiquement plusieurs modèles différents.

```bash
cd /path/to/your/project
baton init --platform claude --dry-run
baton init --platform claude --yes
baton doctor --platform claude
# Start the native executor yourself.
claude
```

La réussite de doctor hors ligne vérifie les déclarations et les preuves locales, pas l’accès du compte ni la bonne exécution des rôles natifs. L’ajout ultérieur de l’autre adaptateur est facultatif et préserve les limites de propriété de la plateforme sélectionnée.

### Diagnostics facultatifs : choisir la plateforme correspondante

Ces commandes de suivi sont facultatives ; elles n’imposent pas d’installer les deux CLI.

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

`--yes` confirme les écritures sans demande interactive. Le nettoyage conserve les fichiers modifiés et ceux sans propriété reconnue. Sans `--yes`, la réponse par défaut est **Non**.

## Compteurs partiels des transcriptions Claude

Claude `usage` exige un répertoire de journaux de projet explicite via `--sessions-dir` et fonctionne en lecture seule. Seuls les fichiers JSONL ordinaires du premier niveau sont lus, sans récursion, recherche automatique dans le répertoire personnel ni lecture de configuration. Le `cwd` de l’enregistrement doit correspondre exactement au chemin canonique du projet courant et `isSidechain` doit être `false` : ce sont des filtres de métadonnées, pas une propriété authentifiée ni une preuve de session racine. La couverture reste toujours partielle ; l’intégrité de l’analyse est rapportée séparément. Les doublons entre fichiers sont éliminés de façon conservatrice ; les compteurs absents, invalides ou contradictoires restent inconnus, pas nuls. Sans enregistrement accepté, les compteurs valent `null`, et non une consommation nulle.

Les quatre compteurs bruts restent distincts : `input_tokens`, `output_tokens`, `cache_creation_input_tokens` et `cache_read_input_tokens`. Aucun total dérivé, coût, calcul de cache, attribution d’effort/rôle, rapport de quota ou instantané n’est produit. Les libellés par modèle suivent une syntaxe reconnaissable restreinte ; les libellés personnalisés ou non reconnus sont masqués comme inconnus, sans vérification de l’identité réelle du modèle. Le texte et le JSON exposent uniquement les métadonnées du rapport, jamais les chemins bruts, identifiants de session/requête/message ni contenus. Le lecteur borné rejette les liens et fichiers non ordinaires et limite les octets cumulés, la longueur des lignes et le nombre de fichiers, d’identités et de modèles ; les avertissements n’impliquent jamais une couverture complète. Claude `--since` et un `CLAUDE_CONFIG_DIR` non vide sont rejetés avant toute lecture. La consommation Codex, `--since`, les prix et les instantanés restent inchangés.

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
- Le modèle principal et les paramètres de Claude restent intacts. La validation des répertoires natifs et les compteurs observés ne vérifient pas les rôles, modèles ou niveaux d’effort à l’exécution. Claude `doctor` rejette toujours `--fixed`, `--online` et `--sessions-dir` ; aucun modèle n’est appelé.
- CodeBaton ne gère pas les fichiers d’identifiants. La commande facultative `doctor --online` appelle l’exécutable natif Codex, qui hérite de l’environnement et peut utiliser l’authentification native. `BATON_CODEX` sélectionne cet exécutable de confiance.
- Les compteurs et prix inconnus restent inconnus, pas nuls. Les fenêtres de quota s’appliquent à tout le compte ; les prix locaux facultatifs produisent des estimations, pas des factures.

## Relais manuel et espaces de travail partagés

Si vous décidez de changer vous-même d’outil, utilisez la [liste de contrôle du relais manuel](../manual-handoff.md) et le [modèle vierge de transmission](../../templates/manual-handoff.md). Ils structurent un état de tâche vérifiable ; ils ne migrent pas une session. CodeBaton ne remplit pas ce document, ne le valide pas et n’en impose pas le respect. L’assistant qui prend le relais doit revérifier l’état de référence actuel, les fichiers pertinents, les modifications en attente et les preuves, plutôt que de se fier à un résumé ou à une précédente déclaration « terminé ».

Utilisez une seule CLI active en écriture par worktree. Arrêtez l’outil précédent et ses tâches en cours avant de transférer la responsabilité ; coordonnez explicitement ce relais. Pour travailler en parallèle avec différentes CLI, utilisez des worktrees distincts et une intégration revue par un humain. Ce sont des règles de travail, pas des verrous ni une isolation automatique. La propriété de configuration protège les fichiers générés par CodeBaton, pas les modifications simultanées du code applicatif. Aucune conservation du contexte sans perte, écriture parallèle sans conflit, annulation transactionnelle ou reprise automatique n’est promise.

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
