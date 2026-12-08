import { useEffect, useRef, useState } from 'react';
import { StudioShell } from './components/studio/StudioShell';
import { AppPasswordGate } from './components/shared/AppPasswordGate';
import { EditorShell } from './components/shared/EditorShell';
import { ProjectBrowser } from './components/shared/ProjectBrowser';
import { useMakerStore } from './store/useMakerStore';
import { hydrateCustomFonts } from './utils/customFontVault';
import { HudSvgFilters } from './utils/hudMaterials';

const TEMPLATE_NAMES: Record<string, string> = {
  scratch: 'Open Field',
  forest: 'Living Forest',
  village: 'Storybook Village',
  gallery: 'Gallery in a Forest',
  hollow: 'Tree Hollow Room',
};

export default function App() {
  const store = useMakerStore();
  const [classic, setClassic] = useState(false);
  const [fromHome, setFromHome] = useState(false);

  useEffect(() => {
    void hydrateCustomFonts();
  }, []);

  const projectId = store.currentProject?.id;
  const firstLevelId = store.currentProject?.levels[0]?.id;
  const { setWorldViewMode, enterWorldEditorScope } = store;
  useEffect(() => {
    if (!fromHome || !projectId || !firstLevelId) return;
    enterWorldEditorScope(firstLevelId);
    setWorldViewMode('3d');
  }, [fromHome, projectId, firstLevelId, enterWorldEditorScope, setWorldViewMode]);

  const updateLevelRef = useRef(store.updateLevel);
  updateLevelRef.current = store.updateLevel;
  const testCharacterAdded = useRef(false);
  const hasLevel = Boolean(store.currentLevel);
  useEffect(() => {
    if (!fromHome || !hasLevel || testCharacterAdded.current) return;
    testCharacterAdded.current = true;
    updateLevelRef.current(
      'test character',
      (lv) => ({ ...lv, hasStart: true, startPoint: { x: 0.5, y: 0.53 }, startRotation: 0 }),
      false
    );
  }, [fromHome, hasLevel]);

  if (!classic) {
    return (
      <AppPasswordGate>
        <HudSvgFilters />
        <StudioShell
          store={store}
          hasProject={Boolean(store.currentProject)}
          onOpenClassicEditor={() => setClassic(true)}
          onStart={(id) => {
            if (store.currentProject) return;
            setFromHome(true);
            store.createProject('My Storybook Site', {
              id,
              name: TEMPLATE_NAMES[id] ?? 'My World',
              symbol: 'tree',
              colorHex: '#2f5d3a',
              blurb: 'Storybook site',
            });
          }}
        />
      </AppPasswordGate>
    );
  }

  return (
    <AppPasswordGate>
      <HudSvgFilters />
      {store.currentProject ? <EditorShell store={store} /> : <ProjectBrowser store={store} />}
    </AppPasswordGate>
  );
}
