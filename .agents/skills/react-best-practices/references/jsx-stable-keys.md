---
title: Keys estables y predecibles en listas JSX
impact: MEDIO
impactDescription: Evita re-renders y pérdida de estado de lista al reordenar
tags: jsx, keys, lists, rendering
---

## Usa keys estables, únicas y predecibles en listas; nunca uses el índice como key si la lista puede reordenarse

Usar el índice como key causa que React reutilice DOM incorrectamente cuando la lista se reordena o filtra, perdiendo estado de entradas o animaciones.

**Incorrecto (índice como key):**

```tsx
{items.map((item, index) => (
  <TodoItem key={index} item={item} />
))}
```

**Correcto (id estable):**

```tsx
{items.map((item) => (
  <TodoItem key={item.id} item={item} />
))}
```

## No defines componentes dentro de otros componentes ni funciones inline nuevas en cada render cuando se pasan a hijos memoizados

Definir un componente dentro de otro lo recrea en cada render, perdiendo el estado y las optimizaciones de `React.memo`.

**Incorrecto (componente anidado):**

```tsx
function Page() {
  function Inner() { return <div>...</div>; } // nuevo cada render de Page
  return <Inner />;
}
```

**Correcto (componente fuera, funciones estables):**

```tsx
function Inner() { return <div>...</div>; }

function Page() {
  return <Inner />;
}
```

Cuando pases callbacks a hijos memoizados, envuélvelos en `useCallback` o nómbralos como funciones del módulo para mantener referencia estable.

Reference: [React Docs — Lists and Keys](https://react.dev/learn/rendering-lists), [React Docs — useCallback](https://react.dev/reference/react/useCallback)
