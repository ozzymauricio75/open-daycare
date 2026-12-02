"use server";

import { createClient } from "@/utils/supabase/server";
import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";

export type RegisterWithInvitationState = {
  error: string | null;
};

export async function registerWithInvitation(
  _prevState: RegisterWithInvitationState,
  formData: FormData
): Promise<RegisterWithInvitationState> {
  const code = (formData.get("code") as string) || "";
  const email = (formData.get("email") as string) || "";
  const password = (formData.get("password") as string) || "";

  if (!code.trim() || !email.trim() || !password) {
    return { error: "Completá todos los campos." };
  }

  if (password.length < 6) {
    return { error: "La contraseña debe tener al menos 6 caracteres." };
  }

  const cookieStore = await cookies();
  const supabase = createClient(cookieStore);

  // Buscar invitación válida (no usada, no expirada, email coincide)
  const { data: invitation, error: fetchError } = await supabase
    .from("invitations")
    .select("*")
    .eq("code", code)
    .eq("email", email)
    .is("used_at", null)
    .gt("expires_at", new Date().toISOString())
    .single();

  if (fetchError || !invitation) {
    // Determinar el mensaje de error específico
    const { data: anyInvitation } = await supabase
      .from("invitations")
      .select("used_at, expires_at, email")
      .eq("code", code)
      .single();

    if (!anyInvitation) {
      return { error: "Código de invitación no encontrado." };
    }
    if (anyInvitation.used_at) {
      return { error: "Este código de invitación ya fue utilizado." };
    }
    if (new Date(anyInvitation.expires_at) < new Date()) {
      return { error: "El código de invitación expiró." };
    }
    if (anyInvitation.email !== email) {
      return { error: "El correo no coincide con la invitación." };
    }
    return { error: "Código de invitación inválido." };
  }

  // Registrar usuario con Supabase Auth
  const { data: authData, error: signUpError } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        child_name: invitation.child_name,
        relationship: invitation.relationship,
      },
    },
  });

  if (signUpError || !authData.user) {
    return { error: "No se pudo crear la cuenta. Intentá de nuevo." };
  }

  // Canjear el código: marcar used_at
  const { error: useError } = await supabase
    .from("invitations")
    .update({ used_at: new Date().toISOString() })
    .eq("id", invitation.id);

  if (useError) {
    return { error: "Cuenta creada pero no se pudo canjear la invitación. Contactá soporte." };
  }

  // Crear el vínculo padre-niño
  const { error: linkError } = await supabase.from("parent_children").insert({
    child_name: invitation.child_name,
    parent_user_id: authData.user.id,
    relationship: invitation.relationship,
    invitation_id: invitation.id,
  });

  if (linkError) {
    return { error: "Cuenta creada pero no se pudo vincular al niño. Contactá soporte." };
  }

  revalidatePath("/");
  return { error: null };
}
