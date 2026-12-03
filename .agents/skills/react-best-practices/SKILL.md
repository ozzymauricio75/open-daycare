---
name: react-best-practices
description: "React best practices for React 19 and Next.js 16 App Router. Load this skill BEFORE writing or changing any component, hook, route, or UI file. Covers component design, hooks, effects, state, performance (memoization), JSX patterns, and Next.js App Router directives ('use client' / 'use server' / PPR / use cache). Each rule includes an incorrect vs. correct example and a reference to the official React documentation verified via Context7."
license: MIT
metadata:
  author: open-daycare
  version: "1.0.0"
  organization: Open Daycare
  date: December 2026
  abstract: Comprehensive React best practices guide for React 19 and Next.js 16 App Router. Contains rules across categories prioritized by impact, with incorrect vs. correct code examples and references to the official React documentation.
---

# React Best Practices

Guía de mejores prácticas de React para **React 19** y **Next.js 16 (App Router)**. Contiene reglas organizadas por categoría, priorizadas por impacto, con ejemplos incorrectos vs. correctos y referencias a la documentación oficial de React (verificada vía Context7).

## Cuándo aplicar

Consulta estas directrices cuando:
- Escribas o modifiques componentes de React (Server o Client)
- Crees o edites Hooks personalizados
- Uses `useEffect` u otros efectos secundarios
- Diseñes estado, formularios o acciones en React 19
- Optimices renders con `useMemo`, `useCallback`, `React.memo`
- Trabajes con directivas de Next.js App Router (`'use client'`, `'use server'`, PPR, `use cache`)
- Revistas archivos de UI que te hayan sido indicados

## Categorías de reglas por prioridad

| Prioridad | Categoría | Impacto | Prefijo |
|-----------|-----------|---------|---------|
| 1 | Directivas de App Router (`'use client'` / `'use server'` / PPR) | CRÍTICO | `directive-` |
| 2 | Diseño de componentes | CRÍTICO | `comp-` |
| 3 | Hooks y lógica reutilizable | CRÍTICO | `hook-` |
| 4 | Efectos y sincronización (`useEffect`) | ALTO-MEDIO | `fx-` |
| 5 | Gestión de estado | ALTO | `state-` |
| 6 | Rendimiento y memoización | MEDIO | `perf-` |
| 7 | Patrones JSX y renderizado | MEDIO | `jsx-` |

## Cómo usar

Lee los archivos de regla individuales para explicaciones detalladas y ejemplos de código:

```
references/_sections.md
references/comp-one-responsibility.md
references/hook-rules.md
references/fx-not-needed.md
references/perf-memoization.md
references/directive-app-router.md
```

Cada archivo de regla contiene:
- Breve explicación del problema y por qué importa
- Ejemplo incorrecto con explicación
- Ejemplo correcto con explicación
- Casos límite o compensaciones (cuando aplica)
- Referencia a la documentación oficial de React

## Referencias

- https://react.dev/
- https://react.dev/reference/react
- https://react.dev/learn
- https://nextjs.org/docs/app/building-your-application/routing (App Router, Next.js 16)
