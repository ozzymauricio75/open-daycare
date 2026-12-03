'use client';

import { useEffect, useState } from "react";
import { createClient } from "@/utils/supabase/client";

export type AuthSession = {
  email: string | null;
} | null;

/**
 * Hook dedicado a la sesión de Supabase.
 *
 * - El cliente se crea DENTRO del hook (nunca a nivel de módulo),
 *   evitando estado compartido entre requests en el servidor.
 * - useEffect solo se usa para la suscripción a onAuthStateChange
 *   (sincronización externa válida), con limpieza unsubscribe().
 * - La sesión inicial debe venir del servidor como prop; este hook
 *   solo reacciona a cambios de auth en el cliente.
 */
export function useAuthSession(): AuthSession {
  const [session, setSession] = useState<AuthSession>(null);

  useEffect(() => {
    const supabase = createClient();

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        setSession({ email: session?.user?.email ?? null });
      },
    );

    return () => subscription.unsubscribe();
  }, []);

  return session;
}
