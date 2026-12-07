import { getCurrentUser } from "@/app/_lib/current-user";
import { FamiliaSidebar } from "@/app/_components/FamiliaSidebar";
import type { SidebarUser } from "@/app/_components/FamiliaSidebar";

export const instant = false;

/**
 * Cierre del día para familias: resumen de la jornada de sus hijos.
 */
export default async function FamiliaResumenDiaPage() {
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
          <header className="mb-6">
            <div className="mb-1 text-[12.5px] font-extrabold tracking-[0.8px] text-coral-deep">
              FAMILIA · RESUMEN DEL DÍA
            </div>
            <h1 className="font-display text-[30px] font-semibold text-ink">
              Resumen del día
            </h1>
          </header>
          <p className="text-muted">Cierre de jornada de tus hijos.</p>
        </div>
      </main>
    </div>
  );
}
