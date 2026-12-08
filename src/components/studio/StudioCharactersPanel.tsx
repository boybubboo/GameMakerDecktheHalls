import { Check } from 'lucide-react';
import type { MakerStore } from '../../store/useMakerStore';
import { HERO_ARCHETYPE_PRESETS, HERO_SKILL_CATALOG, resolveHeroProfile } from '../../data/heroTraits';
import type { HeroSkillId } from '../../types/maker/creatureAndHero';

export type CharacterSectionId = 'maker' | 'look' | 'personality' | 'skills';

const COLOR_FIELDS = [
  { key: 'tunic', label: 'Tunic' },
  { key: 'cloak', label: 'Cloak' },
  { key: 'hair', label: 'Hair' },
  { key: 'skin', label: 'Skin' },
] as const;

export function StudioCharactersPanel({ store, section }: { store: MakerStore; section: CharacterSectionId }) {
  const project = store.currentProject;
  if (!project) return null;
  const profile = resolveHeroProfile(project, store.customAssets);

  if (section === 'look') {
    return (
      <div className="space-y-5 p-4">
        <div>
          <label htmlFor="hero-name" className="mb-1.5 block font-serif text-base font-bold">
            Name
          </label>
          <input
            id="hero-name"
            type="text"
            value={project.heroName}
            maxLength={28}
            onChange={(e) => store.updateProject('rename hero', (p) => ({ ...p, heroName: e.target.value }), false)}
            className="w-full rounded-xl border border-[#f3ead3]/25 bg-[#0e1d18] px-3 py-2 text-base text-[#f3ead3] focus-visible:outline-2 focus-visible:outline-[#f2b84b]"
          />
        </div>

        <fieldset>
          <legend className="mb-2 font-serif text-base font-bold">Colours</legend>
          <ul className="grid grid-cols-2 gap-3">
            {COLOR_FIELDS.map((c) => (
              <li key={c.key}>
                <label className="flex items-center gap-3 rounded-xl bg-[#0e1d18]/70 p-2.5">
                  <input
                    type="color"
                    value={project.heroColors[c.key]}
                    onChange={(e) =>
                      store.updateProject(
                        `hero ${c.label.toLowerCase()} colour`,
                        (p) => ({ ...p, heroColors: { ...p.heroColors, [c.key]: e.target.value } }),
                        false
                      )
                    }
                    className="size-9 shrink-0 cursor-pointer rounded-lg border-0 bg-transparent p-0"
                  />
                  <span className="text-sm font-semibold">{c.label}</span>
                </label>
              </li>
            ))}
          </ul>
        </fieldset>

        <p className="rounded-xl bg-[#0e1d18]/60 p-3 text-sm leading-relaxed text-[#f3ead3]/75">
          The wooden stand-in shows where {project.heroName || 'your hero'} will stand. Their painted body arrives in a later step.
        </p>
      </div>
    );
  }

  if (section === 'personality') {
    return (
      <ul className="space-y-2.5 p-4">
        {HERO_ARCHETYPE_PRESETS.map((a) => {
          const chosen = profile.archetype === a.name;
          return (
            <li key={a.id}>
              <button
                type="button"
                aria-pressed={chosen}
                onClick={() =>
                  store.updateProject(`hero archetype ${a.name}`, (p) => ({ ...p, heroProfile: { ...a.profile } }))
                }
                className={`flex w-full items-start gap-3 rounded-2xl border p-3 text-left transition focus-visible:outline-2 focus-visible:outline-[#f2b84b] ${
                  chosen ? 'border-[#f2b84b] bg-[#f2b84b] text-[#0e1d18]' : 'border-[#f3ead3]/15 bg-[#0e1d18]/60 hover:border-[#f2b84b]/70'
                }`}
              >
                <span className="min-w-0 flex-1">
                  <span className="block font-serif text-base font-bold">{a.name}</span>
                  <span className={`block text-sm leading-snug ${chosen ? 'text-[#0e1d18]/85' : 'text-[#f3ead3]/70'}`}>{a.blurb}</span>
                </span>
                {chosen && <Check className="mt-1 size-5 shrink-0" aria-hidden="true" />}
              </button>
            </li>
          );
        })}
      </ul>
    );
  }

  const toggleSkill = (id: HeroSkillId) =>
    store.updateProject('toggle hero skill', (p) => {
      const current = resolveHeroProfile(p, store.customAssets);
      const has = current.skills.includes(id);
      return {
        ...p,
        heroProfile: { ...current, skills: has ? current.skills.filter((s) => s !== id) : [...current.skills, id] },
      };
    });

  return (
    <ul className="space-y-2.5 p-4">
      {HERO_SKILL_CATALOG.map((s) => {
        const on = profile.skills.includes(s.id);
        return (
          <li key={s.id}>
            <button
              type="button"
              aria-pressed={on}
              onClick={() => toggleSkill(s.id)}
              className={`flex w-full items-start gap-3 rounded-2xl border p-3 text-left transition focus-visible:outline-2 focus-visible:outline-[#f2b84b] ${
                on ? 'border-[#f2b84b] bg-[#f2b84b] text-[#0e1d18]' : 'border-[#f3ead3]/15 bg-[#0e1d18]/60 hover:border-[#f2b84b]/70'
              }`}
            >
              <span className="min-w-0 flex-1">
                <span className="block font-serif text-base font-bold">
                  {s.title}
                  {s.kind === 'flaw' && <span className="ml-2 text-xs font-semibold uppercase tracking-wide opacity-75">quirk</span>}
                </span>
                <span className={`block text-sm leading-snug ${on ? 'text-[#0e1d18]/85' : 'text-[#f3ead3]/70'}`}>{s.effectSummary}</span>
              </span>
              {on && <Check className="mt-1 size-5 shrink-0" aria-hidden="true" />}
            </button>
          </li>
        );
      })}
    </ul>
  );
}
