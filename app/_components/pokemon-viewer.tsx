'use client';

import { useEffect, useState } from 'react';

const POKEMON_MIN_ID = 1;
const POKEMON_MAX_ID = 1025;

type PokemonType = {
  slot: number;
  type: { name: string; url: string };
};

type PokemonSprite = {
  front_default: string | null;
  other?: {
    'official-artwork'?: {
      front_default: string | null;
    };
  };
};

type Pokemon = {
  id: number;
  name: string;
  sprites: PokemonSprite;
  types: PokemonType[];
  height: number;
  weight: number;
};

type PokemonViewerProps = {
  initialId?: number;
};

export function PokemonViewer({
  initialId = 1,
}: PokemonViewerProps = {}) {
  const clampedInitialId = Math.min(
    Math.max(initialId, POKEMON_MIN_ID),
    POKEMON_MAX_ID,
  );

  const [id, setId] = useState(clampedInitialId);
  const [pokemon, setPokemon] = useState<Pokemon | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function fetchPokemon() {
      setLoading(true);
      setError(null);

      try {
        // Sin caché: cada navegación trae el dato actual de la PokeAPI.
        const res = await fetch(
          `https://pokeapi.co/api/v2/pokemon/${id}`,
          { cache: 'no-store' },
        );

        if (!res.ok) {
          throw new Error(`No se encontró el Pokémon #${id}`);
        }

        const data = (await res.json()) as Pokemon;
        if (!cancelled) setPokemon(data);
      } catch (err) {
        if (!cancelled) {
          setPokemon(null);
          setError(
            err instanceof Error
              ? err.message
              : 'No se pudo cargar el Pokémon.',
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    fetchPokemon();
    return () => {
      cancelled = true;
    };
  }, [id]);

  const handleAnterior = () => {
    if (id > POKEMON_MIN_ID) {
      setId((prev) => prev - 1);
    }
  };

  const handleSiguiente = () => {
    if (id < POKEMON_MAX_ID) {
      setId((prev) => prev + 1);
    }
  };

  const types = pokemon?.types.map((t) => t.type.name).join(' / ') ?? '-';
  const imageUrl =
    pokemon?.sprites.other?.['official-artwork']?.front_default ??
    pokemon?.sprites.front_default ??
    null;

  return (
    <section
      className="flex w-full max-w-md flex-col items-center gap-6 rounded-2xl border border-line bg-surface px-8 py-10 shadow-[0_4px_14px_-10px_rgba(120,90,60,0.4)]"
    >
      <div className="flex w-full items-center justify-between">
        <button
          type="button"
          onClick={handleAnterior}
          disabled={id <= POKEMON_MIN_ID}
          aria-label="Pokémon anterior"
          className="flex h-10 w-10 items-center justify-center rounded-lg bg-cream text-ink disabled:opacity-40 disabled:pointer-events-none"
        >
          ←
        </button>

        <span className="text-[14.5px] font-extrabold tracking-[0.8px] text-[#8a7c6d]">
          Pokémon #{id}
        </span>

        <button
          type="button"
          onClick={handleSiguiente}
          disabled={id >= POKEMON_MAX_ID}
          aria-label="Pokémon siguiente"
          className="flex h-10 w-10 items-center justify-center rounded-lg bg-cream text-ink disabled:opacity-40 disabled:pointer-events-none"
        >
          →
        </button>
      </div>

      {loading ? (
        <p className="text-muted">Cargando Pokémon…</p>
      ) : error ? (
        <p className="text-coral-deep text-center">{error}</p>
      ) : pokemon ? (
        <>
          {imageUrl ? (
            <img
              src={imageUrl}
              alt={pokemon.name}
              width={192}
              height={192}
              className="rounded-[24px] drop-shadow-[0_8px_24px_rgba(0,0,0,0.15)]"
              loading="lazy"
              decoding="async"
            />
          ) : (
            <div className="h-48 w-48 rounded-[24px] bg-line flex items-center justify-center text-muted">
              Sin imagen
            </div>
          )}

          <h2 className="mt-4 font-display text-[32px] font-bold text-ink capitalize">
            {pokemon.name}
          </h2>

          <p className="text-[14px] text-muted">
            Tipo: {types.charAt(0).toUpperCase() + types.slice(1)}
          </p>

          <p className="text-[13px] text-muted-2">
            Altura: {(pokemon.height / 10).toFixed(1)} m ·{' '}
            Peso: {(pokemon.weight / 10).toFixed(1)} kg
          </p>
        </>
      ) : null}
    </section>
  );
}
