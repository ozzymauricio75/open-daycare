import { getCurrentUser } from "@/app/_lib/current-user";
import { FamiliaSidebar } from "@/app/_components/FamiliaSidebar";
import type { SidebarUser } from "@/app/_components/FamiliaSidebar";

export const instant = false;

/**
 * Visor de imagen a pantalla completa para familias.
 */
export default async function FamiliaFotoPage() {
  const currentUser = await getCurrentUser();

  const user: SidebarUser | null = currentUser
    ? {
        email: currentUser.email,
        name: currentUser.name,
        initial: currentUser.initial,
        role: currentUser.role,
      }
    : null;

  return (
    <div className="flex min-h-screen min-w-[900px] bg-cream">
      <FamiliaSidebar user={user ?? undefined} />

      <main className="h-screen min-w-0 flex-1 overflow-y-auto">
        <div className="mx-auto w-full max-w-[760px] px-10 pt-[34px] pb-20">
          <h1 className="font-display text-[30px] font-semibold text-ink">
            Foto a pantalla completa
          </h1>
          <p className="text-muted">Visor de imagen.</p>
        </div>
      </main>
    </div>
  );
}
