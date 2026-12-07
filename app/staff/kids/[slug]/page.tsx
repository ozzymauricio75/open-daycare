import Link from "next/link";
import { cookies } from "next/headers";
import type { Kid, Padre } from "@/app/_data/kids";
import { currentUser } from "@/app/_data/feed";
import { createClient } from "@/utils/supabase/server";
import { StaffSidebar } from "@/app/_components/StaffSidebar";
import { KidProfileClient } from "@/app/_components/kid-profile-client";

// Ruta bloqueada renderizada por petición: los niños son datos dinámicos de
// Supabase que requieren sesión, por tanto no se puede prerenderizar estáticamente.
export const instant = false;

type ChildRow = {
  id: string;
  full_name: string;
  birth_date: string;
  enrolled_at: string;
  medical_notes: string | null;
  allergy_tags: string[] | null;
  photo_consent: boolean;
  status: string;
  room_id: string | null;
  rooms: { name: string }[] | { name: string } | null;
};

function salaNombre(rooms: ChildRow["rooms"]): string {
  if (!rooms) return "Sin sala";
  const lista = Array.isArray(rooms) ? rooms : [rooms];
  return lista[0]?.name ?? "Sin sala";
}

const MESES_ES = [
  "ene",
  "feb",
  "mar",
  "abr",
  "may",
  "jun",
  "jul",
  "ago",
  "sep",
  "oct",
  "nov",
  "dic",
];

function edadDesdeFecha(fechaISO: string): number {
  const hoy = new Date();
  const nacimiento = new Date(fechaISO);
  let edad = hoy.getFullYear() - nacimiento.getFullYear();
  const m = hoy.getMonth() - nacimiento.getMonth();
  if (m < 0 || (m === 0 && hoy.getDate() < nacimiento.getDate())) {
    edad -= 1;
  }
  return edad;
}

function colorParaId(id: string): { bg: string; text: string } {
  const colores = [
    { bg: "#A9D9E8", text: "#1F7A93" },
    { bg: "#F4B8CC", text: "#C44A7A" },
    { bg: "#B9DEC4", text: "#3E8B62" },
    { bg: "#F4DC8E", text: "#9A7B1E" },
    { bg: "#C9B6E8", text: "#7B5FC0" },
  ];
  let hash = 0;
  for (let i = 0; i < id.length; i++) {
    hash = id.charCodeAt(i) + ((hash << 5) - hash);
  }
  return colores[Math.abs(hash) % colores.length];
}

function formatearFechaES(fechaISO: string): string {
  const [a, m, d] = fechaISO.split("-").map(Number);
  const mes = MESES_ES[(m ?? 1) - 1];
  return `${d} ${mes} ${a}`;
}

function toKid(c: ChildRow, padres: Padre[]): Kid {
  return {
    id: c.id,
    slug: c.id,
    nombre: c.full_name,
    edad: edadDesdeFecha(c.birth_date),
    sala: salaNombre(c.rooms),
    inicial: c.full_name.charAt(0).toUpperCase(),
    colorAvatar: colorParaId(c.id),
    padresVinculados: padres.length,
    notaAlergia: c.medical_notes ?? undefined,
    allergyTags: c.allergy_tags ?? undefined,
    badge: undefined,
    perfil: {
      fechaNacimiento: formatearFechaES(c.birth_date),
      sala: salaNombre(c.rooms),
      ingreso: formatearFechaES(c.enrolled_at),
      padres,
    },
  };
}

export default async function KidProfilePage({
  params,
}: PageProps<"/staff/kids/[slug]">) {
  const { slug } = await params;

  const cookieStore = await cookies();
  const supabase = createClient(cookieStore);

  const { data: { session } } = await supabase.auth.getSession();

  const user = session?.user
    ? {
        email: session.user.email ?? null,
        name: session.user.user_metadata?.name ?? currentUser.name,
        initial: (session.user.email ?? "").charAt(0).toUpperCase(),
        role: session.user.user_metadata?.role ?? currentUser.role,
      }
    : {
        email: null,
        name: currentUser.name,
        initial: currentUser.initial,
        role: currentUser.role,
      };

  const { data: child, error } = await supabase
    .from("children")
    .select(
      `
      id,
      room_id,
      full_name,
      birth_date,
      enrolled_at,
      medical_notes,
      allergy_tags,
      photo_consent,
      status,
      rooms (name)
    `
    )
    .eq("id", slug)
    .single();

  if (error || !child) {
    return (
      <div className="flex min-h-screen min-w-[900px] bg-cream">
        <StaffSidebar user={user} />
        <main className="h-screen min-w-0 flex-1 overflow-y-auto">
          <div className="mx-auto w-full max-w-[820px] px-10 pt-[34px] pb-20">
            <Link href="/staff/kids" className="text-muted font-bold text-[14px]">
              Volver a Niños
            </Link>
            <p className="mt-[20px] text-ink">Niño no encontrado</p>
          </div>
        </main>
      </div>
    );
  }

  // Padres vinculados al niño: vínculos activos (parent_children -> users)
  // e invitaciones pendientes (aún no registradas). Se lee en servidor; si
  // falla (p. ej. RLS aún no aplicada), el perfil se renderiza sin padres
  // en lugar de romperse.
  let padres: Padre[] = [];
  try {
    const [linksRes, invRes] = await Promise.all([
      supabase
        .from("parent_children")
        .select("parent_user_id, relationship")
        .eq("child_name", child.full_name),
      supabase
        .from("invitations")
        .select("id, email, full_name, relationship, created_at, used_at, expires_at")
        .eq("child_name", child.full_name)
        .is("used_at", null)
        .gt("expires_at", new Date().toISOString()),
    ]);

    const links = linksRes.data ?? [];
    const invitations = invRes.data ?? [];

    // Deduplicar invitaciones pendientes por correo: si el mismo correo tiene
    // varias invitaciones pendientes, solo se muestra una fila (la más reciente),
    // en lugar de una fila por invitación.
    const invitationsByEmail = new Map<string, (typeof invitations)[number]>();
    for (const inv of invitations) {
      const emailKey = (inv.email ?? "").trim().toLowerCase();
      if (!emailKey) continue;
      const existing = invitationsByEmail.get(emailKey);
      if (
        !existing ||
        new Date(inv.created_at ?? inv.expires_at).getTime() >
          new Date(existing.created_at ?? existing.expires_at).getTime()
      ) {
        invitationsByEmail.set(emailKey, inv);
      }
    }
    const invitacionesUnicas = Array.from(invitationsByEmail.values());

    const parentIds = links.map((l) => l.parent_user_id).filter(Boolean);
    let usersById = new Map<string, string>();
    if (parentIds.length > 0) {
      const { data: users } = await supabase
        .from("users")
        .select("id, full_name")
        .in("id", parentIds);
      usersById = new Map((users ?? []).map((u) => [u.id, u.full_name]));
    }

    const rolEs = (relationship: string): Padre["rol"] =>
      relationship === "mama"
        ? "Mamá"
        : relationship === "papa"
          ? "Papá"
          : "Tutor/a";

    padres = [
      ...links.map((l) => {
        const full_name = usersById.get(l.parent_user_id) ?? "";
        return {
          nombre: full_name || "Padre vinculado",
          rol: rolEs(l.relationship),
          estado: "activa" as const,
          inicial: (full_name || "P").charAt(0).toUpperCase(),
          colorAvatar: colorParaId(l.parent_user_id),
        };
      }),
      ...invitacionesUnicas.map((inv) => {
        const nombre = inv.full_name ?? inv.email ?? "Padre invitado";
        return {
          nombre,
          rol: rolEs(inv.relationship),
          estado: "pendiente" as const,
          inicial: nombre.charAt(0).toUpperCase(),
          colorAvatar: colorParaId(inv.email ?? inv.id),
          email: inv.email ?? undefined,
        };
      }),
    ];
  } catch {
    padres = [];
  }

  const kid = toKid(child as ChildRow, padres);

  return (
    <div className="flex min-h-screen min-w-[900px] bg-cream">
      <StaffSidebar user={user} />

      <main className="h-screen min-w-0 flex-1 overflow-y-auto">
        <KidProfileClient kid={kid} />
      </main>
    </div>
  );
}
