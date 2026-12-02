import Link from "next/link";
import { cookies } from "next/headers";
import type { Kid } from "@/app/_data/kids";
import { createClient } from "@/utils/supabase/server";
import { Sidebar } from "@/app/_components/sidebar";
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

function toKid(c: ChildRow): Kid {
  return {
    id: c.id,
    slug: c.id,
    nombre: c.full_name,
    edad: edadDesdeFecha(c.birth_date),
    sala: salaNombre(c.rooms),
    inicial: c.full_name.charAt(0).toUpperCase(),
    colorAvatar: colorParaId(c.id),
    padresVinculados: 0,
    notaAlergia: c.medical_notes ?? undefined,
    allergyTags: c.allergy_tags ?? undefined,
    badge: undefined,
    perfil: {
      fechaNacimiento: formatearFechaES(c.birth_date),
      sala: salaNombre(c.rooms),
      ingreso: formatearFechaES(c.enrolled_at),
      padres: [],
    },
  };
}

export default async function KidProfilePage({
  params,
}: PageProps<"/kids/[slug]">) {
  const { slug } = await params;

  const cookieStore = await cookies();
  const supabase = createClient(cookieStore);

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
        <Sidebar />
        <main className="h-screen min-w-0 flex-1 overflow-y-auto">
          <div className="mx-auto w-full max-w-[820px] px-10 pt-[34px] pb-20">
            <Link href="/kids" className="text-muted font-bold text-[14px]">
              Volver a Niños
            </Link>
            <p className="mt-[20px] text-ink">Niño no encontrado</p>
          </div>
        </main>
      </div>
    );
  }

  const kid = toKid(child as ChildRow);

  return (
    <div className="flex min-h-screen min-w-[900px] bg-cream">
      <Sidebar />

      <main className="h-screen min-w-0 flex-1 overflow-y-auto">
        <KidProfileClient kid={kid} />
      </main>
    </div>
  );
}
