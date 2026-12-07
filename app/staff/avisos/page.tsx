import { getCurrentUser } from "@/app/_lib/current-user";
import { StaffSidebar } from "@/app/_components/StaffSidebar";
import type { SidebarUser } from "@/app/_components/StaffSidebar";

export const instant = false;

/**
 * Página de avisos del personal (staff).
 */
export default async function StaffAvisosPage() {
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
      <StaffSidebar user={user ?? undefined} />

      <main className="h-screen min-w-0 flex-1 overflow-y-auto">
        <div className="mx-auto w-full max-w-[760px] px-10 pt-[34px] pb-20">
          <header className="mb-6">
            <div className="mb-1 text-[12.5px] font-extrabold tracking-[0.8px] text-coral-deep">
              GUARDERÍA · AVISOS
            </div>
            <h1 className="font-display text-[30px] font-semibold text-ink">
              Avisos de la sala
            </h1>
          </header>
          <p className="text-muted">Aún no hay avisos publicados.</p>
        </div>
      </main>
    </div>
  );
}
