---
title: Usa las directivas de App Router correctamente ('use client' / 'use server' / PPR)
impact: CRÍTICO
impactDescription: Evita fugas de estado de servidor al cliente y errores de serialización
tags: app-router, directives, server-components, client-components, ppr
---

## Pon `'use client'` solo en archivos que realmente lo necesitan

Colocar `'use client'` en un archivo convierte a ese módulo y todas sus dependencias transitivas en código de cliente. Si lo pones demasiado arriba en el árbol (por ejemplo, en un layout o página compartida), obligas a renders de cliente en subárboles que podrían ser del servidor, aumentando el bundle del cliente y perdiendo los beneficios de Server Components.

**Incorrecto (demasiado arriba, propaga cliente a todo):**

```tsx
// app/layout.tsx — Todo el árbol se evalúa en el cliente innecesariamente
'use client';

import { Navbar } from '@/components/navbar';
import { Footer } from '@/components/footer';

export default function RootLayout({ children }) {
  return (
    <html lang="es">
      <body>
        <Navbar />
        {children}
        <Footer />
      </body>
    </html>
  );
}
```

**Correcto (solo donde se usa estado/interactividad de cliente):**

```tsx
// app/layout.tsx — Servidor por defecto
import { Navbar } from '@/components/navbar';
import { Footer } from '@/components/footer';

export default function RootLayout({ children }) {
  return (
    <html lang="es">
      <body>
        <Navbar />
        {children}
        <Footer />
      </body>
    </html>
  );
}
```

```tsx
// components/navbar.tsx — Solo este archivo y sus dependencias son cliente
'use client';

import { useState } from 'react';

export function Navbar() {
  const [open, setOpen] = useState(false);
  // ...
}
```

**Por qué importa:** Next.js 16 renderiza Server Components por defecto. `'use client'` es una frontera explícita; úsala lo más abajo posible en el árbol de componentes.

Casos límite: No puedes importar un módulo con `'use client'` desde un Server Function (`'use server'`) y esperarlo que corra en el servidor. Las funciones pasadas de cliente a servidor no deben cerrar sobre estado del cliente ni usar APIs de navegador.

Reference: [React Docs — 'use client'](https://react.dev/reference/rsc/use-client), [Next.js App Router](https://nextjs.org/docs/app/building-your-application/routing)

---

## No uses `'use server'` en componentes que se renderizan en el cliente sin frontera clara

`'use server'` marca funciones para que ejecuten en el servidor. Llámalas desde Client Components pasándolas como `action` a `<form>` o llamándolas directamente, pero no definas `'use server'` dentro de un archivo que ya tenga `'use client'` a menos que entiendas la frontera de serialización.

**Incorrecto (mezcla confusa en el mismo archivo):**

```tsx
'use client';
'use server'; // Conflicto: el mismo archivo no puede ser cliente y servidor a la vez

export async function save() { ... }
export function Button() { ... }
```

**Correcto (separación clara):**

```tsx
// actions/save.ts — solo servidor
'use server';

export async function save(formData: FormData) {
  'use server';
  // lógica de servidor (DB, etc.)
}
```

```tsx
// components/SaveForm.tsx — solo cliente
'use client';

import { save } from '@/actions/save';
import { useActionState } from 'react';

export function SaveForm() {
  const [state, formAction] = useActionState(save, null);
  return <form action={formAction}>{/* ... */}</form>;
}
```

Reference: [React Docs — Server Functions](https://react.dev/reference/rsc/use-server), [Next.js App Router](https://nextjs.org/docs/app/building-your-application/routing)

---

## Usa `use cache` (PPR) para caché estable de datos, no para estado de sesión

Next.js 16 con PPR (`partialPrefetching: true`) permite `use cache` para memoizar datos fetcheados en Server Components. No lo uses para datos que dependen del usuario autenticado o de la sesión, ya que el caché es compartido entre requests.

**Incorrecto (caché de datos de sesión):**

```tsx
import { cache } from 'react';

const getUser = cache(async (userId: string) => {
  // userId depende de la sesión — peligroso cachear globalmente
  return supabase.from('users').select().eq('id', userId).single();
});
```

**Correcto (caché de datos públicos/estáticos):**

```tsx
import { cache } from 'react';

const getSettings = cache(async () => {
  return supabase.from('settings').select().single();
});
```

Para datos de sesión, pasa el identificador como prop y deja que Next.js gestione el rendu dinámico por request.

Reference: [Next.js — use cache / PPR](https://nextjs.org/docs/app/building-your-application/caching)
