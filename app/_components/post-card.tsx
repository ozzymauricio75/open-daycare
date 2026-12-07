"use client";

import { useCallback, useRef, useState } from "react";

import { POST_KIND_LABELS, type PostKind } from "@/app/_data/feed";
import { type DbPost } from "@/app/_actions/get-posts";
import { relativeTimeAgo } from "@/app/_lib/relative-time";
import {
  CommentIcon,
  HeartIcon,
  MegaphoneIcon,
} from "@/app/_components/icons";

type PostKindStyle = {
  badge: string;
  dot: string;
  label: string;
  avatar: string;
};

const postKindStyles: Record<PostKind, PostKindStyle> = {
  achievement: {
    badge: "bg-[#CFEBD8]",
    dot: "bg-achievement",
    label: "text-achievement",
    avatar: "bg-[#A9D9E8] text-[#1F7A93] font-display text-[17px] font-semibold",
  },
  activity: {
    badge: "bg-[#C7E7F1]",
    dot: "bg-activity",
    label: "text-activity",
    avatar: "bg-[#A9D9E8] text-[#1F7A93] font-display text-[17px] font-semibold",
  },
  announcement: {
    badge: "bg-[#CCD8F4]",
    dot: "bg-announcement",
    label: "text-announcement",
    avatar: "bg-[#CCD8F4] text-announcement",
  },
  meal: {
    badge: "bg-[#9A7B1E]",
    dot: "bg-[#9A7B1E]",
    label: "text-white",
    avatar: "bg-[#9A7B1E] text-white font-display text-[17px] font-semibold",
  },
  nap: {
    badge: "bg-[#E7DCF6]",
    dot: "bg-[#7B5FC0]",
    label: "text-[#7B5FC0]",
    avatar: "bg-[#E7DCF6] text-[#7B5FC0] font-display text-[17px] font-semibold",
  },
  mood: {
    badge: "bg-[#F9D2DE]",
    dot: "bg-[#C56486]",
    label: "text-[#C56486]",
    avatar: "bg-[#F9D2DE] text-[#C56486] font-display text-[17px] font-semibold",
  },
  photo: {
    badge: "bg-[#FBD8CC]",
    dot: "bg-[#D9684A]",
    label: "text-[#D9684A]",
    avatar: "bg-[#FBD8CC] text-[#D9684A] font-display text-[17px] font-semibold",
  },
};

// ✅ comp-: tipo de props con nombre, exportado para reutilización
export type PostCardProps = {
  post: DbPost;
};

// Carrusel de imágenes con soporte para swipe táctil en móvil.
function ImageCarousel({ images }: { images: string[] }) {
  const count = images.length;
  const [activeIndex, setActiveIndex] = useState(0);
  const [offset, setOffset] = useState(0);
  const [dragging, setDragging] = useState(false);
  const touchStartX = useRef(0);
  const touchCurrentX = useRef(0);

  const next = useCallback(() => setActiveIndex((i) => (i + 1) % count), [count]);
  const prev = useCallback(() => setActiveIndex((i) => (i - 1 + count) % count), [count]);

  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
    touchCurrentX.current = e.touches[0].clientX;
    setDragging(true);
  }, []);

  const handleTouchMove = useCallback((e: React.TouchEvent) => {
    if (!dragging) return;
    touchCurrentX.current = e.touches[0].clientX;
    setOffset(touchCurrentX.current - touchStartX.current);
  }, [dragging]);

  const handleTouchEnd = useCallback(() => {
    setDragging(false);
    const delta = touchCurrentX.current - touchStartX.current;
    if (delta < -40) next();
    else if (delta > 40) prev();
    setOffset(0);
  }, [next, prev]);

  const translateX = -activeIndex * 100 + (dragging ? offset / (count > 0 ? count : 1) : 0);

  return (
    <div
      className="relative mt-[14px] h-[200px] rounded-2xl border-[1.5px] border-[#DBCDBA] bg-[#F4ECE1] overflow-hidden"
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      onDragStart={(e) => e.preventDefault()}
    >
      <div
        className="flex h-full transition-transform duration-300"
        style={{
          transform: `translateX(${translateX}%)`,
          width: `${count * 100}%`,
        }}
      >
        {images.map((url) => (
          <img
            key={url}
            src={url}
            alt=""
            className="flex-none h-full object-cover"
            style={{ width: `${100 / count}%` }}
            draggable={false}
          />
        ))}
      </div>

      {count > 1 && (
        <>
          <button
            type="button"
            onClick={prev}
            aria-label="Imagen anterior"
            className="absolute left-3 top-1/2 -translate-y-1/2 h-10 w-10 rounded-full bg-black/20 flex items-center justify-center text-white hover:bg-black/40 transition"
          >
            <svg
              width={16}
              height={16}
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <line x1="15" y1="18" x2="9" y2="12" />
              <line x1="15" y1="6" x2="9" y2="12" />
            </svg>
          </button>
          <button
            type="button"
            onClick={next}
            aria-label="Siguiente imagen"
            className="absolute right-3 top-1/2 -translate-y-1/2 h-10 w-10 rounded-full bg-black/20 flex items-center justify-center text-white hover:bg-black/40 transition"
          >
            <svg
              width={16}
              height={16}
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <line x1="9" y1="18" x2="15" y2="12" />
              <line x1="9" y1="6" x2="15" y2="12" />
            </svg>
          </button>
          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-2">
            {images.map((_, i) => (
              <button
                key={i}
                type="button"
                onClick={() => setActiveIndex(i)}
                aria-label={`Imagen ${i + 1}`}
                className={`h-2 w-2 rounded-full transition ${
                  i === activeIndex ? "bg-ink" : "bg-[#3F362E]/40"
                }`}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}

export function PostCard({ post }: PostCardProps) {
  const style = postKindStyles[post.kind as PostKind] ?? postKindStyles.photo;

  const audience = post.audience_all_room
    ? "Para: toda la sala"
    : post.audience_kids.length > 0
      ? `Para: ${post.audience_kids.length} niño(s)`
      : "Para: toda la sala";

  return (
    <article className="rounded-[20px] border border-line bg-surface px-[22px] py-5 shadow-[0_4px_16px_-12px_rgba(120,90,60,0.5)]">
      <header className="mb-[14px] flex items-center gap-3">
        <span
          className={`flex h-11 w-11 flex-none items-center justify-center rounded-full ${style.avatar}`}
        >
          {post.kind === "announcement" ? (
            <MegaphoneIcon />
          ) : (
            post.author_initial
          )}
        </span>
        <div className="min-w-0 flex-1">
          <div className="font-display text-[16.5px] font-semibold text-ink">
            {post.author_name}
          </div>
          <div className="text-[12.5px] text-muted-2">
            {relativeTimeAgo(post.created_at)}
          </div>
        </div>
        <div
          className={`flex items-center gap-[7px] rounded-full px-3 py-1.5 ${style.badge}`}
        >
          <span className={`h-2 w-2 rounded-full ${style.dot}`} />
          <span
            className={`text-[12px] font-extrabold tracking-[0.5px] ${style.label}`}
          >
            {POST_KIND_LABELS[post.kind as PostKind]}
          </span>
        </div>
      </header>

      <div className="mb-[10px] text-[12.5px] text-muted-2">
        {audience}
      </div>

      <p className="text-[15.5px] leading-[1.55] text-ink-body">{post.body}</p>

      {post.image_urls.length > 0 ? (
        <ImageCarousel images={post.image_urls} />
      ) : null}

      <footer className="mt-4 flex items-center gap-[18px] border-t border-line-soft pt-[14px]">
        <span className="flex items-center gap-[7px] text-[14px] font-bold text-coral">
          <HeartIcon />
          0
        </span>
        <a
          href="#"
          className="flex items-center gap-[7px] text-[14px] font-bold text-muted"
        >
          <CommentIcon />
          0
        </a>
        <span className="flex-1" />
        <a href="#" className="text-[14px] font-extrabold text-[#C5503A]">
          Editar
        </a>
      </footer>
    </article>
  );
}
