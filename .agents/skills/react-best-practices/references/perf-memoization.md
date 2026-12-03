---
title: Memoiza solo cuando evite re-renders costosos
impact: MEDIO
impactDescription: Evita memoización prematura que añade complejidad sin beneficio
tags: useMemo, useCallback, React.memo, performance
---

## No envuelvas todo en useMemo/useCallback/React.memo por defecto

La memoización tiene coste (memoria y comparaciones). Úsala solo cuando pase props a componentes memoizados o cuando el cálculo sea costoso y la entrada cambie poco.

**Incorrecto (memoización prematura sin beneficio):**

```tsx
const label = useMemo(() => 'Hola', []); // constante, no necesita memo
const handleClick = useCallback(() => {
  setCount(c => c + 1);
}, []); // estable, no se pasa a hijo memoizado
```

**Correcto (memoización con propósito):**

```tsx
const requirements = useMemo(() => computeRequirements(product), [product]);
const handleSubmit = useCallback((details) => {
  post('/buy', { productId, referrer, details });
}, [productId, referrer]);

return <ShippingForm requirements={requirements} onSubmit={handleSubmit} />;
```

**Correcto (React.memo en hijo que recibe objetos/funciones):**

```tsx
const ShippingForm = React.memo(function ShippingForm({ requirements, onSubmit }) {
  return <form onSubmit={onSubmit}>{/* ... */}</form>;
});
```

Reference: [React Docs — useMemo](https://react.dev/reference/react/useMemo), [React Docs — useCallback](https://react.dev/reference/react/useCallback), [React Docs — React.memo](https://react.dev/reference/react/memo)
