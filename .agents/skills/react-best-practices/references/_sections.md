# Section Definitions

Este archivo define las categorías de reglas de mejores prácticas de React. Las reglas se asignan automáticamente a las secciones según el prefijo de su nombre de archivo.

Toma los ejemplos a continuación como demostrativos. Reemplaza cada sección con las categorías reales de mejores prácticas de React.

---

## 1. Directivas de App Router (directive)
**Impacto:** CRÍTICO  
**Descripción:** Uso correcto de `'use client'`, `'use server'`, PPR (`use cache`) y el modelo de rendering dinámico por defecto de Next.js 16. Crítico para evitar fugas de estado del servidor al cliente y errores de serialización.

## 2. Diseño de componentes (comp)
**Impacto:** CRÍTICO  
**Descripción:** Un componente, una responsabilidad; props tipadas; composición sobre herencia; evitar props de tipo "cajón de sastre".

## 3. Hooks y lógica reutilizable (hook)
**Impacto:** CRÍTICO  
**Descripción:** Reglas de los Hooks (llamar al nivel superior, solo desde componentes/Hooks), Hooks personalizados, extraer lógica no reactiva fuera del render.

## 4. Efectos y sincronización (fx)
**Impacto:** ALTO-MEDIO  
**Descripción:** `useEffect` solo para sincronizar con sistemas externos; "You Might Not Need an Effect"; dependencias correctas y funciones de limpieza.

## 5. Gestión de estado (state)
**Impacto:** ALTO  
**Descripción:** Estado en el lugar más bajo necesario; levantar estado con cuidado; acciones y formularios de React 19 (`useActionState`, `useFormStatus`); evitar estado duplicado/sincronizado.

## 6. Rendimiento y memoización (perf)
**Impacto:** MEDIO  
**Descripción:** `useMemo`, `useCallback`, `React.memo` solo cuando evitan re-renders costosos; evitar memoización prematura; estabilidad de referencias en props.

## 7. Patrones JSX y renderizado (jsx)
**Impacto:** MEDIO  
**Descripción:** Keys estables y predecibles; evitar funciones anidadas inline en JSX cuando se pasan a hijos memoizados; condicionales y listas claras.
