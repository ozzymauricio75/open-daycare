---
title: Respeta las reglas de los Hooks y extrae lógica en Hooks personalizados
impact: CRÍTICO
impactDescription: Evita errores de render y lógica duplicada entre componentes
tags: hooks, rules, custom-hooks, react
---

## Llama a los Hooks solo al nivel superior de componentes o Hooks personalizados

No llames a Hooks dentro de bucles, condiciones o funciones anidadas. React depende del orden de llamada para asociar estado con el Hook correcto.

**Incorrecto (Hook dentro de condición):**

```tsx
function Profile({ user }) {
  if (user) {
    const [isFollowing, setIsFollowing] = useState(false); // viola la regla
  }
  return <div>{user.name}</div>;
}
```

**Correcto (Hooks siempre al nivel superior):**

```tsx
function Profile({ user }) {
  const [isFollowing, setIsFollowing] = useState(false);
  if (!user) return null;
  return <div>{user.name}</div>;
}
```

**Por qué importa:** Romper esta regla provoca bugs difíciles de detectar y fallos silenciosos en el orden de los efectos y estado.

Extrae lógica repetida en Hooks personalizados (`use*`). No repitas lógica de efectos o estado en varios componentes.

**Incorrecto (lógica duplicada):**

```tsx
function WindowSize() {
  const [size, setSize] = useState({ w: 0, h: 0 });
  useEffect(() => {
    const onResize = () => setSize({ w: window.innerWidth, h: window.innerHeight });
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);
  return <span>{size.w}x{size.h}</span>;
}
```

**Correcto (Hook personalizado):**

```tsx
function useWindowSize() {
  const [size, setSize] = useState({ w: 0, h: 0 });
  useEffect(() => {
    const onResize = () => setSize({ w: window.innerWidth, h: window.innerHeight });
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);
  return size;
}

function WindowSize() {
  const size = useWindowSize();
  return <span>{size.w}x{size.h}</span>;
}
```

Reference: [React Docs — Rules of Hooks](https://react.dev/learn/rules-of-hooks), [React Docs — Custom Hooks](https://react.dev/learn/reusing-logic-with-custom-hooks)
