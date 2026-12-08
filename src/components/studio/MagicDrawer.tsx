import { useEffect, useRef, useState } from 'react';
import { KeyRound, Loader2, Sparkles, Undo2, Wand2, X } from 'lucide-react';
import {
  fetchAiProviderStatus,
  runContextualAiGeneration,
  useAiPreferences,
  type AiProviderServerStatus,
} from '../../ai/aiPreferences';
import { applyAudioScoreToStore, applyWorldTerraformToStore, buildAudioScoreSnapshot } from '../../ai/aiAppliers';
import { buildContextualAiPrompts } from '../../ai/contextPacks';
import { getActiveStudioAiBridge, type AiStudioContextId } from '../../ai/studioBridge';
import { applyDesignPlan, buildDesignPrompts } from '../../design/designAi';
import { getDesignBridge, subscribeDesignBridge } from '../../design/designBridge';
import type { Page } from '../../design/designTypes';
import type { MakerStore } from '../../store/useMakerStore';

export type MagicTopic = 'look' | 'world' | 'character' | 'motion' | 'audio';

const TOPICS: Record<MagicTopic, { title: string; intro: string; placeholder: string; starters: string[] }> = {
  look: {
    title: 'Look and Feel',
    intro: 'Tell me the mood and I will restyle the page, or describe a new page and I will write it.',
    placeholder: 'Describe how your website should feel or what it should say...',
    starters: [
      'Make it cosy and golden, like a lantern-lit cottage at dusk',
      'Write a welcome page for my storybook about a fox who finds a lost star',
      'Spooky but friendly: purple mist, glowing titles and a wobbling heading',
      'Build an About the Author page with a warm intro and three columns',
      'Bright seaside picnic colours, round buttons and bouncy headings',
      'Turn my headings into shiny gold storybook lettering',
      'Make the title bold weathered wood lettering that looks like it is made of sticks',
      'Give the page a mid-century modern style with mustard, teal and atomic-age type',
      'Add fireflies drifting around my main heading and let the letters fade in one by one',
      'Make the title glow like a neon sign and flicker like a candle',
    ],
  },
  world: {
    title: 'World',
    intro: 'Describe a place and I will paint it into your world.',
    placeholder: 'Describe the place you want to build...',
    starters: [
      'A misty pine forest with a winding river and a cosy campfire',
      'A sleepy village of round cottages around a village green',
      'A meadow of wildflowers with a stone bridge over a stream',
      'A hilltop with a lonely lighthouse and a path of lanterns',
      'A mushroom grove glowing with fireflies at night',
    ],
  },
  character: {
    title: 'Characters',
    intro: 'Tell me who they are and I will build them. Open the Maker tab first so I can place them.',
    placeholder: 'Describe your character...',
    starters: [
      'A shy fox in a mossy green cloak who carries a tiny lantern',
      'A grumpy but kind badger baker with flour on his nose',
      'A brave little hedgehog knight with an acorn helmet',
      'A wise old owl librarian with round spectacles',
      'A cheeky squirrel in a red scarf',
    ],
  },
  motion: {
    title: 'Motion',
    intro: 'Describe a move and I will animate it. Open a character in Motion first.',
    placeholder: 'Describe the movement...',
    starters: [
      'A sleepy stretch and a big yawn',
      'A happy skip with a little spin at the end',
      'Tiptoeing carefully so nobody wakes up',
      'A big surprised jump with arms flung up',
      'A friendly wave hello',
    ],
  },
  audio: {
    title: 'Sound',
    intro: 'Describe a song or a sound effect for your story.',
    placeholder: 'Describe the music or sound...',
    starters: [
      'A gentle music-box lullaby for the bedtime page',
      'A twinkle sound when you find treasure',
      'Soft woodland ambience with crickets and a distant owl',
      'A playful marching tune for a parade of ducks',
      'A mysterious harp melody for a hidden door',
    ],
  },
};

const CONTEXT_FOR: Record<MagicTopic, AiStudioContextId> = {
  look: 'interface',
  world: 'world',
  character: 'character',
  motion: 'motion',
  audio: 'audio',
};

function providerReady(prefsProvider: string, status: AiProviderServerStatus | null): boolean {
  if (prefsProvider === 'local') return true;
  if (!status) return false;
  return prefsProvider === 'gemini' ? status.geminiConfigured : status.openaiCompatConfigured;
}

function KeySetup({
  defaultUrl,
  defaultModel,
  onSaved,
  onCancel,
}: {
  defaultUrl: string;
  defaultModel: string;
  onSaved: (url: string, model: string) => void;
  onCancel?: () => void;
}) {
  const [url, setUrl] = useState(defaultUrl);
  const [model, setModel] = useState(defaultModel);
  const [key, setKey] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const save = async () => {
    setBusy(true);
    setError('');
    try {
      const res = await fetch('/api/ai/key', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ apiKey: key }),
      });
      const json = (await res.json().catch(() => null)) as { error?: string } | null;
      if (!res.ok) throw new Error(json?.error ?? 'Could not save the key.');
      onSaved(url.trim() || defaultUrl, model.trim() || defaultModel);
      setKey('');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not save the key.');
    } finally {
      setBusy(false);
    }
  };

  const field =
    'w-full rounded-xl border border-[#f3ead3]/20 bg-[#0e1d18] px-3 py-2 text-sm text-[#f3ead3] placeholder:text-[#f3ead3]/40 focus-visible:outline-2 focus-visible:outline-[#f2b84b]';

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        void save();
      }}
      className="flex flex-col gap-3 rounded-2xl border border-[#f2b84b]/40 bg-[#0e1d18]/70 p-4"
    >
      <div className="flex items-center gap-2">
        <KeyRound className="size-5 text-[#f2b84b]" aria-hidden="true" />
        <h3 className="font-serif text-lg font-bold">Connect your AI</h3>
      </div>
      <p className="text-sm leading-relaxed text-[#f3ead3]/80">
        Paste your CheaperInference details once. I will remember them on this computer.
      </p>
      <label className="flex flex-col gap-1 text-xs font-semibold">
        Web address
        <input className={field} value={url} onChange={(e) => setUrl(e.target.value)} inputMode="url" autoComplete="off" />
      </label>
      <label className="flex flex-col gap-1 text-xs font-semibold">
        Model
        <input className={field} value={model} onChange={(e) => setModel(e.target.value)} autoComplete="off" />
      </label>
      <label className="flex flex-col gap-1 text-xs font-semibold">
        API key
        <input
          className={field}
          type="password"
          value={key}
          onChange={(e) => setKey(e.target.value)}
          placeholder="Paste your key"
          autoComplete="off"
        />
      </label>
      {error && (
        <p role="alert" className="text-sm text-[#ff9aa0]">
          {error}
        </p>
      )}
      <div className="flex gap-2">
        <button
          type="submit"
          disabled={busy || key.trim().length < 8}
          className="flex flex-1 items-center justify-center gap-2 rounded-full bg-[#f2b84b] px-4 py-2 text-sm font-bold text-[#0e1d18] transition hover:bg-[#ffcb6b] disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f3ead3]"
        >
          {busy && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
          Save and connect
        </button>
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="rounded-full bg-[#16302a] px-4 py-2 text-sm font-bold hover:ring-2 hover:ring-[#f2b84b] focus-visible:outline-2 focus-visible:outline-[#f2b84b]"
          >
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}

export function MagicDrawer({
  store,
  open,
  topic,
  onClose,
}: {
  store: MakerStore;
  open: boolean;
  topic: MagicTopic;
  onClose: () => void;
}) {
  const [prefs, updatePrefs] = useAiPreferences();
  const [status, setStatus] = useState<AiProviderServerStatus | null>(null);
  const [editingKey, setEditingKey] = useState(false);
  const [prompt, setPrompt] = useState('');
  const [existingOnly, setExistingOnly] = useState(() => {
    try {
      return localStorage.getItem('magic-existing-only') === '1';
    } catch {
      return false;
    }
  });
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [undoPage, setUndoPage] = useState<Page | null>(null);
  const [, setBridgeTick] = useState(0);
  const areaRef = useRef<HTMLTextAreaElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const info = TOPICS[topic];

  useEffect(() => subscribeDesignBridge(() => setBridgeTick((n) => n + 1)), []);

  useEffect(() => {
    if (!open) return;
    fetchAiProviderStatus()
      .then(setStatus)
      .catch(() => setStatus(null));
    const t = window.setTimeout(() => closeRef.current?.focus(), 350);
    return () => window.clearTimeout(t);
  }, [open]);

  useEffect(() => {
    setMessage('');
    setError('');
    setUndoPage(null);
  }, [topic]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const ready = providerReady(prefs.provider, status);
  const showSetup = open && (!ready || editingKey) && status !== null;

  const onKeySaved = (url: string, model: string) => {
    updatePrefs({ provider: 'openaiCompat', openaiBaseUrl: url, openaiModel: model });
    fetchAiProviderStatus()
      .then(setStatus)
      .catch(() => undefined);
    setEditingKey(false);
  };

  const applyOutsideLook = async (data: Record<string, unknown>): Promise<string> => {
    const ctx = CONTEXT_FOR[topic];
    const bridge = getActiveStudioAiBridge();
    if (bridge && bridge.context === ctx) {
      return await bridge.applyResult(data, { modifyExisting: existingOnly });
    }
    if (topic === 'audio') return await applyAudioScoreToStore(store, data, { modifyExisting: existingOnly });
    if (topic === 'world') return applyWorldTerraformToStore(store, data, { modifyExisting: existingOnly });
    throw new Error(
      topic === 'character'
        ? 'Open the Maker tab first, so I know where to put your character.'
        : 'Open a character in Motion first, so I know who to animate.'
    );
  };

  const run = async () => {
    const request = prompt.trim();
    if (!request || busy) return;
    setBusy(true);
    setError('');
    setMessage('');
    try {
      if (topic === 'look') {
        const bridge = getDesignBridge();
        if (!bridge) throw new Error('The page editor is not open yet. Try again in a moment.');
        const before = bridge.getPage();
        const { systemPrompt, userPrompt } = buildDesignPrompts(before, request, { existingOnly });
        const res = await runContextualAiGeneration({ prefs, systemPrompt, userPrompt });
        const result = applyDesignPlan(before, res.data, { existingOnly });
        bridge.transformPage(() => ({ ...result.page, id: before.id }));
        setUndoPage(before);
        setMessage(result.summary);
      } else {
        const bridge = getActiveStudioAiBridge();
        const ctx = CONTEXT_FOR[topic];
        const snapshot =
          bridge && bridge.context === ctx
            ? bridge.getSnapshot()
            : topic === 'audio'
              ? buildAudioScoreSnapshot(store, [])
              : { projectName: store.currentProject?.name ?? 'My story' };
        const { systemPrompt, userPrompt } = buildContextualAiPrompts({
          context: ctx,
          userRequest: request,
          snapshot,
          modifyExisting: existingOnly,
        });
        const res = await runContextualAiGeneration({ prefs, systemPrompt, userPrompt });
        setMessage(await applyOutsideLook(res.data));
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'The magic fizzled. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const undo = () => {
    const bridge = getDesignBridge();
    if (!bridge || !undoPage) return;
    bridge.transformPage(() => undoPage);
    setUndoPage(null);
    setMessage('Put your page back the way it was.');
  };

  return (
    <aside
      aria-label="Magic AI"
      aria-hidden={!open}
      inert={!open}
      className={`dark absolute bottom-3 left-3 top-[5.25rem] z-40 flex w-[min(25rem,calc(100vw-1.5rem))] flex-col overflow-hidden rounded-3xl border border-[#f2b84b]/50 bg-[#16302a] text-[#f3ead3] shadow-2xl shadow-black/70 transition-all duration-500 ease-out ${
        open ? 'translate-x-0 opacity-100' : 'pointer-events-none -translate-x-[110%] opacity-0'
      }`}
    >
      <div className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-[#f2b84b]/25 to-transparent" aria-hidden="true" />
      <header className="relative flex shrink-0 items-start gap-3 px-5 pb-3 pt-5">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-[#f2b84b] text-[#0e1d18]">
          <Wand2 className="size-6" aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-semibold uppercase tracking-[0.25em] text-[#f2b84b]">Magic AI</p>
          <h2 className="font-serif text-xl font-bold leading-tight">{info.title}</h2>
        </div>
        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          aria-label="Close Magic AI"
          className="flex size-9 items-center justify-center rounded-full hover:bg-[#f3ead3]/10 focus-visible:outline-2 focus-visible:outline-[#f2b84b]"
        >
          <X className="size-5" aria-hidden="true" />
        </button>
      </header>

      <div className="relative flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-5 pb-5">
        <p className="text-sm leading-relaxed text-[#f3ead3]/85">{info.intro}</p>

        {showSetup ? (
          <KeySetup
            defaultUrl={prefs.openaiBaseUrl}
            defaultModel={prefs.openaiModel}
            onSaved={onKeySaved}
            onCancel={ready ? () => setEditingKey(false) : undefined}
          />
        ) : (
          <>
            <section aria-labelledby="magic-starters" className="flex flex-col gap-2">
              <h3 id="magic-starters" className="text-xs font-semibold uppercase tracking-wider text-[#f2b84b]">
                Need a head start?
              </h3>
              <ul className="flex flex-col gap-1.5">
                {info.starters.map((s) => (
                  <li key={s}>
                    <button
                      type="button"
                      onClick={() => {
                        setPrompt(s);
                        areaRef.current?.focus();
                      }}
                      className="w-full rounded-xl bg-[#0e1d18]/70 px-3 py-2 text-left text-sm leading-snug transition hover:bg-[#f2b84b] hover:text-[#0e1d18] focus-visible:outline-2 focus-visible:outline-[#f2b84b]"
                    >
                      {s}
                    </button>
                  </li>
                ))}
              </ul>
            </section>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                void run();
              }}
              className="flex flex-col gap-2"
            >
              <label htmlFor="magic-prompt" className="sr-only">
                Describe what you want
              </label>
              <textarea
                id="magic-prompt"
                ref={areaRef}
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing && e.keyCode !== 229) {
                    e.preventDefault();
                    void run();
                  }
                }}
                rows={4}
                placeholder={info.placeholder}
                className="w-full resize-none rounded-2xl border border-[#f3ead3]/20 bg-[#0e1d18] px-4 py-3 text-base leading-relaxed placeholder:text-[#f3ead3]/45 focus-visible:outline-2 focus-visible:outline-[#f2b84b]"
              />
              <label className="flex cursor-pointer items-start gap-2.5 rounded-xl px-1 py-1.5 text-sm leading-snug">
                <input
                  type="checkbox"
                  checked={existingOnly}
                  onChange={(e) => {
                    setExistingOnly(e.target.checked);
                    try {
                      localStorage.setItem('magic-existing-only', e.target.checked ? '1' : '0');
                    } catch {
                      /* storage unavailable */
                    }
                  }}
                  className="mt-0.5 size-4 shrink-0 accent-[#f2b84b]"
                />
                <span>
                  <span className="font-semibold">New changes to existing only</span>
                  <span className="block text-xs text-[#f3ead3]/65">Tweak what is already here. I will not add, remove or rewrite anything else.</span>
                </span>
              </label>
              <button
                type="submit"
                disabled={busy || !prompt.trim()}
                className="flex items-center justify-center gap-2 rounded-full bg-[#f2b84b] px-5 py-3 text-base font-bold text-[#0e1d18] shadow-lg shadow-black/30 transition hover:bg-[#ffcb6b] disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f3ead3]"
              >
                {busy ? <Loader2 className="size-5 animate-spin" aria-hidden="true" /> : <Sparkles className="size-5" aria-hidden="true" />}
                {busy ? 'Working some magic...' : 'Make it magic'}
              </button>
            </form>

            <div aria-live="polite" className="flex flex-col gap-2">
              {message && (
                <div className="rounded-2xl bg-[#f2b84b]/15 px-4 py-3 text-sm leading-relaxed">
                  {message}
                  {undoPage && (
                    <button
                      type="button"
                      onClick={undo}
                      className="mt-2 flex items-center gap-1.5 rounded-full bg-[#0e1d18] px-3 py-1.5 text-xs font-bold hover:ring-2 hover:ring-[#f2b84b] focus-visible:outline-2 focus-visible:outline-[#f2b84b]"
                    >
                      <Undo2 className="size-3.5" aria-hidden="true" />
                      Undo this change
                    </button>
                  )}
                </div>
              )}
              {error && (
                <p role="alert" className="rounded-2xl bg-[#f2545b]/20 px-4 py-3 text-sm leading-relaxed">
                  {error}
                </p>
              )}
            </div>

            {ready && (
              <button
                type="button"
                onClick={() => setEditingKey(true)}
                className="mt-auto self-start text-xs text-[#f3ead3]/60 underline underline-offset-2 hover:text-[#f3ead3] focus-visible:outline-2 focus-visible:outline-[#f2b84b]"
              >
                Change AI connection
              </button>
            )}
          </>
        )}
      </div>
    </aside>
  );
}
