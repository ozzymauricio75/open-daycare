import { getCurrentUser } from "@/app/_lib/current-user";
import { getPosts } from "@/app/_actions/get-posts";
import { PostCard } from "@/app/_components/post-card";
import { FamiliaSidebar } from "@/app/_components/FamiliaSidebar";
import type { SidebarUser } from "@/app/_components/FamiliaSidebar";

export const instant = false;

/**
 * Feed de familia: publicaciones dirigidas a los hijos del usuario logueado,
 * con selectores de niño y sin opciones de edición.
 */
export default async function FamiliaFeedPage() {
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

  const posts = postsResult.posts ?? [];

  return (
    <div className="flex min-h-screen min-w-[900px] bg-cream">
      <FamiliaSidebar user={user ?? undefined} />

      <main className="h-screen min-w-0 flex-1 overflow-y-auto">
        <div className="mx-auto w-full max-w-[760px] px-10 pt-[34px] pb-20">
          <header className="mb-6">
            <div className="mb-1 text-[12.5px] font-extrabold tracking-[0.8px] text-coral-deep">
              FAMILIA · FEED
            </div>
            <h1 className="font-display text-[30px] font-semibold text-ink">
              Buenas, {user?.name ?? "Familia"}
            </h1>
            <p className="mt-[5px] text-[14.5px] text-muted">
              Publicaciones dirigidas a tus hijos.
            </p>
          </header>

          <div className="mb-[14px] flex items-center gap-[14px]">
            <span className="text-[12.5px] font-extrabold tracking-[0.8px] text-[#8A7C6D]">
              PUBLICADO HOY
            </span>
            <span className="h-px flex-1 bg-[#E7DAC8]" />
          </div>

          <div className="flex flex-col gap-4">
            {posts.map((post) => (
              <PostCard key={post.id} post={post} />
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}
