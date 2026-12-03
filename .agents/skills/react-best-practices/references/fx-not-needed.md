---
title: No uses useEffect para lo que no necesita sincronización externa
impact: ALTO-MEDIO
impactDescription: Reduce renders innecesarios y código frágil
tags: useeffect, effects, synchronization, side-effects
---

## useEffect es para sincronizar con sistemas externos, no para transformar datos o derivar estado

Muchos usos de `useEffect` pueden reemplazarse por cálculo durante el render o por eventos de usuario.

**Incorrecto (useEffect para derivar estado):**

```tsx
function Search({ query }) {
  const [results, setResults] = useState([]);
  useEffect(() => {
    setResults(filterItems(items, query)); // se puede calcular al render
  }, [query]);
  return <List items={results} />;
}
```

**Correcto (calcular al render):**

```tsx
function Search({ query }) {
  const results = filterItems(items, query);
  return <List items={results} />;
}
```

**Incorrecto (useEffect para sincronizar estado con props — "espejo" frágil):**

```tsx
function Child({ initialValue }) {
  const [value, setValue] = useState(initialValue);
  useEffect(() => {
    setValue(initialValue); // se desincroniza fácilmente
  }, [initialValue]);
  return <input value={value} onChange={e => setValue(e.target.value)} />;
}
```

**Correcto (controlado o clave de reinicio):**

```tsx
// Opción A: controlado por el padre
function Child({ value, onChange }) {
  return <input value={value} onChange={onChange} />;
}

// Opción B: reiniciar cuando cambie la clave
function Child({ initialValue }) {
  return <input defaultValue={initialValue} key={initialValue} />;
}
```

**Cuándo sí usar useEffect:**
- Suscribirse a un sistema externo (WebSocket, `addEventListener`, `setInterval`).
- Enviar datos a una red externa (analytics) tras un evento.
- Controlar un componente no-React (foco, canvas, integraciones de DOM).

Siempre declara todas las dependencias reactivas (props, estado, variables del cuerpo del componente) en el array de dependencias, y devuelve una función de limpieza cuando corresponda.

**Correcto (efecto válido con limpieza):**

```tsx
useEffect(() => {
  const channel = supabase.channel('presence').subscribe();
  return () => channel.unsubscribe();
}, [channelId]);
```

Reference: [React Docs — You Might Not Need an Effect](https://react.dev/learn/you-might-not-need-an-effect), [React Docs — useEffect](https://react.dev/reference/react/useEffect)
