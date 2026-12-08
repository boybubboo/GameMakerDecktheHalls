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

const chipClass =
  'flex items-center gap-2 whitespace-nowrap rounded-full border border-[#f3ead3]/20 bg-[#0e1d18]/60 px-3 py-1.5 text-sm font-semibold text-[#f3ead3] transition hover:border-[#f2b84b]/70 focus-visible:outline-2 focus-visible:outline-[#f2b84b]';

type Preset = (typeof CHARACTER_PRESETS)[number];

export function StudioMakerPanel({ store, onOpenCharacter, onOpenCreature }: Props) {
  const myCreatures = store.currentProject?.customMonsters ?? [];

  const presetChip = (p: Preset) => (
    <li key={p.id}>
      <button type="button" title={p.subtitle} onClick={() => onOpenCharacter(p.id)} className={chipClass}>
        <span className="size-3 shrink-0 rounded-full border border-[#f3ead3]/30" style={{ backgroundColor: p.accentHex }} aria-hidden="true" />
        {p.name}
      </button>
    </li>
  );

  const groups = [
    ...CHARACTER_GROUPS.map((g) => ({ label: g.label, list: CHARACTER_PRESETS.filter((p) => p.category === g.id && !isMonster(p)) })),
    { label: 'Beasts and monsters', list: CHARACTER_PRESETS.filter(isMonster) },
  ].filter((g) => g.list.length > 0);

  return (
    <div className="flex max-h-44 items-start gap-6 overflow-auto rounded-2xl bg-[#16302a]/90 p-3">
      <button type="button" onClick={() => onOpenCharacter(null)} className={`${chipClass} shrink-0 border-[#f2b84b] text-[#f2b84b]`}>
        <Plus className="size-4" aria-hidden="true" />
        New character
      </button>

      {groups.map((g) => (
        <section key={g.label} aria-label={g.label} className="shrink-0">
          <h3 className="mb-1.5 font-serif text-sm font-bold">{g.label}</h3>
          <ul className="flex gap-2">{g.list.map(presetChip)}</ul>
        </section>
      ))}

      {myCreatures.length > 0 && (
        <section aria-label="My creatures" className="shrink-0">
          <h3 className="mb-1.5 flex items-center gap-2 font-serif text-sm font-bold">
            <Footprints className="size-4 text-[#f2b84b]" aria-hidden="true" />
            My creatures
          </h3>
          <ul className="flex gap-2">
            {myCreatures.map((bp) => (
              <li key={bp.id}>
                <button type="button" onClick={() => onOpenCreature(bp)} className={chipClass}>
                  <Pencil className="size-3.5 text-[#f2b84b]" aria-hidden="true" />
                  {bp.name}
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
