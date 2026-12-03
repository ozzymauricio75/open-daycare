---
title: Estado en el lugar más bajo y levantar con cuidado
impact: ALTO
impactDescription: Evita estado duplicado y sincronizaciones frágiles entre componentes
tags: state, lifting-state, forms, react-19
---

## Mantén el estado en el componente más bajo que lo necesite

No subas estado al ancestro común más cercano solo "por si acaso". Cuanto más cerca del punto de uso, más fácil de razonar y probar.

**Incorrecto (estado subido innecesariamente):**

```tsx
export default function App() {
  const [menuOpen, setMenuOpen] = useState(false); // solo lo usa NavMenu
  return (
    <NavMenu open={menuOpen} onToggle={setMenuOpen} />
    <Content />
  );
}
```

**Correcto (estado donde se usa):**

```tsx
export default function App() {
  return (
    <NavMenu />
    <Content />
  );
}

function NavMenu() {
  const [open, setOpen] = useState(false);
  return <button onClick={() => setOpen(!open)}>...</button>;
}
```

## Para formularios de React 19, usa useActionState y useFormStatus en lugar de gestionar pending/error manualmente

React 19 introduce acciones y el manejo integrado de estado de envío. Evita usar `useState` para `isSubmitting` o `error` de formularios cuando puedas usar las APIs nativas.

**Incorrecto (estado manual de envío):**

```tsx
'use client';

function Signup() {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState(null);

  async function handleSubmit(e) {
    e.preventDefault();
    setPending(true);
    try {
      await signup(e.target.elements.email.value);
    } catch (err) {
      setError(err.message);
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <input name="email" />
      <button disabled={pending}>{pending ? 'Enviando…' : 'Enviar'}</button>
      {error && <p>{error}</p>}
    </form>
  );
}
```

**Correcto (useActionState + useFormStatus):**

```tsx
// actions/signup.ts
'use server';
export async function signup(prevState, formData) {
  const email = formData.get('email');
  // ... validación y DB
  return { error: null }; // o { error: '...' }
}
```

```tsx
// components/Signup.tsx
'use client';

import { useActionState } from 'react';
import { useFormStatus } from 'react-dom';
import { signup } from '@/actions/signup';

function SubmitButton() {
  const { pending } = useFormStatus();
  return <button type="submit" disabled={pending}>{pending ? 'Enviando…' : 'Enviar'}</button>;
}

export default function Signup() {
  const [state, signupAction] = useActionState(signup, null);
  return (
    <form action={signupAction}>
      <input name="email" />
      <SubmitButton />
      {state?.error && <p>{state.error}</p>}
    </form>
  );
}
```

Reference: [React Docs — useActionState](https://react.dev/reference/react/useActionState), [React Docs — useFormStatus](https://react.dev/reference/react-dom/hooks/useFormStatus)
