import { useState } from 'react';
import { MotionStage } from '../components/stages/MotionStage';
import { AudioStage } from '../components/stages/AudioStage';
import { VoiceStage } from '../components/stages/VoiceStage';
import { useMakerStore } from '../store/useMakerStore';

type LifeTab = 'motion' | 'voice' | 'audio';

const TABS: { id: LifeTab; label: string }[] = [
  { id: 'motion', label: 'Motion' },
  { id: 'voice', label: 'Voice' },
  { id: 'audio', label: 'Sound' },
];

export default function LifeApp() {
  const store = useMakerStore();
  const [tab, setTab] = useState<LifeTab>('motion');
  const [topEl, setTopEl] = useState<HTMLElement | null>(null);
  const [bottomEl, setBottomEl] = useState<HTMLElement | null>(null);

  return (
    <div className="flex h-screen w-screen flex-col gap-2 bg-[#0e1d18] p-3 text-[#f3ead3]">
      <nav aria-label="Life sections" className="flex shrink-0 gap-2">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            aria-pressed={tab === t.id}
            onClick={() => setTab(t.id)}
            className={`rounded-full px-4 py-2 text-sm font-bold ${
              tab === t.id ? 'bg-[#f2b84b] text-[#0e1d18]' : 'bg-[#16302a] hover:ring-2 hover:ring-[#f2b84b]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </nav>
      <div ref={setTopEl} className="shrink-0" />
      <div className="min-h-0 flex-1 overflow-hidden rounded-3xl bg-[#16302a]/95">
        {tab === 'motion' ? (
          <MotionStage store={store} topEl={topEl} bottomEl={bottomEl} ratio={16 / 9} />
        ) : tab === 'voice' ? (
          <VoiceStage store={store} />
        ) : (
          <AudioStage store={store} />
        )}
      </div>
      <div ref={setBottomEl} className="shrink-0" />
    </div>
  );
}
