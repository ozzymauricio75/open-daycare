import { getCurrentUser } from "@/app/_lib/current-user";
import { getPosts } from "@/app/_actions/get-posts";
import { HomeShell } from "@/app/_components/home-shell";
import { StaffSidebar } from "@/app/_components/StaffSidebar";

export const instant = false;

/**
 * Página de feed del personal (staff).
 * Resuelve el usuario logueado y trae los posts de la guardería,
 * renderizando el HomeShell con el StaffSidebar.
 */
export default async function StaffFeedPage() {
  const [currentUser, postsResult] = await Promise.all([
    getCurrentUser(),
    getPosts(),
  ]);

  return (
    <HomeShell
      user={currentUser
        ? {
            email: currentUser.email,
            name: currentUser.name,
            initial: currentUser.initial,
            role: currentUser.role,
          }
        : undefined}
      posts={postsResult.posts ?? []}
      SidebarComponent={StaffSidebar}
    />
  );
}
