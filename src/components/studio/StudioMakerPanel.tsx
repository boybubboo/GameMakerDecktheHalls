import { Footprints, Plus, Pencil } from 'lucide-react';
import type { MakerStore } from '../../store/useMakerStore';
import { CHARACTER_PRESETS } from '../../three/characterMaker/presets';
import type { CharacterPresetId } from '../../types/maker/character';
import type { MonsterBlueprint } from '../../types/maker/creatureAndHero';

const isMonster = (p: { id: string }) => p.id.startsWith('monster');

const CHARACTER_GROUPS: { id: string; label: string }[] = [
  { id: 'humans', label: 'People' },
  { id: 'animals', label: 'Storybook animals' },
  { id: 'creatures', label: 'Critters and aliens' },
];

interface Props {
  store: MakerStore;
  onOpenCharacter: (presetId: CharacterPresetId | null) => void;
  onOpenCreature: (blueprint: MonsterBlueprint | null) => void;
}

const cardClass =
  'flex w-full items-start gap-3 rounded-2xl border border-[#f3ead3]/15 bg-[#0e1d18]/60 p-3 text-left transition hover:border-[#f2b84b]/70 focus-visible:outline-2 focus-visible:outline-[#f2b84b]';

export function StudioMakerPanel({ store, onOpenCharacter, onOpenCreature }: Props) {
  const myCreatures = store.currentProject?.customMonsters ?? [];

  return (
    <div className="space-y-5 p-4">
      <p className="text-sm leading-relaxed text-[#f3ead3]/70">
        One maker for everyone: a two-legged woman, a four-legged horse or a monster with a dozen legs. Pick a starting point, then change anything.
      </p>

      <button type="button" onClick={() => onOpenCharacter(null)} className={cardClass}>
        <Plus className="mt-0.5 size-5 shrink-0 text-[#f2b84b]" aria-hidden="true" />
        <span>
          <span className="block font-serif text-base font-bold">New character</span>
          <span className="block text-sm leading-snug text-[#f3ead3]/70">Start blank, then shape body, legs, face, hair, coat and extras</span>
        </span>
      </button>

      {CHARACTER_GROUPS.map((g) => {
        const list = CHARACTER_PRESETS.filter((p) => p.category === g.id && !isMonster(p));
        if (list.length === 0) return null;
        return (
          <section key={g.id} aria-label={g.label}>
            <h3 className="mb-2 font-serif text-base font-bold">{g.label}</h3>
            <ul className="space-y-2">
              {list.map((p) => (
                <li key={p.id}>
                  <button type="button" onClick={() => onOpenCharacter(p.id)} className={cardClass}>
                    <span
                      className="mt-1 size-4 shrink-0 rounded-full border border-[#f3ead3]/30"
                      style={{ backgroundColor: p.accentHex }}
                      aria-hidden="true"
                    />
                    <span className="min-w-0">
                      <span className="block font-serif text-base font-bold">{p.name}</span>
                      <span className="block text-sm leading-snug text-[#f3ead3]/70">{p.subtitle}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        );
      })}

      <section aria-label="Beasts and monsters">
        <h3 className="mb-2 font-serif text-base font-bold">Beasts and monsters</h3>
        <ul className="space-y-2">
          {CHARACTER_PRESETS.filter(isMonster).map((p) => (
            <li key={p.id}>
              <button type="button" onClick={() => onOpenCharacter(p.id)} className={cardClass}>
                <span
                  className="mt-1 size-4 shrink-0 rounded-full border border-[#f3ead3]/30"
                  style={{ backgroundColor: p.accentHex }}
                  aria-hidden="true"
                />
                <span className="min-w-0">
                  <span className="block font-serif text-base font-bold">{p.name}</span>
                  <span className="block text-sm leading-snug text-[#f3ead3]/70">{p.subtitle}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </section>

      {myCreatures.length > 0 && (
        <section aria-label="My creatures">
          <h3 className="mb-2 flex items-center gap-2 font-serif text-base font-bold">
            <Footprints className="size-4 text-[#f2b84b]" aria-hidden="true" />
            My creatures
          </h3>
          <ul className="space-y-2">
            {myCreatures.map((bp) => (
              <li key={bp.id}>
                <button type="button" onClick={() => onOpenCreature(bp)} className={cardClass}>
                  <Pencil className="mt-0.5 size-4 shrink-0 text-[#f2b84b]" aria-hidden="true" />
                  <span className="font-serif text-base font-bold">{bp.name}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
