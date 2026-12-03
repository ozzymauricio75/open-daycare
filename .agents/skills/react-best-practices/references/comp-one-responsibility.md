---
title: Un componente, una responsabilidad
impact: CRÍTICO
impactDescription: Reduce acoplo, facilita pruebas y reutilización
tags: components, design, single-responsibility, props
---

## Un componente debe hacer una sola cosa y tener una sola razón para cambiar

Evita componentes "cajón de sastre" que manejan fetch, validación, estado de UI y renderizado todo junto. Separa la lógica de presentación de la lógica de datos.

**Incorrecto (componente con múltiples responsabilidades):**

```tsx
export default function ChildProfile({ childId }) {
  const [child, setChild] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useError(null);

  useEffect(() => {
    fetchChild(childId).then(setChild).finally(() => setLoading(false));
  }, [childId]);

  if (loading) return <Spinner />;
  if (error) return <Alert>{error.message}</Alert>;

  return (
    <div>
      <h1>{child.name}</h1>
      <img src={child.avatar} alt={child.name} />
      <form onSubmit={handleUpdate}> {/* validación y submit mezclados */} </form>
    </div>
  );
}
```

**Correcto (separación de responsabilidades):**

```tsx
// Presentational — solo renderiza props recibidas
export function ChildCard({ child }) {
  return (
    <div>
      <h1>{child.name}</h1>
      <img src={child.avatar} alt={child.name} />
    </div>
  );
}

// Data/fetch — vive en un Server Component o action
export default async function ChildProfile({ childId }: { childId: string }) {
  const child = await getChild(childId);
  return <ChildCard child={child} />;
}
```

**Por qué importa:** Un componente con una sola responsabilidad es más fácil de probar, mantener y reutilizar. Los Server Components de Next.js 16 fomentan este patrón al separar lectura de datos (servidor) de interactividad (cliente).

Casos límite: Es aceptable que un componente pequeño maneje su propio estado local de UI (ej. un `open` de menú desplegable), siempre que no mezcle lógica de negocio.

Reference: [React Docs — Thinking in React](https://react.dev/learn/thinking-in-react)
