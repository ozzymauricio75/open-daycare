"use server";

import { createClient } from "@/utils/supabase/server";
import { cookies } from "next/headers";

export type DbPost = {
  id: string;
  daycare_id: string;
  author_id: string;
  kind: string;
  body: string;
  image_urls: string[];
  audience_kids: string[];
  audience_all_room: boolean;
  created_at: string;
  updated_at: string;
  author_name: string;
  author_initial: string;
  author_avatar_url: string | null;
};

export async function getPosts(): Promise<{
  posts: DbPost[];
  error: string | null;
}> {
  const cookieStore = await cookies();
  const supabase = createClient(cookieStore);

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  // Sin sesión activa: feed vacío (sin error, para no romper la UI)
  if (authError || !user) {
    return { posts: [], error: null };
  }

  // Obtener la guardería del usuario
  const { data: profile } = await supabase
    .from("users")
    .select("daycare_id")
    .eq("id", user.id)
    .single();

  if (!profile?.daycare_id) {
    return { posts: [], error: null };
  }

  const { data: posts, error } = await supabase
    .from("posts")
    .select(
      `
      *,
      users!inner (
        full_name,
        avatar_url
      )
    `
    )
    .eq("daycare_id", profile.daycare_id)
    .order("created_at", { ascending: false });

  if (error) {
    return { posts: [], error: error.message };
  }

  const mapped: DbPost[] = (posts ?? []).map((post: Record<string, unknown>) => {
    type Author = { full_name?: string | null; avatar_url: string | null };
    const author =
      ((post.users as Array<Author> | undefined)?.[0] ??
        ({} as Author)) as Author;
    const fullName = (author.full_name as string | undefined) ?? "Usuario";
    return {
      id: post.id as string,
      daycare_id: post.daycare_id as string,
      author_id: post.author_id as string,
      kind: post.kind as string,
      body: post.body as string,
      image_urls: (post.image_urls as string[] | undefined) ?? [],
      audience_kids: (post.audience_kids as string[] | undefined) ?? [],
      audience_all_room: (post.audience_all_room as boolean | undefined) ?? false,
      created_at: post.created_at as string,
      updated_at: post.updated_at as string,
      author_name: fullName,
      author_initial: fullName.charAt(0).toUpperCase(),
      author_avatar_url: (author.avatar_url as string | null) ?? null,
    };
  });

  return { posts: mapped, error: null };
}
