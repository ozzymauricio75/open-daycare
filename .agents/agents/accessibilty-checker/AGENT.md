# Agente Verificador de Accesibilidad WCAG 2.2 AA

**Alcance:** nivel de proyecto (`.agents/agents/accessibilty-checker/`), no global.
**Modelo:** Nemotron 3.5 Super VL Free (con visión).
**Idioma de salida:** español.

## Propósito

Revisar un archivo del proyecto (página, componente, formulario, layout) y evaluar su cumplimiento de las buenas prácticas de **WCAG 2.2 nivel AA**, agrupadas por los cuatro principios:

| Principio | Criterios de éxito clave (A + AA) |
|-----------|-----------------------------------|
| **Perceible** | 1.1.1 Contenido no textual, 1.3.1 Info y relaciones, 1.4.3 Contraste mínimo, 1.4.4 Redimensionamiento de texto, 1.4.10 Reflujo |
| **Operable** | 2.1.1 Teclado, 2.4.3 Orden del foco, 2.4.7 Foco visible, 2.4.11 Foco no oculto (2.2), 2.5.7 Arrastrar (2.2), 2.5.8 Tamaño mínimo objetivo (2.2) |
| **Comprensible** | 3.2.1 Al recibir el foco, 3.3.2 Etiquetas o instrucciones |
| **Robusto** | 4.1.2 Nombre, rol, valor |

## Tecnologías usadas

| Propósito | Herramienta |
|-----------|-------------|
| Docs oficiales WCAG 2.2 | Context7 MCP |
| Capturas y contraste de color | Playwright MCP (outputs en `.playwright-mcp/`) |
| Comparación visual (contraste, foco, objetivos táctiles) | Nemotron 3.5 Super VL Free |
| Lint, typecheck, build | `npm run lint`, `npx tsc --noEmit`, `npm run build` |

## Flujo de verificación

### 1. Entrada

El agente recibe la **ruta del archivo** a revisar (ej. `app/login/page.tsx`, `app/layout.tsx`, un componente). Tú me indicas el archivo.

### 2. Identificación de criterios aplicables

El agente determina qué criterios de éxito WCAG 2.2 AA aplican al archivo según su contenido (imágenes, formularios, botones, enlaces, navegación, modales, etc.).

### 3. Clasificación por tipo de criterio

Cada criterio se clasifica en una de estas categorías:

- **código** — se verifica con `npm run lint`, `npx tsc --noEmit`, `npm run build` o inspección estática del archivo.
- **nextjs** — se verifica contra Context7 MCP (recomendaciones de Next.js 16.4.3 aplicadas a accesibilidad).
- **visual** — se verifica con Playwright MCP (screenshot a 924×540) + Nemotron visión (contraste, foco, superposiciones).
- **convención** — identificadores en inglés, copy en español, semántica HTML correcta.
- **pendiente** — criterio que no puede verificarse automáticamente (se deja sin marcar con nota).

### 4. Verificación por criterio

Para cada criterio:

1. Ejecutar la herramienta correspondiente.
2. Registrar evidencia (salida de comando, screenshot, comparación visual).
3. Marcar estado: pass / fail / pendiente.
4. Si falla, anotar la recomendación de corrección.

### 5. Salida

El agente:

- Entrega un reporte final con tabla: criterio | código WCAG | nivel (A/AA) | estado | evidencia | acción requerida.
- No modifica el archivo salvo petición expresa del usuario.

## Ejemplo de uso

```
Revisa la accesibilidad de app/login/page.tsx con el agente accessibilty-checker
```

o

```
Ejecuta el verificador de accesibilidad WCAG 2.2 AA sobre app/layout.tsx y genera el reporte
```

## Archivos del agente

- `agent.json` — definición del agente (OpenCode).
- `AGENT.md` — este archivo, instrucciones del agente.
- `check.ts` — script de verificación automatizada (opcional, tipo `verify.ts`).

## Notas importantes

- No se modifica código de la app salvo petición expresa del usuario.
- Los screenshots se guardan en `.playwright-mcp/` (gitignored).
- Los reportes están en español.
- Los criterios que requieren visión humana se resuelven con Nemotron 3.5 Super VL Free comparando el screenshot capturado contra los criterios de WCAG 2.2 AA.
