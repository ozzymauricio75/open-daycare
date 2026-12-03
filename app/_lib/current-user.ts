import { createClient } from "@/utils/supabase/server";
import { cookies } from "next/headers";

export type CurrentUser = {
  email: string | null;
  name: string;
  initial: string;
  role: "staff" | "parent" | "admin" | null;
};

/**
 * Obtiene el usuario actualmente logueado de forma dinámica.
 *
 * - email: proviene de Supabase Auth (auth.users)
 * - name / role: provienen de la tabla pública `users` (perfil de aplicación)
 *
 * Retorna null si no hay sesión activa.
 */
export async function getCurrentUser(): Promise<CurrentUser | null> {
  const cookieStore = await cookies();
  const supabase = createClient(cookieStore);

  const { data: { user }, error } = await supabase.auth.getUser();

  if (error || !user) {
    return null;
  }

  const { data: profile } = await supabase
    .from("users")
    .select("full_name, role")
    .eq("id", user.id)
    .single();

  const email = user.email ?? null;
  const name = profile?.full_name || email || "Usuario";
  const initial = name.charAt(0).toUpperCase();
  const role = profile?.role ?? null;

  return { email, name, initial, role };
}
