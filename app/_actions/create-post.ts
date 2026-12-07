"use server";

import { createClient } from "@/utils/supabase/server";
import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";

export type CreatePostState = {
  error: string | null;
};

const MAX_IMAGES = 5;
const MAX_IMAGE_SIZE = 5 * 1024 * 1024; // 5 MB
const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];

const VALID_KINDS = [
  "meal",
  "nap",
  "activity",
  "achievement",
  "mood",
  "photo",
  "announcement",
] as const;

export async function createPost(
  _prevState: CreatePostState,
  formData: FormData
): Promise<CreatePostState> {
  try {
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

    // Obtener el perfil del usuario (rol y guardería)
    const { data: profile, error: profileError } = await supabase
      .from("users")
      .select("daycare_id, role")
      .eq("id", user.id)
      .single();

    if (profileError || !profile) {
      return { error: "No se encontró el perfil de usuario." };
    }

    // Solo staff o admin pueden publicar
    if (profile.role !== "staff" && profile.role !== "admin") {
      return { error: "Solo el personal de la guardería puede publicar." };
    }

    // Leer campos del formulario
    const kind = (formData.get("kind") as string) || "photo";
    const body = (formData.get("body") as string) || "";
    const audienceKidsRaw = (formData.get("audience_kids") as string) || "";
    const audienceAllRoom =
      (formData.get("audience_all_room") as string) === "true";

    if (!body.trim()) {
      return { error: "La descripción es obligatoria." };
    }

    if (!VALID_KINDS.includes(kind as (typeof VALID_KINDS)[number])) {
      return { error: "Tipo de publicación inválido." };
    }

    // Parsear audience_kids (IDs de niños separados por coma)
    const audienceKids = audienceKidsRaw
      .split(",")
      .map((id) => id.trim())
      .filter((id) => id.length > 0);

    // Obtener los archivos de imagen enviados
    const imageFiles = formData.getAll("images") as unknown as File[];

    if (imageFiles.length > MAX_IMAGES) {
      return {
        error: `Máximo ${MAX_IMAGES} imágenes por publicación.`,
      };
    }

    // Validar y subir cada imagen a Storage
    const imageUrls: string[] = [];
    for (const file of imageFiles) {
      if (!(file instanceof File)) {
        return { error: "Archivo de imagen inválido." };
      }
      if (!file.type || !ALLOWED_IMAGE_TYPES.includes(file.type)) {
        return {
          error:
            "Formato de imagen no permitido. Usá JPG, PNG o WEBP.",
        };
      }
      if (file.size > MAX_IMAGE_SIZE) {
        return { error: "La imagen supera los 5 MB de tamaño máximo." };
      }
      if (file.size === 0) {
        return { error: "Una de las imágenes está vacía." };
      }

      const fileName = `${user.id}/${crypto.randomUUID()}-${file.name}`;
      const { error: uploadError } = await supabase.storage
        .from("post-images")
        .upload(fileName, file);

      if (uploadError) {
        return { error: "No se pudo subir la imagen. Intentá de nuevo." };
      }

      const { data: urlData } = supabase.storage
        .from("post-images")
        .getPublicUrl(fileName);

      if (!urlData?.publicUrl) {
        return { error: "No se pudo obtener la URL de la imagen." };
      }

      imageUrls.push(urlData.publicUrl);
    }

    // Insertar el post
    const { error: insertError } = await supabase.from("posts").insert({
      daycare_id: profile.daycare_id,
      author_id: user.id,
      kind,
      body,
      image_urls: imageUrls,
      audience_kids: audienceKids,
      audience_all_room: audienceAllRoom,
    });

    if (insertError) {
      return { error: "No se pudo crear la publicación. Intentá de nuevo." };
    }

    revalidatePath("/");
    return { error: null };
  } catch (err) {
    console.error("Error en createPost:", err);
    return {
      error:
        err instanceof Error ? err.message : "Error inesperado al publicar.",
    };
  }
}
