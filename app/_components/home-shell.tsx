"use client";

import { useState } from "react";

import { currentUser, room } from "@/app/_data/feed";
import { createPost, type CreatePostState } from "@/app/_actions/create-post";
import { getPosts, type DbPost } from "@/app/_actions/get-posts";
import { CameraIcon } from "@/app/_components/icons";
import { PostCard } from "@/app/_components/post-card";
import { Sidebar, type SidebarProps, type SidebarUser } from "@/app/_components/sidebar";
import {
  CrearPublicacionModal,
  type FormState,
} from "@/app/_components/crear-publicacion-modal";

export function HomeShell({
  user,
  posts: initialPosts = [],
  SidebarComponent,
}: {
  user?: SidebarUser;
  posts?: DbPost[];
  SidebarComponent?: React.ComponentType<SidebarProps>;
}) {
  const SidebarToRender = SidebarComponent ?? Sidebar;
  const [nuevaPublicacionOpen, setNuevaPublicacionOpen] = useState(false);
  const [actionState, setActionState] = useState<CreatePostState | null>(null);
  const [publicacionGuardada, setPublicacionGuardada] = useState(false);
  const [posts, setPosts] = useState<DbPost[]>(initialPosts);

  const displayName = user?.name ?? currentUser.name;
  const displayInitial = user?.initial ?? currentUser.initial;
  const firstName = displayName.split(" ")[0];

  const handleNuevaPublicacion = () => {
    setActionState(null);
    setNuevaPublicacionOpen(true);
  };
  const handleCloseNuevaPublicacion = () => setNuevaPublicacionOpen(false);

  const handlePublishNuevaPublicacion = async (form: FormState) => {
    const fd = new FormData();
    fd.append("kind", form.selectedType);
    fd.append("body", form.description);
    fd.append("audience_kids", form.selectedKids.join(","));
    fd.append("audience_all_room", String(form.allRoom));
    form.photos.forEach((photo) => fd.append("images", photo.file));

    try {
      const result = await createPost({ error: null }, fd);
      setActionState(result);

      if (!result.error) {
        setNuevaPublicacionOpen(false);
        setPublicacionGuardada(true);
        const refreshed = await getPosts();
        if (!refreshed.error) {
          setPosts(refreshed.posts);
        }
      }
    } catch (err) {
      setActionState({
        error:
          err instanceof Error ? err.message : "Error inesperado al publicar.",
      });
    }
  };

  return (
    <div className="flex min-h-screen min-w-[900px] bg-cream">
      <SidebarToRender user={user} onNuevaPublicacion={handleNuevaPublicacion} />

      <main className="h-screen min-w-0 flex-1 overflow-y-auto">
        <div className="mx-auto w-full max-w-[760px] px-10 pt-[34px] pb-20">
          <header className="mb-6">
            <div className="mb-1 text-[12.5px] font-extrabold tracking-[0.8px] text-coral-deep">
              GUARDERÍA · {room.name.toUpperCase()}
            </div>
            <h1 className="font-display text-[30px] font-semibold text-ink">
              Buenas, {firstName}
            </h1>
            <p className="mt-[5px] text-[14.5px] text-muted">
              {room.childrenCount} niños · {room.dateLabel}
            </p>
          </header>

          <a
            href="#"
            className="mb-6 flex items-center gap-[14px] rounded-[18px] border border-line bg-surface px-[18px] py-[14px] shadow-[0_4px_14px_-10px_rgba(120,90,60,0.4)]"
          >
            <span className="flex h-10 w-10 flex-none items-center justify-center rounded-full bg-[#F2937A] font-display text-[16px] font-semibold text-white">
              {displayInitial}
            </span>
            <span className="flex-1 text-[15px] text-muted-2">
              Compartí un momento…
            </span>
            <span className="flex h-[38px] w-[38px] items-center justify-center rounded-xl bg-coral-soft text-coral">
              <CameraIcon />
            </span>
          </a>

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

      <CrearPublicacionModal
        open={nuevaPublicacionOpen}
        onClose={handleCloseNuevaPublicacion}
        onPublish={handlePublishNuevaPublicacion}
        actionState={actionState}
      />

      {/* Modal de confirmación: se grabó el registro */}
      {publicacionGuardada && (
        <>
          <div
            className="fixed inset-0 z-[60] bg-black/30 backdrop-blur-sm animate-backdrop-in"
            onClick={() => setPublicacionGuardada(false)}
          />
          <div
            className="fixed z-[70] top-[40px] left-1/2 -translate-x-1/2 w-full max-w-[380px] bg-[#fbf4ec] border border-[#ece0d0] rounded-[24px] shadow-[0_20px_50px_-24px_rgba(63,54,46,0.35)] flex flex-col items-center p-[30px] pb-[26px] text-center animate-panel-in"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex h-[48px] w-[48px] items-center justify-center rounded-full bg-[#2E89A6] text-white text-[26px] mb-[14px]">
              ✓
            </div>
            <h2 className="font-display font-semibold text-[18px] text-[#3F362E] mb-[6px]">
              ¡Registro guardado!
            </h2>
            <p className="text-[14px] text-[#6E6359] mb-[24px]">
              La publicación se grabó correctamente.
            </p>
            <button
              type="button"
              onClick={() => setPublicacionGuardada(false)}
              className="px-[22px] py-[9px] rounded-[14px] bg-[#D9583C] text-white font-bold text-[14px] transition hover:bg-[#c44a33]"
            >
              Aceptar
            </button>
          </div>
        </>
      )}
    </div>
  );
}
