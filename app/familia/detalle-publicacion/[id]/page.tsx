import { cookies } from "next/headers";
import Link from "next/link";
import { createClient } from "@/utils/supabase/server";
import { currentUser } from "@/app/_data/feed";
import { FamiliaSidebar } from "@/app/_components/FamiliaSidebar";
import type { SidebarUser } from "@/app/_components/FamiliaSidebar";

export const instant = false;

export default async function FamiliaDetallePublicacionPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const cookieStore = await cookies();
  const supabase = createClient(cookieStore);
  const { data: { session } } = await supabase.auth.getSession();

  const user: SidebarUser = {
    email: session?.user.email ?? null,
    name: session?.user.user_metadata?.name ?? currentUser.name,
    initial: (session?.user.email ?? "").charAt(0).toUpperCase(),
    role: session?.user.user_metadata?.role ?? currentUser.role,
  };

  return (
    <div className="flex min-h-screen min-w-[900px] bg-cream">
      <FamiliaSidebar user={user} />

      <main className="h-screen min-w-0 flex-1 overflow-y-auto">
        <div className="mx-auto w-full max-w-[760px] px-10 pt-[34px] pb-20">
          <Link href="/familia/feed" className="text-muted font-bold text-[14px] inline-block mb-6">
            Volver al feed
          </Link>
          <h1 className="font-display text-[30px] font-semibold text-ink">
            Detalle de publicación
          </h1>
          <p className="text-muted">
            Publicación {id}. Aquí se mostrarían reacciones y comentarios.
          </p>
        </div>
      </main>
    </div>
  );
}
