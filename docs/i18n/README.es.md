# CodeBaton

**Pasa el testigo entre modelos, dentro de un solo agente de programación.**

[![CI](https://github.com/kaluli123123/codebaton/actions/workflows/ci.yml/badge.svg)](https://github.com/kaluli123123/codebaton/actions/workflows/ci.yml)
[![License: Apache-2.0](https://img.shields.io/badge/License-Apache--2.0-blue.svg)](../../LICENSE)
[![Node.js](https://img.shields.io/badge/Node.js-%3E%3D22.18-green.svg)](../../package.json)

[English](../../README.md) · [简体中文](README.zh-CN.md) · [繁體中文](README.zh-TW.md) · [日本語](README.ja.md) · [한국어](README.ko.md) · [Deutsch](README.de.md) · [Français](README.fr.md) · Español

CodeBaton genera configuraciones de roles nativas para **Codex** y **Claude Code**. Asigna declaraciones de modelos propias a la exploración, la implementación, las pruebas y la revisión. Protege los cambios locales y distingue lo configurado de lo que realmente muestran las pruebas de ejecución.

Es una CLI local, no otro entorno de ejecución de agentes: sin proxy de modelos, planificador personalizado ni panel en la nube. Sigues ejecutando `codex` o `claude` por tu cuenta.

> **Proyecto en fase inicial.** Se puede instalar desde el código fuente; el paquete no está publicado en npm. La compatibilidad con Claude Code cubre la configuración y las comprobaciones sin conexión, no el enrutamiento de modelos verificado en ejecución.

## Qué funciona

| Capacidad | Codex | Claude Code |
|---|---|---|
| Archivos de roles nativos y Skill de delegación | Sí | Sí |
| Configuración sin conexión y comprobaciones de propiedad | Sí | Sí |
| Actualizaciones seguras y limpieza de la plataforma seleccionada | Sí | Sí |
| Comparación de modelos/esfuerzo observados en registros | Sí, con límites de evidencia | No implementado |
| Consumo local de tokens y estimaciones de costes opcionales | Sí | No implementado |

Los cinco roles hijos son `explorer`, `researcher`, `worker`, `tester` y `reviewer`. Codex usa el perfil `pro`. Claude empieza con `native` Auto: los agentes hijos heredan el modelo de la sesión salvo que lo anules explícitamente. No se traducen nombres de modelos ni niveles de esfuerzo entre plataformas.

## Instalar desde el código fuente

Requiere **Node.js ≥22.18** y npm.

```bash
git clone https://github.com/kaluli123123/codebaton.git
cd codebaton
npm ci
npm run build
npm link
```

`npm link` hace que `baton` esté disponible localmente. También puedes ejecutar `node /path/to/codebaton/dist/cli/main.js` en lugar de `baton`.

## Inicio rápido

Ejecuta estos comandos desde el proyecto que quieras configurar:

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

Después, examina la evidencia de Codex disponible o previsualiza la limpieza:

```bash
baton doctor --fixed
baton usage --since 2026-09-14
baton clean --platform claude --dry-run
```

`--yes` confirma las escrituras sin una pregunta interactiva. La limpieza conserva los archivos editados y los de propiedad no reconocida. Sin `--yes`, las confirmaciones usan **No** como respuesta predeterminada.

## Un archivo de ajustes, modelos independientes

`.baton/baton.yaml` conserva los ajustes anteriores de Codex en el nivel superior y los de Claude bajo `platforms.claude`:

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

Estos alias de Claude son **ejemplos**, no promesas de acceso con tu cuenta ni de identidad inmutable del modelo. La configuración inicial predeterminada no los establece. Vuelve a ejecutar `init` para la plataforma seleccionada después de editar los ajustes; los archivos de roles editados directamente se conservan en vez de sobrescribirse.

Codex escribe `.codex/agents/*.toml`; Claude escribe `.claude/agents/*.md`. Sus huellas de propiedad están separadas. Añadir una plataforma puede normalizar el formato del YAML compartido sin perder los ajustes ni los comentarios existentes. Repetir la inicialización no cambia los ajustes existentes de la plataforma seleccionada.

Consulta la [guía de las dos plataformas](../dual-platform-guide.md) para conocer las rutas globales, las declaraciones Fixed explícitas y las reglas de limpieza.

## Ocho idiomas

Las introducciones README, la ayuda de la CLI y los avisos comunes para usuarios admiten:

`en` · `zh-CN` · `zh-TW` · `ja` · `ko` · `de` · `fr` · `es`

```bash
baton --lang ja --help
baton init --platform claude --lang zh-CN --dry-run
CODEBATON_LANG=de baton --help
```

Selección: `--lang` → `CODEBATON_LANG` → inglés. Se rechazan las etiquetas explícitas no válidas; un valor de entorno no admitido hace que se use el inglés. La confirmación sigue siendo `y`/`yes`, con la pregunta `[y/N]` negativa por defecto.

**Límites de la localización:** los comandos, las claves de configuración, los ID de modelos, las rutas, la salida JSON, las instrucciones de agentes generadas y los diagnósticos técnicos/nativos detallados siguen en inglés o sin cambios. Las guías técnicas detalladas y los informes de evidencia están actualmente en inglés. Esto no significa que todos los diagnósticos estén traducidos.

## Seguridad y límites de la evidencia

- CodeBaton conserva los cambios del usuario, rechaza enlaces inseguros y elimina solo el contenido propio sin modificar. Sus protecciones del sistema de archivos **no** son un entorno aislado contra cambios de nombre concurrentes maliciosos.
- Las comprobaciones Fixed comparan las declaraciones y las observaciones disponibles; las huellas actuales no están vinculadas a ejecuciones anteriores. No se demuestran los roles ausentes ni el enrutamiento del servidor.
- Las pruebas locales con Codex 0.153.4 mostraron que los ajustes de aislamiento por rol no imponían permisos independientes a los agentes hijos. Las instrucciones de solo lectura no son una barrera de seguridad del sistema operativo.
- El modelo y los ajustes principales de Claude no se modifican. La validación de directorios nativos no demuestra el comportamiento real de roles, modelos o niveles de esfuerzo. Las solicitudes de ejecución de Claude `--fixed`, `--online` y `usage` se rechazan explícitamente.
- CodeBaton no gestiona archivos de credenciales. El comando opcional `doctor --online` invoca el ejecutable nativo de Codex, que hereda el entorno y puede usar la autenticación nativa. `BATON_CODEX` selecciona ese ejecutable de confianza.
- Los contadores y precios desconocidos siguen siendo desconocidos, no cero. Las ventanas de cuota abarcan toda la cuenta; los precios locales opcionales generan estimaciones, no facturas.

## Desarrollo y verificación

```bash
npm test
npm run build
npm pack --dry-run
```

Las pruebas cubren ambas plataformas, la seguridad de propiedad, el comportamiento de los idiomas y el análisis de registros. Los totales históricos de los seis roles de Codex coincidieron exactamente con el script de referencia. Consulta los [informes de verificación](https://github.com/kaluli123123/codebaton/blob/main/docs/dual-platform-verification.md), la [hoja de ruta](../ROADMAP.md) y la [guía de contribución](../../CONTRIBUTING.md).

## Licencia y referencias

[Apache-2.0](../../LICENSE). Consulta los [avisos de terceros](../../THIRD_PARTY_NOTICES.md).

- [codex-astra-luna-orchestrator](https://github.com/donvito/codex-astra-luna-orchestrator): referencia para la matriz de roles y el cálculo del consumo.
- [Pilot Shell](https://pilot-shell.com/): referencia para la instalación y la transparencia de los informes; aquí no se distribuyen código fuente ni prompts de Pilot.

CodeBaton es independiente y no cuenta con el respaldo de estos proyectos, OpenAI ni Anthropic.
