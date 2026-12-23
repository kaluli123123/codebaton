# CodeBaton

> **Dieses Projekt wurde am 2026-12-22 archiviert und wird nicht mehr gepflegt.** Bekannte Probleme und Alternativen stehen in der [englischen README](../../README.md).

**Native Rollenkonfiguration und Nachweisprüfungen für Codex oder Claude Code.**

[![CI](https://github.com/kaluli123123/codebaton/actions/workflows/ci.yml/badge.svg)](https://github.com/kaluli123123/codebaton/actions/workflows/ci.yml)
[![License: Apache-2.0](https://img.shields.io/badge/License-Apache--2.0-blue.svg)](../../LICENSE)
[![Node.js](https://img.shields.io/badge/Node.js-%3E%3D22.18-green.svg)](../../package.json)

[English](../../README.md) · [简体中文](README.zh-CN.md) · [繁體中文](README.zh-TW.md) · [日本語](README.ja.md) · [한국어](README.ko.md) · Deutsch · [Français](README.fr.md) · [Español](README.es.md)

CodeBaton erzeugt native Rollenkonfigurationen für **Codex** und **Claude Code**. Geben Sie Erkundung, Implementierung, Tests und Prüfung eigene Modelldeklarationen. Schützen Sie lokale Änderungen und unterscheiden Sie Konfigurationen von dem, was Laufzeitnachweise tatsächlich zeigen.

Es ist eine lokale CLI, keine weitere Agenten-Laufzeit: kein Modell-Proxy, kein eigener Scheduler und kein Cloud-Dashboard. Sie starten `codex` oder `claude` weiterhin selbst. **CodeBaton überträgt keine Sitzungen oder Gesprächsverläufe zwischen Claude Code und Codex, wechselt nicht automatisch den ausführenden Agenten und stellt unterbrochene Aufgaben nicht wieder her.**

> **Projekt in einer frühen Phase.** Die Installation aus dem Quellcode ist verfügbar; das Paket ist nicht auf npm veröffentlicht. Claude Code unterstützt Offline-Konfiguration und Prüfungen sowie teilweise beobachtete Transkriptzähler, aber kein verifiziertes Modell-Routing zur Laufzeit.

Nachweise gelten jeweils für eine bestimmte Version. Das CI-Badge bestätigt weder unveröffentlichte lokale Änderungen noch die Kompatibilität mit nativen CLIs. Siehe die [datierte Nachweis- und Kompatibilitätsmatrix](../evidence-and-compatibility.md); lokale Testzahlen sind keine Benchmarks für Zuverlässigkeit im Produktivbetrieb oder Kontexterhalt.

## Warum CodeBaton

- **Den nativen Arbeitsablauf beibehalten.** Erzeugen Sie Rollendateien und starten Sie dann `codex` oder `claude` selbst. CodeBaton fügt weder Scheduler noch Modell-Proxy hinzu.
- **Änderungen vorab prüfen und lokale Bearbeitungen erhalten.** Aktualisierungen und Bereinigung berücksichtigen die Eigentumszuordnung und schützen bearbeitete oder nicht zugeordnete Konfigurationsinhalte. Diese Prüfungen sind keine Arbeitsbereichssperren oder Transaktionen.
- **Absicht und Nachweise trennen.** Prüfen Sie die konfigurierte Absicht, native Deklarationen und verfügbare Beobachtungen getrennt. Unbekannter Verbrauch bleibt unbekannt, nicht null; teilweise Claude-Zähler belegen kein Modell-Routing zur Laufzeit.
- **Eine Plattform nach der anderen einführen.** Erzeugen und prüfen Sie Konfigurationen offline, ohne beide nativen CLIs zu installieren. Hilfe und häufige Hinweise unterstützen acht Sprachen, nicht jede technische Diagnose.
- **Das Werkzeug prüfen und anpassen.** CodeBaton verwendet Apache-2.0. Die Lizenz erlaubt Prüfung, Änderung und Weiterverbreitung unter ihren Bedingungen. Sie gewährt keinen Zugriff auf native Modelle und macht deren Nutzung nicht kostenlos.

### Wann ein anderer Ansatz passt

Für wenige feste Rollen kann eine handgeschriebene native Konfiguration ausreichen. Wenn Sie automatische Aufgabenausführung und Wiederherstellung, Anbieterwechsel, eine grafische Oberfläche oder eine spezialisierte detaillierte Verbrauchsanalyse benötigen, ziehen Sie dafür entwickelte Werkzeuge in Betracht. CodeBaton konzentriert sich auf Rollenkonfiguration und begrenzte Nachweisprüfungen, nicht auf ein vollständiges Ausführungs- oder Abrechnungssystem.

## Was funktioniert

| Funktion | Codex | Claude Code |
|---|---|---|
| Native Rollendateien und Delegations-Skill | Ja | Ja |
| Offline-Konfiguration und Eigentumsprüfungen | Ja | Ja |
| Sichere Aktualisierungen und Bereinigung der gewählten Plattform | Ja | Ja |
| Vergleich beobachteter Modelle/Aufwandsstufen aus Protokollen | Ja, mit Nachweisgrenzen | Nicht implementiert |
| Lokaler Tokenverbrauch und optionale Kostenschätzungen | Ja | Nur teilweise beobachtete Zähler; keine Schätzungen |

Die fünf untergeordneten Rollen sind `explorer`, `researcher`, `worker`, `tester` und `reviewer`. Codex verwendet das Profil `pro`. Claude startet mit `native` Auto: Untergeordnete Agenten erben das Sitzungsmodell, sofern Sie es nicht ausdrücklich überschreiben. Modellnamen und Aufwandsstufen werden nicht zwischen Plattformen übersetzt.

## Aus dem Quellcode installieren

Erfordert **Node.js ≥22.18** und npm.

```bash
git clone https://github.com/kaluli123123/codebaton.git
cd codebaton
npm ci
npm run build
npm link
```

`npm link` macht `baton` lokal verfügbar. Alternativ können Sie `node /path/to/codebaton/dist/cli/main.js` statt `baton` ausführen.

## Schnellstart: eine Plattform wählen

Sie benötigen **nicht** beide nativen CLIs. CodeBaton kann Dateien erzeugen und Offline-Prüfungen ausführen, bevor eine native Laufzeit installiert ist. Um einen Agenten auszuführen, installieren und authentifizieren Sie die gewählte CLI separat mit einem Konto, das ihre Modelle nutzen kann. CodeBaton installiert keine Laufzeiten und verwaltet keine Authentifizierung.

Führen Sie den gewählten Ablauf im Projekt aus, das Sie konfigurieren möchten. Prüfen Sie die Dry-Run-Ausgabe, bevor Sie Schreibvorgänge bestätigen.

### Codex-Ablauf

Für die native Installation und Authentifizierung folgen Sie der [Codex-CLI-Anleitung](https://developers.openai.com/codex/cli). Claude Code ist nicht erforderlich.

```bash
cd /path/to/your/project
baton init --profile pro --dry-run
baton init --profile pro --yes
baton doctor
# Start the native executor yourself.
codex
```

### Optionaler Claude-Code-Ablauf

Für die native Installation und Authentifizierung folgen Sie dem [Claude-Code-Schnellstart](https://code.claude.com/docs/en/quickstart). Codex ist nicht erforderlich. Die Standardkonfiguration `native` Auto erbt das Sitzungsmodell; sie fordert nicht automatisch mehrere unterschiedliche Modelle an.

```bash
cd /path/to/your/project
baton init --platform claude --dry-run
baton init --platform claude --yes
baton doctor --platform claude
# Start the native executor yourself.
claude
```

Eine erfolgreiche Offline-Doctor-Prüfung prüft Deklarationen und lokale Nachweise, nicht den Kontozugriff oder eine erfolgreiche native Rollenausführung. Das spätere Hinzufügen des anderen Adapters ist optional und wahrt die Eigentumsgrenzen der gewählten Plattform.

### Optionale Diagnose: die passende Plattform wählen

Dies sind optionale Folgebefehle, keine zusätzliche Anforderung, beide CLIs zu installieren.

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

`--yes` bestätigt Schreibvorgänge ohne interaktive Rückfrage. Die Bereinigung erhält bearbeitete Dateien und Dateien ohne Eigentumsnachweis. Ohne `--yes` ist die Standardantwort **Nein**.

## Teilweise Claude-Transkriptzähler

Claude `usage` benötigt ein ausdrücklich angegebenes Projektprotokollverzeichnis mit `--sessions-dir` und liest nur. Es liest nur reguläre JSONL-Dateien auf oberster Ebene, ohne Rekursion, automatische Suche im Home-Verzeichnis oder Konfigurationszugriff. Das `cwd` eines Datensatzes muss exakt dem kanonischen aktuellen Projekt entsprechen und `isSidechain` muss `false` sein: Das sind Metadatenfilter, kein authentifizierter Eigentumsnachweis oder Beweis einer Stammsitzung. Die Abdeckung bleibt immer teilweise; die Parsing-Integrität wird separat gemeldet. Dateiübergreifende Duplikate werden konservativ entfernt; fehlende, ungültige oder widersprüchliche Zähler bleiben unbekannt, nicht null. Ohne akzeptierte Datensätze sind Zähler `null`, nicht Verbrauch null.

Die vier Rohzähler bleiben getrennt: `input_tokens`, `output_tokens`, `cache_creation_input_tokens` und `cache_read_input_tokens`. Es gibt keine abgeleiteten Summen, Kosten, Cache-Berechnungen, Aufwands-/Rollenzuordnung, Kontingentberichte oder Snapshots. Modellbezogene Bezeichnungen erlauben nur eingeschränkte erkennbare Syntax; eigene oder unerkannte Bezeichnungen werden als unbekannt verborgen, nicht als verifizierte Modellidentitäten behandelt. Text und JSON zeigen nur Berichtsmetadaten, niemals rohe Pfade, Sitzungs-/Anfrage-/Nachrichten-IDs oder Inhalte. Der begrenzte Leser lehnt Links und nicht reguläre Dateien ab und begrenzt kumulierte Bytes, Zeilenlänge, Dateien, Identitäten und Modelle; Warnungen bedeuten niemals vollständige Abdeckung. Claude `--since` und ein nicht leeres `CLAUDE_CONFIG_DIR` werden vor Lesezugriffen abgelehnt. Codex-Verbrauch, `--since`, Preise und Snapshots bleiben unverändert.

## Eine Einstellungsdatei, unabhängige Modelle

`.baton/baton.yaml` behält bisherige Codex-Einstellungen auf oberster Ebene und Claude-Einstellungen unter `platforms.claude`:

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

Diese Claude-Aliasse sind **Beispiele**, keine Zusagen zum Kontozugriff oder zu einer unveränderlichen Modellidentität. Die Standardvorlage setzt sie nicht. Führen Sie nach Änderungen an den Einstellungen erneut `init` für die gewählte Plattform aus; direkt bearbeitete Rollendateien bleiben erhalten und werden nicht überschrieben.

Codex schreibt `.codex/agents/*.toml`; Claude schreibt `.claude/agents/*.md`. Ihre Eigentumsfingerabdrücke sind getrennt. Das Hinzufügen einer Plattform kann die gemeinsame YAML-Formatierung vereinheitlichen und dabei bestehende Einstellungen und Kommentare erhalten. Wiederholte Initialisierung lässt vorhandene Einstellungen der gewählten Plattform unverändert.

Globale Pfade, explizite Fixed-Deklarationen und Bereinigungsregeln stehen im [Leitfaden für beide Plattformen](../dual-platform-guide.md).

## Acht Sprachen

README-Einführungen, CLI-Hilfe und häufige benutzerorientierte Hinweise unterstützen:

`en` · `zh-CN` · `zh-TW` · `ja` · `ko` · `de` · `fr` · `es`

```bash
baton --lang ja --help
baton init --platform claude --lang zh-CN --dry-run
CODEBATON_LANG=de baton --help
```

Auswahl: `--lang` → `CODEBATON_LANG` → Englisch. Ungültige explizite Sprachkennungen werden abgelehnt; bei einem nicht unterstützten Umgebungswert wird Englisch verwendet. Bestätigungseingaben bleiben `y`/`yes` mit der standardmäßig ablehnenden Aufforderung `[y/N]`.

**Lokalisierungsgrenze:** Befehle, Konfigurationsschlüssel, Modell-IDs, Pfade, JSON-Ausgabe, erzeugte Agentenanweisungen und detaillierte technische/native Diagnosen bleiben Englisch oder unverändert. Ausführliche technische Leitfäden und Nachweisberichte sind derzeit auf Englisch. Dies bedeutet nicht, dass jede Diagnose übersetzt ist.

## Sicherheit und Grenzen der Nachweise

- CodeBaton erhält Benutzeränderungen, lehnt unsichere Links ab und entfernt nur unveränderte eigene Inhalte. Seine Dateisystem-Schutzmaßnahmen sind **keine** Sandbox gegen böswillige gleichzeitige Umbenennungen.
- Fixed-Prüfungen vergleichen Deklarationen und verfügbare Beobachtungen; aktuelle Fingerabdrücke sind nicht an frühere Ausführungen gebunden. Fehlende Rollen und serverseitiges Routing werden nicht nachgewiesen.
- Lokale Tests mit Codex 0.153.4 zeigten, dass Sandbox-Einstellungen auf Rollenebene keine separaten Berechtigungen für untergeordnete Agenten durchsetzten. Nur-Lese-Anweisungen sind keine Sicherheitsgrenze des Betriebssystems.
- Claudes Hauptmodell und Einstellungen bleiben unberührt. Native Verzeichnisvalidierung und beobachtete Zähler verifizieren kein Rollen-/Modell-/Aufwandsverhalten zur Laufzeit. Claude `doctor` lehnt weiterhin `--fixed`, `--online` und `--sessions-dir` ab; es erfolgen keine Modellaufrufe.
- CodeBaton verwaltet keine Dateien mit Zugangsdaten. Das optionale `doctor --online` ruft die native Codex-Programmdatei auf, die die Umgebung erbt und native Authentifizierung verwenden kann. `BATON_CODEX` wählt diese vertrauenswürdige Programmdatei aus.
- Unbekannte Zähler/Preise bleiben unbekannt, nicht null. Kontingentfenster gelten kontoweit; optionale lokale Preise liefern Schätzungen, keine Rechnungen.

## Manuelle Übergabe und gemeinsame Arbeitsverzeichnisse

Wenn Sie selbst das Werkzeug wechseln möchten, verwenden Sie die [Checkliste zur manuellen Übergabe](../manual-handoff.md) und die [leere Übergabevorlage](../../templates/manual-handoff.md). Sie strukturieren einen überprüfbaren Aufgabenstand; sie migrieren keine Sitzung. CodeBaton füllt die Vorlage nicht aus, validiert sie nicht und setzt sie nicht durch. Der übernehmende Assistent muss den aktuellen Ausgangsstand, relevante Dateien, ausstehende Änderungen und Nachweise erneut prüfen, statt einer Zusammenfassung oder einer früheren „erledigt“-Aussage zu vertrauen.

Verwenden Sie pro Worktree nur eine aktiv schreibende CLI. Stoppen Sie den bisherigen Schreiber und seine laufenden Aufgaben, bevor Sie die Verantwortung übertragen; stimmen Sie diese Übergabe ausdrücklich ab. Für parallele Arbeit mit verschiedenen CLIs verwenden Sie getrennte Worktrees und eine von Menschen geprüfte Integration. Dies sind Arbeitsregeln, keine Sperren oder automatische Isolation. Konfigurationseigentum schützt von CodeBaton erzeugte Dateien, nicht gleichzeitige Änderungen am Anwendungscode. Verlustfreier Kontexterhalt, konfliktfreies paralleles Schreiben, transaktionales Zurückrollen oder automatische Wiederherstellung werden nicht zugesagt.

## Entwicklung und Verifikation

```bash
npm test
npm run build
npm pack --dry-run
```

Tests decken beide Plattformen, Eigentumssicherheit, Sprachverhalten und Protokollauswertung ab. Historische Codex-Gesamtsummen für sechs Rollen stimmten exakt mit dem Referenzskript überein. Siehe [Verifikationsberichte](https://github.com/kaluli123123/codebaton/blob/main/docs/dual-platform-verification.md), [Roadmap](../ROADMAP.md) und [Mitwirken](../../CONTRIBUTING.md).

## Lizenz und Referenzen

[Apache-2.0](../../LICENSE). Siehe [Hinweise zu Drittanbietern](../../THIRD_PARTY_NOTICES.md).

- [codex-astra-luna-orchestrator](https://github.com/donvito/codex-astra-luna-orchestrator): Referenz für Rollenmatrix und Verbrauchsberechnung.
- [Pilot Shell](https://pilot-shell.com/): Referenz für Installation und transparente Berichterstattung; hier werden weder Pilot-Quellcode noch Pilot-Prompts verteilt.

CodeBaton ist unabhängig und wird nicht von diesen Projekten, OpenAI oder Anthropic unterstützt.
