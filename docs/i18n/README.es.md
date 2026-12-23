# CodeBaton

> **Este proyecto se archivó el 2026-12-22 y ya no recibe mantenimiento.** Los problemas conocidos y las alternativas están en el [README en inglés](../../README.md).

**Configuración de roles nativos y comprobación de evidencias para Codex o Claude Code.**

[![CI](https://github.com/kaluli123123/codebaton/actions/workflows/ci.yml/badge.svg)](https://github.com/kaluli123123/codebaton/actions/workflows/ci.yml)
[![License: Apache-2.0](https://img.shields.io/badge/License-Apache--2.0-blue.svg)](../../LICENSE)
[![Node.js](https://img.shields.io/badge/Node.js-%3E%3D22.18-green.svg)](../../package.json)

[English](../../README.md) · [简体中文](README.zh-CN.md) · [繁體中文](README.zh-TW.md) · [日本語](README.ja.md) · [한국어](README.ko.md) · [Deutsch](README.de.md) · [Français](README.fr.md) · Español

CodeBaton genera configuraciones de roles nativas para **Codex** y **Claude Code**. Asigna declaraciones de modelos propias a la exploración, la implementación, las pruebas y la revisión. Protege los cambios locales y distingue lo configurado de lo que realmente muestran las pruebas de ejecución.

Es una CLI local, no otro entorno de ejecución de agentes: sin proxy de modelos, planificador personalizado ni panel en la nube. Sigues ejecutando `codex` o `claude` por tu cuenta. **CodeBaton no transfiere sesiones ni historiales de conversación entre Claude Code y Codex, no cambia automáticamente de ejecutor ni recupera tareas interrumpidas.**

> **Proyecto en fase inicial.** Se puede instalar desde el código fuente; el paquete no está publicado en npm. Claude Code admite configuración y comprobaciones sin conexión y contadores parciales observados en transcripciones, sin verificar el enrutamiento de modelos en ejecución.

La evidencia es específica de cada versión. La insignia CI no valida cambios locales sin publicar ni la compatibilidad con las CLI nativas. Consulta la [matriz fechada de evidencia y compatibilidad](../evidence-and-compatibility.md); los recuentos de pruebas locales no son métricas de fiabilidad en producción ni de conservación del contexto.

## Por qué CodeBaton

- **Conserva tu flujo de trabajo nativo.** Genera archivos de roles y luego ejecuta `codex` o `claude` por tu cuenta. CodeBaton no añade un planificador ni un proxy de modelos.
- **Previsualiza los cambios y conserva las modificaciones locales.** Las actualizaciones y la limpieza tienen en cuenta la propiedad y protegen el contenido de configuración editado o de propiedad no reconocida. Estas comprobaciones no son bloqueos del espacio de trabajo ni transacciones.
- **Separa la intención de la evidencia.** Comprueba por separado la intención configurada, las declaraciones nativas y las observaciones disponibles. El consumo desconocido sigue siendo desconocido, no cero; los contadores parciales de Claude no demuestran el enrutamiento de modelos en ejecución.
- **Adopta una plataforma a la vez.** Genera y comprueba configuraciones sin conexión sin instalar ambas CLI nativas. La ayuda y los avisos comunes admiten ocho idiomas, pero no todos los diagnósticos técnicos.
- **Inspecciona y adapta la herramienta.** CodeBaton usa Apache-2.0, que permite la inspección, modificación y redistribución según sus condiciones. Esto no concede acceso a los modelos nativos ni hace que su uso sea gratuito.

### Cuándo conviene otro enfoque

Para unos pocos roles fijos, una configuración nativa escrita a mano puede bastar. Si necesitas ejecución y recuperación automáticas de tareas, cambio de proveedor, una interfaz gráfica o un análisis de consumo detallado y especializado, considera herramientas diseñadas para esas necesidades. CodeBaton se centra en la configuración de roles y las comprobaciones acotadas de evidencia, no en un entorno completo de ejecución ni en un sistema contable.

## Qué funciona

| Capacidad | Codex | Claude Code |
|---|---|---|
| Archivos de roles nativos y Skill de delegación | Sí | Sí |
| Configuración sin conexión y comprobaciones de propiedad | Sí | Sí |
| Actualizaciones seguras y limpieza de la plataforma seleccionada | Sí | Sí |
| Comparación de modelos/esfuerzo observados en registros | Sí, con límites de evidencia | No implementado |
| Consumo local de tokens y estimaciones de costes opcionales | Sí | Solo contadores parciales observados; sin estimaciones |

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

## Inicio rápido: elige una plataforma

**No** necesitas ambas CLI nativas. CodeBaton puede generar archivos y realizar comprobaciones sin conexión antes de instalar un entorno de ejecución nativo. Para ejecutar un agente, instala por separado la CLI elegida y autentícate con una cuenta que pueda usar sus modelos. CodeBaton no instala entornos de ejecución ni gestiona la autenticación.

Sigue la ruta elegida desde el proyecto que quieras configurar. Revisa la salida del dry-run antes de confirmar las escrituras.

### Ruta de Codex

Para la instalación nativa y la autenticación, sigue las [instrucciones de la CLI de Codex](https://developers.openai.com/codex/cli). No se requiere Claude Code.

```bash
cd /path/to/your/project
baton init --profile pro --dry-run
baton init --profile pro --yes
baton doctor
# Start the native executor yourself.
codex
```

### Ruta opcional de Claude Code

Para la instalación nativa y la autenticación, sigue el [inicio rápido de Claude Code](https://code.claude.com/docs/en/quickstart). No se requiere Codex. La configuración inicial `native` Auto hereda el modelo de la sesión; no solicita automáticamente varios modelos diferentes.

```bash
cd /path/to/your/project
baton init --platform claude --dry-run
baton init --platform claude --yes
baton doctor --platform claude
# Start the native executor yourself.
claude
```

El éxito de doctor sin conexión comprueba declaraciones y evidencias locales, no el acceso de la cuenta ni la ejecución correcta de roles nativos. Añadir el otro adaptador más adelante es opcional y conserva los límites de propiedad de la plataforma seleccionada.

### Diagnósticos opcionales: elige la plataforma correspondiente

Estos comandos posteriores son opcionales; no son otro requisito para instalar ambas CLI.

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

`--yes` confirma las escrituras sin una pregunta interactiva. La limpieza conserva los archivos editados y los de propiedad no reconocida. Sin `--yes`, las confirmaciones usan **No** como respuesta predeterminada.

## Contadores parciales de transcripciones Claude

Claude `usage` requiere un directorio de registros de proyecto explícito mediante `--sessions-dir` y es de solo lectura. Solo lee archivos JSONL regulares del primer nivel, sin recursión, búsqueda automática en el directorio personal ni lectura de configuración. El `cwd` del registro debe coincidir exactamente con la ruta canónica del proyecto actual e `isSidechain` debe ser `false`: son filtros de metadatos, no propiedad autenticada ni prueba de una sesión raíz. La cobertura siempre es parcial; la integridad del análisis se informa por separado. Los duplicados entre archivos se eliminan de forma conservadora; los contadores ausentes, inválidos o contradictorios siguen siendo desconocidos, no cero. Sin registros aceptados, los contadores son `null`, no consumo cero.

Los cuatro contadores brutos permanecen separados: `input_tokens`, `output_tokens`, `cache_creation_input_tokens` y `cache_read_input_tokens`. No hay totales derivados, costes, cálculos de caché, atribución de esfuerzo/rol, informes de cuota ni instantáneas. Las etiquetas por modelo solo permiten una sintaxis reconocible restringida; las etiquetas personalizadas o no reconocidas se ocultan como desconocidas, sin verificar la identidad real del modelo. El texto y JSON solo muestran metadatos del informe, nunca rutas originales, ID de sesión/solicitud/mensaje ni contenido. El lector acotado rechaza enlaces y archivos no regulares y limita bytes acumulados, longitud de línea, archivos, identidades y modelos; las advertencias nunca implican cobertura completa. Claude `--since` y un `CLAUDE_CONFIG_DIR` no vacío se rechazan antes de leer. El consumo de Codex, `--since`, los precios y las instantáneas no cambian.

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
- El modelo principal y los ajustes de Claude no se modifican. La validación de directorios nativos y los contadores observados no verifican roles, modelos ni esfuerzo en ejecución. Claude `doctor` sigue rechazando `--fixed`, `--online` y `--sessions-dir`; no se hacen llamadas a modelos.
- CodeBaton no gestiona archivos de credenciales. El comando opcional `doctor --online` invoca el ejecutable nativo de Codex, que hereda el entorno y puede usar la autenticación nativa. `BATON_CODEX` selecciona ese ejecutable de confianza.
- Los contadores y precios desconocidos siguen siendo desconocidos, no cero. Las ventanas de cuota abarcan toda la cuenta; los precios locales opcionales generan estimaciones, no facturas.

## Traspaso manual y espacios de trabajo compartidos

Si decides cambiar de herramienta por tu cuenta, usa la [lista de comprobación del traspaso manual](../manual-handoff.md) y la [plantilla vacía de traspaso](../../templates/manual-handoff.md). Organizan un estado de tarea que se puede revisar; no migran una sesión. CodeBaton no rellena ni valida el documento, ni exige su cumplimiento. El asistente receptor debe volver a comprobar el estado base actual, los archivos relevantes, los cambios pendientes y las evidencias, en lugar de confiar en un resumen o en una afirmación anterior de «terminado».

Usa una sola CLI activa en escritura por worktree. Detén la herramienta anterior y sus tareas en curso antes de transferir la responsabilidad; coordina explícitamente ese traspaso. Para trabajar en paralelo con distintas CLI, usa worktrees separados y una integración revisada por una persona. Son reglas de trabajo, no bloqueos ni aislamiento automático. La propiedad de configuración protege los archivos generados por CodeBaton, no los cambios simultáneos en el código de la aplicación. No se promete conservación del contexto sin pérdidas, escritura paralela sin conflictos, reversión transaccional ni recuperación automática.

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
