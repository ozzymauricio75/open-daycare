'use client';

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { logout } from "@/app/_actions/logout";
import { currentUser, room } from "@/app/_data/feed";
import { createClient } from "@/utils/supabase/client";
import {
  BellIcon,
  ChildrenIcon,
  HomeIcon,
  LogoutIcon,
  PlusIcon,
  SunIcon,
  UserIcon,
} from "@/app/_components/icons";

const navItems = [
  { label: "Feed", href: "/", icon: HomeIcon },
  { label: "Niños", href: "/kids", icon: ChildrenIcon },
  { label: "Avisos", href: "#", icon: BellIcon },
  { label: "Mi cuenta", href: "#", icon: UserIcon },
];

const navItemStyles =
  "flex items-center gap-3 rounded-xl px-3 py-[11px] text-[14.5px]";

const navStateStyles = {
  active: "bg-coral-soft text-coral-deep font-extrabold",
  inactive: "bg-transparent text-[#6e6359] font-semibold",
};

// Cliente de Supabase para el navegador: se usa para leer la sesión real.
const supabase = createClient();

export function Sidebar({
  onNuevaPublicacion,
}: {
  onNuevaPublicacion?: () => void;
}) {
  const pathname = usePathname();
  const isKids = pathname.startsWith("/kids");

  const [sessionEmail, setSessionEmail] = useState<string | null>(null);
  const [sessionRole, setSessionRole] = useState<string | null>(null);

  useEffect(() => {
    // Muestra el correo y rol de quien inició sesión en el pie del sidebar.
    const cargarSesion = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      const email = session?.user?.email ?? null;
      setSessionEmail(email);
      setSessionRole(email ? "Staff" : null);
    };
    cargarSesion();

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        const email = session?.user?.email ?? null;
        setSessionEmail(email);
        setSessionRole(email ? "Staff" : null);
      },
    );
    return () => subscription.unsubscribe();
  }, []);

  const displayName = sessionEmail ?? currentUser.name;
  const displayInitial = sessionEmail
    ? sessionEmail.charAt(0).toUpperCase()
    : currentUser.initial;
  const displayRole = sessionRole ?? currentUser.role;

  async function handleLogout() {
    await logout();
  }

  return (
    <aside className="sticky top-0 flex h-screen w-[248px] flex-none flex-col border-r border-line bg-surface px-4 py-6">
      <Link href="#" className="flex items-center gap-[11px] px-2 pt-1 pb-[22px]">
        <span className="flex h-[38px] w-[38px] flex-none items-center justify-center rounded-xl bg-[linear-gradient(155deg,#F8C3A8,#F2937A)] text-white">
          <SunIcon />
        </span>
        <span>
          <span className="block font-display text-[17px] font-semibold leading-none text-ink">
            OpenDayCare
          </span>
          <span className="mt-0.5 block text-[11.5px] text-muted-2">
            {room.name}
          </span>
        </span>
      </Link>

      <button
        type="button"
        onClick={onNuevaPublicacion}
        className="mb-[18px] flex w-full items-center justify-center gap-2 rounded-[14px] bg-[linear-gradient(180deg,#F4977E,#EE8164)] p-3 text-[14.5px] font-extrabold text-white shadow-[0_8px_18px_-8px_rgba(238,129,100,0.75)] disabled:opacity-60 disabled:pointer-events-none"
      >
        <PlusIcon />
        Nueva publicación
      </button>

      <nav className="flex flex-1 flex-col gap-1">
        {navItems.map(({ label, href, icon: Icon }) => {
          let active = false;
          if (label === "Feed") {
            active = pathname === "/";
          } else if (label === "Niños") {
            active = isKids;
          }

          return (
            <Link
              key={label}
              href={href}
              aria-current={active ? "page" : undefined}
              className={`${navItemStyles} ${
                active ? navStateStyles.active : navStateStyles.inactive
              }`}
            >
              <Icon />
              {label}
            </Link>
          );
        })}
      </nav>

      <div className="mt-[10px] border-t border-line pt-[14px]">
        <div className="flex items-center gap-[11px] px-2 py-1.5">
          <span className="flex h-[38px] w-[38px] flex-none items-center justify-center rounded-full bg-[#F2937A] font-display text-[16px] font-semibold text-white">
            {displayInitial}
          </span>
          <div className="min-w-0 flex-1">
            <div className="text-[14px] font-extrabold text-ink truncate" title={displayName}>
              {displayName}
            </div>
            <div className="text-[12px] text-muted-2">{displayRole}</div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            title="Cerrar sesión"
            className="flex h-8 w-8 flex-none items-center justify-center rounded-[10px] bg-cream text-muted"
          >
            <LogoutIcon />
          </button>
        </div>
      </div>
    </aside>
  );
}
