import { getCurrentUser } from "@/app/_lib/current-user";
import { HomeShell } from "@/app/_components/home-shell";
import { type SidebarUser } from "@/app/_components/sidebar";
import { getPosts } from "@/app/_actions/get-posts";

/**
 * Server Component que resuelve el usuario logueado de forma dinámica
 * (email de Supabase Auth + nombre/rol de la tabla `users`) y trae los
 * posts del feed de su guardería. Todo se pasa al HomeShell como props.
 * Se renderiza dentro de <Suspense> para que el acceso a cookies() no
 * bloquee el prerenderizado estático del shell.
 */
export default async function CurrentUserWrapper() {
  const [currentUser, postsResult] = await Promise.all([
    getCurrentUser(),
    getPosts(),
  ]);

  const user: SidebarUser | null = currentUser
    ? {
        email: currentUser.email,
        name: currentUser.name,
        initial: currentUser.initial,
        role: currentUser.role,
      }
    : null;

  return <HomeShell user={user ?? undefined} posts={postsResult.posts ?? []} />;
}
