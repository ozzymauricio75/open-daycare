"use server";

import { createClient } from "@/utils/supabase/server";
import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";

export type AddChildState = {
  error: string | null;
};

export async function addChild(
  _prevState: AddChildState,
  formData: FormData
) {
  const cookieStore = await cookies();
  const supabase = createClient(cookieStore);

  // Verificar sesión
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { error: "Sesión no válida. Iniciá sesión de nuevo." };
  }

  // Obtener el daycare_id del usuario
  const { data: profile, error: profileError } = await supabase
    .from("users")
    .select("daycare_id, role")
    .eq("id", user.id)
    .single();

  if (profileError || !profile) {
    return { error: "No se encontró el perfil de usuario." };
  }

  // Obtener el room_id por nombre y daycare_id
  const roomName = (formData.get("room") as string) || "";
  const { data: room, error: roomError } = await supabase
    .from("rooms")
    .select("id")
    .eq("name", roomName)
    .eq("daycare_id", profile.daycare_id)
    .single();

  if (roomError || !room) {
    return { error: "Sala no encontrada o no pertenece a tu guardería." };
  }

  // Parsear fecha de nacimiento (DD/MM/AAAA -> YYYY-MM-DD)
  const birthDateRaw = (formData.get("birth_date") as string) || "";
  const birthDate = parseFechaDDMMYYYY(birthDateRaw);
  if (!birthDate) {
    return { error: "Fecha de nacimiento inválida." };
  }

  const enrolledAtRaw = (formData.get("enrolled_at") as string) || "";
  const enrolledAt = parseFechaDDMMYYYY(enrolledAtRaw);
  if (!enrolledAt) {
    return { error: "Fecha de ingreso inválida." };
  }

  // Parsear alergias (texto separado por comas -> array)
  const allergyTagsRaw = (formData.get("allergy_tags") as string) || "";
  const allergyTags = allergyTagsRaw
    .split(",")
    .map((tag) => tag.trim())
    .filter((tag) => tag.length > 0);

  const { error: insertError } = await supabase.from("children").insert({
    room_id: room.id,
    full_name: (formData.get("full_name") as string) || "",
    birth_date: birthDate,
    enrolled_at: enrolledAt,
    medical_notes: (formData.get("medical_notes") as string) || null,
    allergy_tags: allergyTags.length > 0 ? allergyTags : null,
    photo_consent: (formData.get("photo_consent") as string) === "true",
    status: "active",
  });

  if (insertError) {
    return { error: "No se pudo guardar el niño. Intentá de nuevo." };
  }

  revalidatePath("/kids");
  return { error: null };
}

function parseFechaDDMMYYYY(value: string): string | null {
  const match = value.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!match) return null;
  const [, dia, mes, anio] = match;
  const date = new Date(Number(anio), Number(mes) - 1, Number(dia));
  if (
    date.getFullYear() !== Number(anio) ||
    date.getMonth() !== Number(mes) - 1 ||
    date.getDate() !== Number(dia)
  ) {
    return null;
  }
  return `${anio}-${mes.padStart(2, "0")}-${dia.padStart(2, "0")}`;
}
