'use client';

import Link from 'next/link';

import { PokemonViewer } from '@/app/_components/pokemon-viewer';

export default function PokemonPage() {
  return (
    <div className="flex min-h-screen min-w-[900px] bg-cream">
      <main className="h-screen min-w-0 flex-1 overflow-y-auto">
        <div className="mx-auto w-full max-w-[760px] px-10 pt-[34px] pb-20">
          <Link
            href="/"
            className="mb-6 inline-flex items-center gap-2 rounded-xl border border-line bg-surface px-4 py-[11px] text-[14.5px] font-semibold text-ink hover:bg-line-soft transition-colors"
          >
            ← Volver al inicio
          </Link>

          <header className="mb-8">
            <h1 className="font-display text-[30px] font-semibold text-ink">
              Pokédex
            </h1>
            <p className="mt-[5px] text-[14.5px] text-muted">
              Navegá entre los Pokémon con los botones de arriba.
            </p>
          </header>

          <PokemonViewer initialId={1} />
        </div>
      </main>
    </div>
  );
}
