"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/utils/supabase/client";
import { addChild, type AddChildState } from "@/app/_actions/add-child";
import { StaffSidebar } from "@/app/_components/StaffSidebar";
import { KidsPageHeader } from "@/app/_components/kids-page-header";
import { KidsAddModal } from "@/app/_components/kids-add-modal";
import { KidsSearch } from "@/app/_components/kids-search";
import { ChildCard } from "@/app/_components/child-card";
import type { Kid } from "@/app/_data/kids";
import { padresSubtitle } from "@/app/_data/kids";

type Room = { id: string; name: string };

type RawChild = {
  id: string;
  full_name: string;
  birth_date: string;
  enrolled_at: string;
  medical_notes: string | null;
  allergy_tags: string[] | null;
  photo_consent: boolean;
  status: string;
  rooms: { name: string }[] | null;
};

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

function toKid(c: RawChild): Kid {
  return {
    id: c.id,
    slug: c.id,
    nombre: c.full_name,
    edad: edadDesdeFecha(c.birth_date),
    sala: c.rooms?.[0]?.name ?? "Sin sala",
    inicial: c.full_name.charAt(0).toUpperCase(),
    colorAvatar: colorParaId(c.id),
    padresVinculados: 0,
    notaAlergia: c.medical_notes ?? undefined,
    badge: undefined,
    perfil: {
      fechaNacimiento: c.birth_date,
      sala: c.rooms?.[0]?.name ?? "Sin sala",
      ingreso: c.enrolled_at,
      padres: [],
    },
  };
}

export default function KidsPage() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [actionState, setActionState] = useState<AddChildState | null>(null);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [kidsList, setKidsList] = useState<RawChild[]>([]);
  const [loading, setLoading] = useState(true);
  const [authed, setAuthed] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");

  useEffect(() => {
    const supabase = createClient();

    const checkSession = async () => {
      try {
        const {
          data: { user },
          error: authError,
        } = await supabase.auth.getUser();

        if (authError || !user) {
          setAuthed(false);
          setLoading(false);
          router.replace("/login");
          return;
        }

        setAuthed(true);

        const { data: profile, error: profileError } = await supabase
          .from("users")
          .select("daycare_id")
          .eq("id", user.id)
          .single();

        if (profileError) {
          setError(
            `Error consultando perfil: ${profileError.message} (código: ${profileError.code})`
          );
          setLoading(false);
          return;
        }

        if (!profile?.daycare_id) {
          setError(
            `Perfil encontrado pero sin daycare_id. user.id=${user.id}`
          );
          setLoading(false);
          return;
        }

        const [roomsRes, childrenRes] = await Promise.all([
          supabase
            .from("rooms")
            .select("id, name")
            .eq("daycare_id", profile.daycare_id)
            .order("name"),
          supabase
            .from("children")
            .select(
              `
              id,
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
            .eq("status", "active"),
        ]);

        if (roomsRes.error) {
          setError(`Error cargando salas: ${roomsRes.error.message}`);
          setLoading(false);
          return;
        }
        if (childrenRes.error) {
          setError(`Error cargando niños: ${childrenRes.error.message}`);
          setLoading(false);
          return;
        }

        setRooms(roomsRes.data ?? []);
        setKidsList(childrenRes.data ?? []);
      } catch (err: unknown) {
        setError(
          err instanceof Error ? err.message : "Error inesperado al cargar."
        );
      } finally {
        setLoading(false);
      }
    };

    checkSession();
  }, [router]);

  const handleSave = useCallback(
    async (formData: {
      nombre: string;
      fecha: string;
      sala: string;
      alergias: string;
      notas: string;
      fechaIngreso: string;
    }) => {
      const fd = new FormData();
      fd.append("full_name", formData.nombre);
      fd.append("birth_date", formData.fecha);
      fd.append("room", formData.sala);
      fd.append("allergy_tags", formData.alergias);
      fd.append("medical_notes", formData.notas);
      fd.append("enrolled_at", formData.fechaIngreso);
      fd.append("photo_consent", "true");

      const result = await addChild(
        { error: null } as AddChildState,
        fd
      );
      setActionState(result);

      if (!result.error) {
        setOpen(false);
        // Refrescar datos tras el alta
        const supabase = createClient();
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (user) {
          const { data: profile } = await supabase
            .from("users")
            .select("daycare_id")
            .eq("id", user.id)
            .single();
          if (profile?.daycare_id) {
            const [roomsRes, childrenRes] = await Promise.all([
              supabase
                .from("rooms")
                .select("id, name")
                .eq("daycare_id", profile.daycare_id)
                .order("name"),
              supabase
                .from("children")
                .select(
                  `
                  id,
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
                .eq("status", "active"),
            ]);
            if (!roomsRes.error) {
              setRooms(roomsRes.data ?? []);
            }
            if (!childrenRes.error) {
              setKidsList(childrenRes.data ?? []);
            }
          }
        }
        router.refresh();
      }
    },
    [router]
  );

  const kids: Kid[] = kidsList
    .map(toKid)
    .filter((kid) =>
      kid.nombre.toLowerCase().includes(search.toLowerCase())
    );

  if (loading) {
    return (
      <div className="flex min-h-screen min-w-[900px] bg-cream">
        <StaffSidebar />
        <main className="h-screen min-w-0 flex-1 overflow-y-auto">
          <div className="mx-auto w-full max-w-[880px] px-10 pt-[34px] pb-20">
            <p className="text-muted">Cargando…</p>
          </div>
        </main>
      </div>
    );
  }

  if (!authed) {
    return null;
  }

  if (error) {
    return (
      <div className="flex min-h-screen min-w-[900px] bg-cream">
        <StaffSidebar />
        <main className="h-screen min-w-0 flex-1 overflow-y-auto">
          <div className="mx-auto w-full max-w-[880px] px-10 pt-[34px] pb-20">
            <p className="text-coral-deep">{error}</p>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen min-w-[900px] bg-cream">
      <StaffSidebar />

      <main className="h-screen min-w-0 flex-1 overflow-y-auto">
        <div className="mx-auto w-full max-w-[880px] px-10 pt-[34px] pb-20">
          <KidsPageHeader onAdd={() => setOpen(true)} />

          <KidsAddModal
            open={open}
            onClose={() => setOpen(false)}
            rooms={rooms}
            onSave={handleSave}
            actionState={actionState}
          />

          <KidsSearch value={search} onChange={setSearch} />

          <div className="mb-[14px] flex items-center gap-[12px]">
            <span className="text-[12.5px] font-extrabold tracking-[0.8px] text-muted">
              SALA SOLES
            </span>
            <span className="text-[13px] text-muted-2">
              {kids.length} niño{kids.length !== 1 ? "s" : ""}
            </span>
            <span className="flex-1 h-px bg-[#e7dac8]" />
          </div>

          {kids.length === 0 ? (
            <div className="text-center py-20">
              <p className="text-muted">No hay niños inscritos aún.</p>
              <p className="text-muted-2 text-[13px] mt-2">
                Usá &quot;Agregar niño&quot; para dar de alta el primero.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-[14px]">
              {kids.map((kid) => (
                <ChildCard
                  key={kid.id}
                  kid={kid}
                  href={`/staff/kids/${kid.slug}`}
                  padresText={padresSubtitle(kid.padresVinculados)}
                />
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
