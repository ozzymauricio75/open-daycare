"use server";

import { createClient } from "@/utils/supabase/server";
import { cookies } from "next/headers";
import { Resend } from "resend";

export type SendInvitationState = {
  error: string | null;
  errorCode: string | null;
  submitted: boolean;
};

const resend = new Resend(process.env.RESEND_API_KEY);

function generateCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

export async function sendInvitation(
  _prevState: SendInvitationState,
  formData: FormData
): Promise<SendInvitationState> {
  const nombre = (formData.get("nombre") as string) || "";
  const email = (formData.get("email") as string) || "";
  const childName = (formData.get("childName") as string) || "";
  const relationshipRaw = (formData.get("relationship") as string) || "";

  // Mapear valores del formulario a los valores de la base de datos
  const relationshipMap: Record<string, string> = {
    Mamá: "mama",
    Papá: "papa",
    "Tutor/a": "tutor",
  };
  const relationship = relationshipMap[relationshipRaw] || relationshipRaw;

  if (!nombre.trim() || !email.trim() || !childName.trim() || !relationship) {
    return { error: "Completá todos los campos.", errorCode: "validation", submitted: false };
  }

  const cookieStore = await cookies();
  const supabase = createClient(cookieStore);

  // Verificar sesión del invitante
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { error: "Sesión no válida. Iniciá sesión de nuevo.", errorCode: "session", submitted: false };
  }

  const code = generateCode();
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();

  // Insertar invitación en la base de datos
  const { error: insertError } = await supabase.from("invitations").insert({
    email,
    code,
    child_name: childName,
    full_name: nombre,
    relationship,
    inviter_user_id: user.id,
    expires_at: expiresAt,
  });

  if (insertError) {
    console.error("Error creando invitación:", insertError);
    const detail = insertError.message || "error desconocido";
    const message =
      insertError.message?.includes("row-level security") ||
      insertError.message?.includes("new row violates row-level security")
        ? `No tienes permisos para crear invitaciones (RLS). Detalle: ${detail}`
        : insertError.message?.includes("relation") &&
          insertError.message?.includes("does not exist")
          ? `La tabla de invitaciones no existe. Ejecutá las migraciones de Supabase. Detalle: ${detail}`
          : `No se pudo crear la invitación en la base de datos. Detalle: ${detail}`;
    return { error: message, errorCode: "database", submitted: false };
  }

  // Enviar correo con Resend
  const { error: emailError } = await resend.emails.send({
    from: "OpenDayCare <onboarding@resend.dev>",
    to: [email],
    subject: `Te invitaron a seguir a ${childName} en OpenDayCare`,
    html: `
      <!DOCTYPE html>
      <html>
        <body style="font-family: Arial, sans-serif; background:#FBF4EC; padding:40px;">
          <div style="max-width:480px; margin:0 auto; background:#fff; border-radius:24px; padding:32px; border:1.5px solid #EADFD0;">
            <h2 style="color:#3F362E; margin-top:0;">¡Te invitaron a OpenDayCare!</h2>
            <p style="color:#3F362E;">
              <strong>${nombre}</strong> te invitó a seguir el día de <strong>${childName}</strong> (
              ${relationship === "mama" ? "Mamá" : relationship === "papa" ? "Papá" : "Tutor/a"}).
            </p>
            <div style="background:#FBF1D6; border:1.5px dashed #E6D08A; border-radius:16px; padding:24px; text-align:center; margin:24px 0;">
              <div style="color:#A88526; font-size:12px; text-transform:uppercase; letter-spacing:0.7px; font-weight:800;">Código de invitación</div>
              <div style="color:#8A7234; font-size:34px; font-weight:bold; letter-spacing:7px; margin:8px 0;">${code}</div>
              <div style="color:#A88526; font-size:13px;">Vence en 7 días</div>
            </div>
            <p style="color:#3F362E;">
              Ingresá este código al registrar tu cuenta para activar el acceso.
              Solo podrás ver el feed de ${childName}.
            </p>
            <a href="${process.env.NEXT_PUBLIC_APP_URL}/register?code=${code}&email=${encodeURIComponent(email)}"
               style="display:inline-block; background:linear-gradient(180deg,#F4977E,#EE8164); color:#fff; text-decoration:none; padding:14px 24px; border-radius:14px; font-weight:800;">
              Registrar mi cuenta
            </a>
          </div>
        </body>
      </html>
    `,
  });

  if (emailError) {
    // Si falla el correo, borramos la invitación para no dejar datos huérfanos
    await supabase.from("invitations").delete().eq("code", code);
    const resendMsg = String(emailError?.message || "");
    let message = "No se pudo enviar el correo de invitación. Intentá de nuevo.";
    if (resendMsg.includes("api key") || resendMsg.includes("API key")) {
      message = "La API key de Resend no está configurada correctamente.";
    } else if (
      resendMsg.includes("domain") ||
      resendMsg.includes("dominio") ||
      resendMsg.includes("unverified") ||
      resendMsg.includes("from")
    ) {
      message = "El dominio de correo no está verificado en Resend. Contactá al administrador.";
    } else if (resendMsg.includes("email") || resendMsg.includes("correo")) {
      message = "El correo de destino no es válido.";
    }
    return { error: message, errorCode: "email", submitted: false };
  }

  return { error: null, errorCode: null, submitted: true };
}
