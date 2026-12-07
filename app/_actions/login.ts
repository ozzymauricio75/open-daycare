"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { createClient } from "@/utils/supabase/server";

export type LoginState = {
  error: string | null;
};

export async function login(_prevState: LoginState, formData: FormData) {
  const email = (formData.get("email") as string) || "";
  const password = (formData.get("password") as string) || "";

  const cookieStore = await cookies();
  const supabase = createClient(cookieStore);

  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) {
    return { error: "Credenciales inválidas. Intentá de nuevo." };
  }

  const user = data.user;
  if (!user) {
    return { error: "No se pudo iniciar sesión. Intentá de nuevo." };
  }

  const { data: profile } = await supabase
    .from("users")
    .select("role")
    .eq("id", user.id)
    .single();

  // Redirección automática por rol, sin selector de ingreso.
  // staff → /staff/feed ; parent y admin → /familia/feed.
  if (profile?.role === "staff") {
    redirect("/staff/feed");
  }

  redirect("/familia/feed");
}
