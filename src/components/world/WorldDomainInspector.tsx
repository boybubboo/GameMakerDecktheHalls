import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Box,
  Crosshair,
  Flower2,
  Globe,
  MapPin,
  MessageCircle,
  Mountain,
  Paintbrush,
  Pencil,
  Plus,
  Power,
  Route,
  Save,
  Shapes,
  Shield,
  Skull,
  SlidersHorizontal,
  Sparkles,
  Sprout,
  Trash2,
  Trees,
  User,
  Users,
  UserX,
  Waves,
} from 'lucide-react';
import { EntityKindMeta, ruleSentence } from '../../data/registries';
import type { MakerStore } from '../../store/useMakerStore';
import { BUSH_STARTER_RECIPES } from '../../three/foliage/bushMakerBuilder';
import { HERO_START_ENTITY_ID } from '../../types/maker';
import {
  BuildingHouseIcon,
  CharacterShapeIcon,
  PropChairIcon,
  getEntityMarkerKey,
  isBuildingEntity,
  isCharacterEntityKind,
} from './castSymbolUtils';
import type {
  BeamOrientation,
  BuildingBlockConfig,
  BuildingMaterialId,
  BuildingShapeId,
  CaveGrotto,
  CaveSurfacePresetId,
  CurveGuideConfig,
  CurveGuidePresetId,
  DirtAndRoadConfig,
  DirtNoiseKind,
  DoorConfig,
  DoorFrameShape,
  DoorLeafStyle,
  DoorOpenMode,
  DoorSlotStyle,
  EntityMaterialVariant,
  FenceStyleId,
  FloraScatterSettings,
  GrassFieldConfig,
  GrassQuality,
  LevelEntity,
  MountainNoiseType,
  MountainProfileConfig,
  ProceduralTerrainConfig,
  PropPresetId,
  RoadBorderScatterKind,
  RoadSpline,
  RockPatternKind,
  RockShapeKind,
  RoofStyleId,
  TerrainBrush,
  TerrainBrushEdgeStyle,
  TerrainBrushFalloff,
  TerrainTexturePaletteSettings,
  TerrainTextureSlotId,
  ViewportTool,
  VistaPropKind,
  WaterBodyConfig,
} from '../../types/maker';
import {
  BUILDING_MATERIALS,
  BUILDING_SHAPES,
  DEFAULT_DOOR_CONFIG,
  buildBuildingBlockMesh,
  getBuildingShapeBaseSize,
  inferRoofStyleFromMaterial,
  roofStyleToMaterial,
} from '../../three/architecture/buildingBlocks';
import { computeCurveLength } from '../../three/rendering/curveGuide';
import { renderObject3DThumbnail } from '../../three/rendering/gltfAssetManager';
import { disposeObject3D } from '../../three/islandScene';
import { WEATHERING_PRESETS } from '../../three/rendering/nodeMaterialUtils';
import {
  buildAndExportObjectDocToGlb,
  createSavePlinthObjectDoc,
  exportObjectGroupToGlbBuffer,
} from '../../three/rendering/objectMakerBuilder';
import { resolveGrassConfig } from '../../three/world/stylizedGrassSystem';
import { applyVertexPaintStrokesToObject } from '../../three/rendering/vertexPainter';
import {
  IslandTerrain,
  applyCaveSurfacePresetValues,
  applyRoadSplineToTerrain,
  applySelectedTextureElevation,
  applySlopeAutoWeathering,
  carveWaterBodyIntoTerrain,
  clearSelectedTextureMask,
  createDefaultDirtAndRoadConfig,
  createDefaultMountainConfig,
  createDefaultWaterBodies,
  createInitialTerrain,
  getEnvironmentType,
  levelBoardToWorld,
  resolveTexturePaletteSettings,
  sampleTerrainHeight,
  selectAllTickedTextureCells,
} from '../../utils/terrain';
import {
  PROCEDURAL_TERRAIN_PRESETS,
  createDefaultProceduralConfig,
  generateProceduralTerrainFromConfig,
  normalizeProceduralConfig,
} from '../../utils/world/proceduralTerrain';
import {
  PlatformerModuleInspector,
  PlatformerMovementInspector,
  SideScrollerStyleInspector,
} from './PlatformerInspectorSection';
import {
  LAND_REGION_PALETTE,
  WORLD_BORDER_GRAY,
  WORLD_TERRAIN_YELLOW,
  type WorldMapBrushMode,
} from '../../utils/world/worldMap';
import { isSavePlinthEntity } from '../../utils/world/worldMapFog';
import {
  clearDefaultTreeStyle,
  getTreeStyleChoiceCatalog,
  saveDefaultTreeStyle,
  setAutoApplyDefaultTreeStyles,
  useDefaultTreeStyles,
  type SpawnTreeCategory,
} from '../../utils/vaults/defaultTreeStyles';
import { AssetThumbnail } from '../ui/AssetThumbnail';
import { CanopyTreeInspector } from './CanopyTreeInspector';
import { FxEmitterInspector } from './FxEmitterInspector';
import { FieldLabel, MakerCard } from '../ui/MakerUI';
import {
  type AtmosphereSectionId,
  publishGuidanceFromControlEvent,
} from '../../utils/storage/editorPrefs';
import {
  ROCK_CLASS_META,
  ROCK_PATTERN_OPTIONS,
  ROCK_SHAPE_OPTIONS,
  resolveFloraScatterSettings,
} from '../../three/world/rockBuilder';
import {
  FLOWER_STARTER_RECIPES,
  PLANT_STARTER_PRESETS,
} from '../../three/foliage/plantMakerBuilder';
import {
  FX_LIBRARY_CATEGORY_LABELS,
  type FxLibraryCategory,
  type FxLibraryTemplate,
} from '../../data/fxEffectLibrary';
import { FX_DRAG_MIME } from './FxLibraryPanel';
import { AtmosphereInspectorPanel } from './AtmosphereInspectorPanel';
import {
  DrawnBrushTipShapeIcon,
  DrawnFlagLandIcon,
  DrawnFogCloudIcon,
  DrawnSavePlinthIcon,
  DrawnSculptBrushIcon,
  DrawnTextureBrushIcon,
  DrawnWaterBrushIcon,
  EMBOSSED_PANEL_CLASS,
  EMBOSSED_TAB_BASE,
  EMBOSSED_TAB_DARK,
  EMBOSSED_TAB_GREEN,
  EMBOSSED_TAB_YELLOW,
} from './DrawnWorldIcons';
import { SkeuoHoverTip } from './WorldBuilderGuide';

export interface ActiveBlockToolAdjustments {
  scaleX: number;
  scaleY: number;
  scaleZ: number;
  edgeWear: number;
  rotation: number;
  scale: number;
  archStyle?: 'arched' | 'rectangular';
  windowStyle?: 'open' | 'barred' | 'shuttered' | 'paned';
  roofStyle?: RoofStyleId;
  roofMedievalTruss?: boolean;
  beamOrientation?: BeamOrientation;
  fenceStyle?: FenceStyleId;
  doorConfig?: DoorConfig;
  materialVariant?: EntityMaterialVariant;
}

export interface WorldDomainInspectorProps {
  store: MakerStore;
  activeTool: ViewportTool;
  setTool: (t: ViewportTool) => void;
  brush: TerrainBrush;
  setBrush: (b: TerrainBrush) => void;
  brushRadius: number;
  setBrushRadius: (r: number) => void;
  activeScatterAssetId: string;
  setScatterAssetId: (id: string) => void;
  addPaletteMode: 'blocks' | 'entities';
  activeBuildShape: BuildingShapeId | 'door' | 'rusticDoor';
  setActiveBuildShape: (s: BuildingShapeId | 'door' | 'rusticDoor') => void;
  activeBuildMaterial: BuildingMaterialId;
  setActiveBuildMaterial: (m: BuildingMaterialId) => void;
  keepToolAdjustments: boolean;
  toggleKeepToolAdjustments: () => void;
  activeBlockAdjustments: ActiveBlockToolAdjustments;
  setActiveBlockAdjustments: React.Dispatch<React.SetStateAction<ActiveBlockToolAdjustments>>;
  captureEntityIntoActiveTool: (ent: LevelEntity) => void;
  curveGuideEnabled: boolean;
  setCurveGuideEnabled: React.Dispatch<React.SetStateAction<boolean>>;
  buildingCurve: CurveGuideConfig;
  setBuildingCurve: React.Dispatch<React.SetStateAction<CurveGuideConfig>>;
  curveSpan: number;
  setCurveSpan: (v: number) => void;
  curveBend: number;
  setCurveBend: (v: number) => void;
  curvePickMode: boolean;
  setCurvePickMode: React.Dispatch<React.SetStateAction<boolean>>;
  curveBlockCount: number;
  setCurveBlockCount: (v: number) => void;
  applyBuildingCurvePreset: (preset: CurveGuidePresetId, span?: number, bend?: number) => void;
  handleStampBuildingCurveBlocks: () => void;
  placementGhostSize: [number, number, number];
  onOpenChatBubbleForEntity: (entityId: string) => void;
  onTriggerFxBurst: (entityId: string) => void;
  onSaveEntityToFxLibrary: (entity: LevelEntity) => void;
  onAddVistaItem: (kind: VistaPropKind, customAssetId?: string, customLabel?: string) => void;
  atmosphereSection?: AtmosphereSectionId;
  allFxTemplates?: FxLibraryTemplate[];
  placeFxTemplateId?: string | null;
  onSelectPlaceFxTemplate?: (template: FxLibraryTemplate | null) => void;
  onQuickPlaceFxCenter?: (template: FxLibraryTemplate) => void;
  onDragStartFxTemplate?: (template: FxLibraryTemplate) => void;
  onDragEndFxTemplate?: () => void;
  isPlacingHero?: boolean;
  onStartPlaceHero?: () => void;
  embedded?: boolean;
}

export const WorldDomainInspector: React.FC<WorldDomainInspectorProps> = ({
  store,
  activeTool,
  setTool,
  brush,
  setBrush,
  brushRadius,
  setBrushRadius,
  activeScatterAssetId,
  setScatterAssetId,
  addPaletteMode,
  activeBuildShape,
  setActiveBuildShape,
  activeBuildMaterial,
  setActiveBuildMaterial,
  keepToolAdjustments,
  toggleKeepToolAdjustments,
  activeBlockAdjustments,
  setActiveBlockAdjustments,
  captureEntityIntoActiveTool,
  curveGuideEnabled,
  setCurveGuideEnabled,
  buildingCurve,
  setBuildingCurve,
  curveSpan,
  setCurveSpan,
  curveBend,
  setCurveBend,
  curvePickMode,
  setCurvePickMode,
  curveBlockCount,
  setCurveBlockCount,
  applyBuildingCurvePreset,
  handleStampBuildingCurveBlocks,
  placementGhostSize,
  onOpenChatBubbleForEntity,
  onTriggerFxBurst,
  onSaveEntityToFxLibrary,
  onAddVistaItem,
  atmosphereSection = 'skyTime',
  allFxTemplates = [],
  placeFxTemplateId = null,
  onSelectPlaceFxTemplate,
  onQuickPlaceFxCenter,
  onDragStartFxTemplate,
  onDragEndFxTemplate,
  isPlacingHero,
  onStartPlaceHero,
  embedded = false,
}) => {
  const { currentLevel, currentEntity, currentProject } = store;
  const [savingBuildingAsset, setSavingBuildingAsset] = useState(false);
  const [savedBuildingAssetNote, setSavedBuildingAssetNote] = useState<string | null>(null);
  const [newLandName, setNewLandName] = useState('');
  const [appliedTreeDefaultsNote, setAppliedTreeDefaultsNote] = useState<'current' | 'all' | null>(null);
  const [fxCategoryFilter, setFxCategoryFilter] = useState<FxLibraryCategory>('all');
  const [newDialogueLine, setNewDialogueLine] = useState('');
  const [terrainModeTab, setTerrainModeTab] = useState<'sculpt' | 'texture'>('sculpt');
  const defaultTreePrefs = useDefaultTreeStyles();

  const domain = store.activeWorldDomain;
  const controlHintBadge = domain === 'atmosphere' ? 'Atmosphere Control' : 'Control Tip';
  const terrain = useMemo(
    () => currentLevel?.terrain ?? createInitialTerrain(),
    [currentLevel?.terrain]
  );

  const elevationLimit = useMemo(() => {
    let minH = Infinity;
    let maxH = -Infinity;
    for (let i = 0; i < terrain.heights.length; i++) {
      const h = terrain.heights[i] ?? 1.15;
      if (h < minH) minH = h;
      if (h > maxH) maxH = h;
    }
    const span = Number.isFinite(minH) && Number.isFinite(maxH) ? maxH - minH : 24;
    return Math.max(30, Math.ceil(span + 6));
  }, [terrain.heights]);

  const orderedCharacterIds = useMemo(() => {
    const ids: string[] = [];
    const seen = new Set<string>();
    for (const a of store.customAssets) {
      if (a.category === 'character' && !seen.has(a.id)) {
        seen.add(a.id);
        ids.push(a.id);
      }
    }
    for (const ent of currentLevel?.entities ?? []) {
      if (isCharacterEntityKind(ent.kind)) {
        const key = getEntityMarkerKey(ent);
        if (!seen.has(key)) {
          seen.add(key);
          ids.push(key);
        }
      }
    }
    return ids;
  }, [store.customAssets, currentLevel?.entities]);

  if (!currentLevel || !currentProject) return null;

  const asideScrollClass = embedded
    ? 'w-full flex-1 min-h-0 overflow-y-auto maker-scroll p-4 space-y-4'
    : 'w-full lg:w-76 shrink-0 lg:h-full lg:min-h-0 bg-[#D3E3D0] dark:bg-[#111F16] border-t-[3px] lg:border-t-0 lg:border-l-[3px] border-[#365B43] lg:overflow-y-auto maker-scroll p-4 space-y-4';
  const asideAtmosphereClass = embedded
    ? 'w-full flex-1 min-h-0 overflow-y-auto maker-scroll p-4 space-y-4'
    : `w-full lg:w-76 shrink-0 lg:my-3 lg:mr-3 lg:h-[calc(100%-1.5rem)] lg:min-h-0 rounded-none lg:rounded-2xl lg:overflow-y-auto maker-scroll p-4 space-y-4 ${EMBOSSED_PANEL_CLASS}`;
  const asideWorldMapClass = embedded
    ? 'w-full flex-1 min-h-0 flex flex-col overflow-hidden'
    : `w-full lg:w-[236px] xl:w-[248px] shrink-0 lg:my-3 lg:mr-3 lg:h-[calc(100%-1.5rem)] lg:min-h-0 rounded-none lg:rounded-2xl flex flex-col min-h-0 overflow-hidden ${EMBOSSED_PANEL_CLASS}`;

  if (domain === 'atmosphere') {
    return (
      <aside
        onPointerDownCapture={(e) =>
          publishGuidanceFromControlEvent(e, controlHintBadge)
        }
        onFocusCapture={(e) =>
          publishGuidanceFromControlEvent(e, controlHintBadge)
        }
        className={asideAtmosphereClass}
      >
        <AtmosphereInspectorPanel
          store={store}
          section={atmosphereSection}
          onAddVistaItem={onAddVistaItem}
        />
      </aside>
    );
  }

  const envType = getEnvironmentType(currentLevel);

  // --- WORLD MAP OVERVIEW INSPECTOR ---
  if (envType === 'openWorld' && store.worldEditorScope === 'worldMap') {
    const wm = store.resolvedWorldMap;
    const regions = wm?.regions ?? [];
    const selectedRegion =
      regions.find((r) => r.code === store.selectedWorldLandCode) ?? regions[0] ?? null;

    const handleCreateLand = () => {
      const created = store.addWorldLandRegion(newLandName.trim() || undefined);
      setNewLandName('');
      if (created) {
        setTool('terrain');
      }
    };

    const handleCustomizePlinthInEditor = async (targetEntity?: LevelEntity) => {
      const existingId = targetEntity?.customAssetId ?? currentProject.savePlinthAssetId;
      const existingMeta = existingId
        ? store.customAssets.find((a) => a.id === existingId && Boolean(a.objectRecipe))
        : undefined;
      if (existingMeta) {
        store.openObjectMaker(existingMeta.id);
        return;
      }
      const doc = createSavePlinthObjectDoc();
      const { buffer, root } = await buildAndExportObjectDocToGlb(doc);
      disposeObject3D(root);
      const saved = await store.saveGeneratedAsset({
        name: 'Save / Spawn Plinth',
        category: 'prop',
        buffer,
        objectRecipe: doc,
        keepMetricScale: true,
      });
      store.updateProject(
        'link custom save plinth asset',
        (proj) => ({ ...proj, savePlinthAssetId: saved.id }),
        false
      );
      if (targetEntity) {
        store.updateEntity(
          targetEntity.id,
          'assign custom save plinth',
          (ent) => ({ ...ent, propPreset: 'savePlinth', customAssetId: saved.id }),
          false
        );
      }
      store.openObjectMaker(saved.id);
    };

    return (
      <aside
        onPointerDownCapture={(e) =>
          publishGuidanceFromControlEvent(e, controlHintBadge)
        }
        onFocusCapture={(e) =>
          publishGuidanceFromControlEvent(e, controlHintBadge)
        }
        className={asideWorldMapClass}
      >
        {/* Panel Header */}
        {!embedded && (
        <div className="shrink-0 px-3.5 py-3 border-b-2 border-[#365B43] flex items-center justify-between gap-2 bg-[#D3E3D0] dark:bg-[#111F16]">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#E6F0E4] dark:bg-[#0F1C14] border-2 border-[#365B43] flex items-center justify-center shrink-0">
              <DrawnFlagLandIcon
                size={22}
                accent={selectedRegion?.colorHex ?? WORLD_TERRAIN_YELLOW}
              />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-display font-extrabold text-slate-900 dark:text-[#F7F3E9] truncate">
                Land Inspector
              </h2>
              <div className="text-[11px] font-semibold text-slate-600 dark:text-[#9CB0A3] truncate">
                {regions.length} {regions.length === 1 ? 'Land' : 'Lands'} in world
              </div>
            </div>
          </div>
        </div>
        )}

        <div className="flex-1 min-h-0 overflow-y-auto maker-scroll p-2.5 space-y-3">
          {/* Selected Land Editor Card */}
          {selectedRegion ? (
            <div className="p-2.5 rounded-2xl bg-[#D1E2CE] dark:bg-[#0F1C14] border-2 border-[#365B43] space-y-2.5">
              <div className="flex items-center gap-1.5">
                <span
                  className="w-6 h-6 rounded-lg border-2 border-black/25 shrink-0"
                  style={{ backgroundColor: selectedRegion.colorHex }}
                />
                <input
                  type="text"
                  value={selectedRegion.name}
                  onChange={(e) =>
                    store.updateWorldLandRegion(selectedRegion.id, { name: e.target.value })
                  }
                  onFocus={() => store.setSelectedWorldLandCode(selectedRegion.code)}
                  aria-label="Land name"
                  className="flex-1 min-w-0 px-2 py-1.5 rounded-xl bg-[#E6F0E4] dark:bg-[#1B2F23] border-2 border-[#365B43] text-xs font-extrabold text-slate-900 dark:text-[#F7F3E9] outline-none focus:border-[#467355]"
                />
                <button
                  type="button"
                  onClick={() => store.deleteWorldLandRegion(selectedRegion.id)}
                  title="Remove Land"
                  aria-label="Remove Land"
                  className={`p-1.5 rounded-xl shrink-0 ${EMBOSSED_TAB_BASE} ${EMBOSSED_TAB_DARK} hover:text-rose-500`}
                >
                  <Trash2 size={13} />
                </button>
              </div>

              {/* Pick Land Color */}
              <div className="space-y-1.5">
                <div className="text-[11px] font-extrabold text-slate-700 dark:text-[#CBE0D2]">
                  Land Color
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {LAND_REGION_PALETTE.map((hex) => {
                    const chosen =
                      selectedRegion.colorHex.toUpperCase() === hex.toUpperCase();
                    return (
                      <button
                        key={hex}
                        type="button"
                        onClick={() =>
                          store.updateWorldLandRegion(selectedRegion.id, { colorHex: hex })
                        }
                        className={`w-6 h-6 rounded-lg border-2 transition-transform ${
                          chosen
                            ? 'border-slate-950 dark:border-white scale-110 shadow-xs'
                            : 'border-black/25 opacity-85 hover:opacity-100'
                        }`}
                        style={{ backgroundColor: hex }}
                        title={`Color ${hex}`}
                      />
                    );
                  })}
                </div>
              </div>

              {/* Land Size Scope */}
              <div className="flex items-center justify-between gap-2 pt-2 border-t-2 border-[#2E4D39]">
                <span className="text-[11px] font-bold text-slate-700 dark:text-[#CBE0D2]">
                  Land Size
                </span>
                <button
                  type="button"
                  onClick={() => {
                    const nextR = selectedRegion.worldRadius === 640 ? undefined : 640;
                    store.updateWorldLandRegion(selectedRegion.id, { worldRadius: nextR });
                  }}
                  className={`px-2 py-1 rounded-xl text-[11px] ${EMBOSSED_TAB_BASE} ${
                    selectedRegion.worldRadius === 640 ? EMBOSSED_TAB_GREEN : EMBOSSED_TAB_DARK
                  }`}
                  title="Switch between normal Land size or the whole world map"
                >
                  {selectedRegion.worldRadius === 640 ? 'Whole World' : 'Standard'}
                </button>
              </div>

              {/* Primary Land Actions */}
              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    store.setSelectedWorldLandCode(selectedRegion.code);
                    store.setWorldMapBrushMode('paintLand');
                    setTool('terrain');
                  }}
                  className={`px-2 py-2 rounded-xl text-[11px] inline-flex items-center justify-center gap-1 whitespace-nowrap ${EMBOSSED_TAB_BASE} ${EMBOSSED_TAB_YELLOW}`}
                >
                  <Paintbrush size={12} />
                  <span>Paint</span>
                </button>
                <button
                  type="button"
                  onClick={() => store.enterWorldEditorScope(selectedRegion.levelId)}
                  className={`px-2 py-2 rounded-xl text-[11px] inline-flex items-center justify-center gap-1 whitespace-nowrap ${EMBOSSED_TAB_BASE} ${EMBOSSED_TAB_GREEN}`}
                >
                  <span>Build Inside</span>
                  <ArrowRight size={12} />
                </button>
              </div>
            </div>
          ) : (
            <div className="p-3 rounded-2xl bg-[#D1E2CE] dark:bg-[#0F1C14] border-2 border-dashed border-[#365B43] space-y-2 text-center">
              <div className="w-10 h-10 mx-auto rounded-xl bg-[#E6F0E4] dark:bg-[#1B2F23] border-2 border-[#365B43] flex items-center justify-center">
                <DrawnFlagLandIcon size={24} accent="#2BB673" />
              </div>
              <div className="text-xs font-extrabold text-slate-900 dark:text-[#F7F3E9]">
                No Lands Yet
              </div>
              <p className="text-[11px] font-medium text-slate-600 dark:text-[#CBE0D2] leading-snug">
                Paint golden terrain on the ocean, then create your first Land!
              </p>
              <div className="flex gap-1.5 pt-1">
                <input
                  type="text"
                  value={newLandName}
                  onChange={(e) => setNewLandName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleCreateLand();
                  }}
                  placeholder="Land 1…"
                  className="flex-1 min-w-0 px-2 py-1.5 rounded-xl bg-[#E6F0E4] dark:bg-[#1B2F23] border-2 border-[#365B43] text-xs font-bold outline-none focus:border-[#467355]"
                />
                <button
                  type="button"
                  onClick={handleCreateLand}
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs shrink-0 ${EMBOSSED_TAB_BASE} ${EMBOSSED_TAB_GREEN}`}
                >
                  <Plus size={12} />
                  <span>Add</span>
                </button>
              </div>
            </div>
          )}

          {/* Switch Between Lands Quick Chips (when multiple exist) */}
          {regions.length > 1 && (
            <div className="p-2.5 rounded-2xl bg-[#D1E2CE] dark:bg-[#0F1C14] border-2 border-[#365B43] space-y-2">
              <div className="text-[11px] font-extrabold text-slate-700 dark:text-[#CBE0D2]">
                Switch Land
              </div>
              <div className="flex flex-wrap gap-1.5">
                {regions.map((reg) => {
                  const active = selectedRegion?.id === reg.id;
                  return (
                    <button
                      key={reg.id}
                      type="button"
                      onClick={() => store.setSelectedWorldLandCode(reg.code)}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-[11px] ${EMBOSSED_TAB_BASE} ${
                        active ? EMBOSSED_TAB_YELLOW : EMBOSSED_TAB_DARK
                      }`}
                    >
                      <span
                        className="w-3 h-3 rounded-full border border-black/25 shrink-0"
                        style={{ backgroundColor: reg.colorHex }}
                      />
                      <span className="max-w-[90px] truncate">{reg.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Map Fog & Save Stone */}
          <div className="p-2.5 rounded-2xl bg-[#D1E2CE] dark:bg-[#0F1C14] border-2 border-[#365B43] space-y-2">
            <div className="text-[11px] font-extrabold text-slate-700 dark:text-[#CBE0D2]">
              Adventure Map Rules
            </div>

            <label className="flex items-center justify-between gap-2 p-2 rounded-xl bg-[#E6F0E4] dark:bg-[#1B2F23] border-2 border-[#365B43] cursor-pointer">
              <span className="flex items-center gap-2 min-w-0">
                <span className="w-7 h-7 rounded-lg bg-[#38BDF8]/18 text-[#0284C7] dark:text-[#38BDF8] flex items-center justify-center shrink-0">
                  <DrawnFogCloudIcon size={16} />
                </span>
                <span className="min-w-0">
                  <span className="block text-xs font-extrabold text-slate-900 dark:text-[#F7F3E9]">
                    Fog of War
                  </span>
                  <span className="block text-[10px] font-medium text-slate-500 dark:text-[#9CB0A3] truncate">
                    Hide unseen areas
                  </span>
                </span>
              </span>
              <input
                type="checkbox"
                checked={Boolean(currentProject.worldMapFogOfWar)}
                onChange={(e) =>
                  store.updateProject('toggle map fog of war', (proj) => ({
                    ...proj,
                    worldMapFogOfWar: e.target.checked,
                  }))
                }
                className="accent-[#38BDF8] w-4 h-4 shrink-0"
              />
            </label>

            <button
              type="button"
              onClick={() => void handleCustomizePlinthInEditor()}
              className="w-full flex items-center gap-2 p-2 rounded-xl bg-[#E6F0E4] dark:bg-[#1B2F23] border-2 border-[#365B43] hover:border-[#467355] text-left transition-colors"
            >
              <span className="w-7 h-7 rounded-lg bg-[#F3C454]/20 text-amber-700 dark:text-[#F3C454] flex items-center justify-center shrink-0">
                <DrawnSavePlinthIcon size={16} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-xs font-extrabold text-slate-900 dark:text-[#F7F3E9]">
                  Save Stone
                </span>
                <span className="block text-[10px] font-medium text-slate-500 dark:text-[#9CB0A3] truncate">
                  Edit stone look
                </span>
              </span>
              <ArrowRight size={13} className="text-slate-400 shrink-0" />
            </button>
          </div>
        </div>
      </aside>
    );
  }

  const selectedEntityCustom = currentEntity?.customAssetId
    ? store.customAssets.find((a) => a.id === currentEntity.customAssetId) ?? null
    : null;

  const focusEntityCamera = (ent: LevelEntity) => {
    const [wx, wz] = levelBoardToWorld(currentLevel, ent.position);
    const wy = sampleTerrainHeight(terrain, wx, wz) + (ent.elevationY ?? 0);
    store.focusCameraOnWorldPoint({
      id: ent.id,
      x: wx,
      y: wy + 1.2,
      z: wz,
      distance: isCharacterEntityKind(ent.kind) ? 10 : 15,
    });
  };

  // --- DOMAIN: TERRAIN (SCULPT LAND & PAINT TEXTURE) ---
  if (domain === 'mountains') {
    const grassCfg = resolveGrassConfig(currentLevel.grass);
    const patchGrassEdge = (patch: Partial<GrassFieldConfig>, recordUndo = false) => {
      store.updateLevel(
        'adjust grass-to-dirt edge',
        (lvl) => ({
          ...lvl,
          grass: {
            ...resolveGrassConfig(lvl.grass),
            ...patch,
          },
        }),
        recordUndo
      );
    };

    const pal = resolveTexturePaletteSettings(terrain.texturePaletteSettings);
    const patchTexturePalette = (
      label: string,
      updater: (cur: TerrainTexturePaletteSettings) => TerrainTexturePaletteSettings,
      recordUndo = false
    ) => {
      store.updateLevel(
        label,
        (lvl) => {
          const base = lvl.terrain ?? createInitialTerrain();
          const currentPal = resolveTexturePaletteSettings(base.texturePaletteSettings);
          const nextPal = updater(currentPal);
          return {
            ...lvl,
            terrain: {
              ...base,
              texturePaletteSettings: nextPal,
            },
          };
        },
        recordUndo
      );
    };

    const handleElevationSliderChange = (
      patch: Partial<
        Pick<
          TerrainTexturePaletteSettings,
          | 'selectedElevationOffset'
          | 'selectedTopElevationOffset'
          | 'selectedBottomElevationOffset'
          | 'selectedEdgeBlend'
          | 'selectedEnvironmentGuard'
        >
      >,
      recordUndo = false
    ) => {
      store.updateLevel(
        'adjust highlighted texture altitude & blend',
        (lvl) => {
          const base = lvl.terrain ?? createInitialTerrain();
          const curPal = resolveTexturePaletteSettings(base.texturePaletteSettings);
          const nextPal: TerrainTexturePaletteSettings = {
            ...curPal,
            ...patch,
          };
          const elevated = applySelectedTextureElevation(
            { ...base, texturePaletteSettings: nextPal },
            patch
          );
          return {
            ...lvl,
            terrain: {
              ...elevated,
              texturePaletteSettings: nextPal,
            },
          };
        },
        recordUndo
      );
    };

    const handleSelectAllTickedOnLand = () => {
      store.updateLevel(
        'highlight all ticked textures on land',
        (lvl) => {
          const base = lvl.terrain ?? createInitialTerrain();
          return {
            ...lvl,
            terrain: selectAllTickedTextureCells(base),
          };
        },
        true
      );
    };

    const handleClearOrangeHighlight = () => {
      store.updateLevel(
        'clear highlighted texture selection',
        (lvl) => {
          const base = lvl.terrain ?? createInitialTerrain();
          return {
            ...lvl,
            terrain: clearSelectedTextureMask(base),
          };
        },
        true
      );
    };

    const slotToTextureBrush: Record<TerrainTextureSlotId, TerrainBrush> = {
      grass: 'paintGrass',
      dirt: 'paintDirt',
      soil: 'paintClumpyDirt',
      sand: 'paintSand',
      rocks: 'paintRock',
      snow: 'paintSnow',
      cracks: 'weatherCracks',
      pebbles: 'paintCobble',
      moss: 'paintMoss',
      leaves: 'paintLeaves',
    };

    const selectSingleTickedTexture = (slotId: TerrainTextureSlotId, keepTickedOnly = false) => {
      patchTexturePalette(
        `select ${slotId} texture`,
        (cur) => {
          const exists = Boolean(cur.tickedTextures[slotId]);
          const nextTicked: Partial<Record<TerrainTextureSlotId, boolean>> =
            keepTickedOnly || !exists ? { [slotId]: true } : {};
          return {
            ...cur,
            tickedTextures: nextTicked,
          };
        },
        true
      );
      if (brush !== 'selectTexture') {
        const currentlyTicked = Boolean(pal.tickedTextures[slotId]);
        if (keepTickedOnly || !currentlyTicked) {
          setTool('terrain');
          setBrush(slotToTextureBrush[slotId]);
        }
      }
    };

    const highlightedCellCount = useMemo(() => {
      const mask = terrain.selectedTextureBaselineMask ?? terrain.selectedTextureMask;
      if (!mask) return 0;
      let count = 0;
      for (let i = 0; i < mask.length; i++) {
        if ((mask[i] ?? 0) > 0.05) count++;
      }
      return count;
    }, [terrain.selectedTextureBaselineMask, terrain.selectedTextureMask]);

    const sculptBrushes: {
      id: TerrainBrush;
      label: string;
      subtitle: string;
      iconKind: 'raise' | 'lower' | 'smooth' | 'flatten' | 'bumpy' | 'sculptCracks' | 'erode';
      tipTitle: string;
      tipDesc: string;
    }[] = [
      {
        id: 'raiseGround',
        label: 'RAISE',
        subtitle: 'Lift Hills & Peaks',
        iconKind: 'raise',
        tipTitle: 'Raise Land',
        tipDesc: 'Click and drag to push the ground up into **HILLS**, **RIDGES**, and tall **MOUNTAIN PEAKS**! Pure sculpting — never changes your painted textures.',
      },
      {
        id: 'lowerGround',
        label: 'LOWER',
        subtitle: 'Dig Valleys & Basins',
        iconKind: 'lower',
        tipTitle: 'Lower Land',
        tipDesc: 'Click and drag to dig down into **VALLEYS**, **CANYONS**, trenches, and deep hollows without changing textures.',
      },
      {
        id: 'smoothGround',
        label: 'SMOOTH',
        subtitle: 'Soften Bumps',
        iconKind: 'smooth',
        tipTitle: 'Smooth Slopes',
        tipDesc: 'Gently rounds off sharp or jagged edges into soft, rolling **HILLS** and smooth slopes.',
      },
      {
        id: 'flattenGround',
        label: 'FLATTEN',
        subtitle: 'Level Flat Ground',
        iconKind: 'flatten',
        tipTitle: 'Flatten Ground',
        tipDesc: 'Levels the ground to a flat height where you first click — awesome for **VILLAGES**, **CASTLE TOPS**, and **PATHS**!',
      },
      {
        id: 'proceduralCrag',
        label: 'BUMPY',
        subtitle: 'Sculpt Bumps & Crags',
        iconKind: 'bumpy',
        tipTitle: 'Sculpt Bumps & Crags (Geometry Only)',
        tipDesc: 'Sculpts real 3D **BUMPS** and **CRAGGY LUMPS** on flat ground OR steep mountain walls without painting any texture!',
      },
      {
        id: 'sculptCracks',
        label: 'CRACKS',
        subtitle: 'Carve 3D Crevices',
        iconKind: 'sculptCracks',
        tipTitle: 'Sculpt 3D Cracks (Geometry Only)',
        tipDesc: 'Carves real physical **FINE CRACKS** and **FRACTURE CREVICES** directly into the ground or mountain surface without changing your painted texture!',
      },
      {
        id: 'hydraulicErosion',
        label: 'ERODE',
        subtitle: 'Carve Rain Gullies',
        iconKind: 'erode',
        tipTitle: 'Erode Gullies (Geometry Only)',
        tipDesc: 'Carves natural **RAINWATER GULLIES** and weathered channels down your mountain slopes without altering painted textures.',
      },
    ];

    const tipShapes: {
      id: TerrainBrushFalloff;
      label: string;
      caption: string;
      tipTitle: string;
      tipDesc: string;
    }[] = [
      {
        id: 'smooth',
        label: 'Smooth',
        caption: 'Gentle Slope',
        tipTitle: 'Smooth Brush Tip',
        tipDesc: 'Makes a soft **S-CURVE SLOPE** — great for natural rolling hills and valleys.',
      },
      {
        id: 'dome',
        label: 'Dome',
        caption: 'Round Hill',
        tipTitle: 'Dome Brush Tip',
        tipDesc: 'Makes a chubby **ROUNDED MOUND** — great for puffing up round hills and boulders.',
      },
      {
        id: 'peak',
        label: 'Peak',
        caption: 'Pointy Spire',
        tipTitle: 'Peak Brush Tip',
        tipDesc: 'Makes a sharp **POINTED CONE** — great for tall mountain summits and volcano peaks!',
      },
      {
        id: 'plateau',
        label: 'Plateau',
        caption: 'Flat Mesa',
        tipTitle: 'Plateau Brush Tip',
        tipDesc: 'Makes a **FLAT TOP** with steep sides — use with **RAISE** to build flat-topped mesas and stepped ledges!',
      },
    ];

    const textureBrushes: {
      id: TerrainBrush;
      slotId: TerrainTextureSlotId;
      label: string;
      subtitle: string;
      texKind:
        | 'grass'
        | 'dirt'
        | 'soil'
        | 'sand'
        | 'rocks'
        | 'snow'
        | 'cracks'
        | 'moss'
        | 'pebbles'
        | 'leaves';
      tipTitle: string;
      tipDesc: string;
    }[] = [
      {
        id: 'paintGrass',
        slotId: 'grass',
        label: 'GRASS',
        subtitle: 'Lush Green Turf',
        texKind: 'grass',
        tipTitle: 'Paint Grass',
        tipDesc: 'Paints rich green **GRASS** with crisp up-close blade grain and overhanging sod edges. Tick the top-right box to target **GRASS** with **SELECT TEXTURE**!',
      },
      {
        id: 'paintDirt',
        slotId: 'dirt',
        label: 'DIRT',
        subtitle: 'Natural Brown Earth',
        texKind: 'dirt',
        tipTitle: 'Paint Dirt',
        tipDesc: 'Paints warm natural brown **DIRT** for clearings, trails, and riverbanks. Tick the top-right box to target **DIRT** with **SELECT TEXTURE**!',
      },
      {
        id: 'paintClumpyDirt',
        slotId: 'soil',
        label: 'SOIL',
        subtitle: 'Dark Rich Farm Loam',
        texKind: 'soil',
        tipTitle: 'Paint Rich Soil',
        tipDesc: 'Paints darker, rough **SOIL** for growing fields, gardens, and damp forest earth. Tick the top-right box to target **SOIL** with **SELECT TEXTURE**!',
      },
      {
        id: 'paintSand',
        slotId: 'sand',
        label: 'SAND',
        subtitle: 'Golden Beach Sand',
        texKind: 'sand',
        tipTitle: 'Paint Sand',
        tipDesc: 'Paints warm golden **SAND** for beaches, desert dunes, and sandy coves. Tick the top-right box to target **SAND** with **SELECT TEXTURE**!',
      },
      {
        id: 'paintRock',
        slotId: 'rocks',
        label: 'ROCKS',
        subtitle: 'Grey Mountain Stone',
        texKind: 'rocks',
        tipTitle: 'Paint Rocks',
        tipDesc: 'Paints craggy grey **ROCKS** on cliffs, boulders, and mountain ridges. Tick the top-right box to target **ROCKS** with **SELECT TEXTURE**!',
      },
      {
        id: 'paintSnow',
        slotId: 'snow',
        label: 'SNOW',
        subtitle: 'Bright Alpine Snow',
        texKind: 'snow',
        tipTitle: 'Paint Snow',
        tipDesc: 'Paints sparkling white **SNOW** on high mountain peaks and winter slopes. Tick the top-right box to target **SNOW** with **SELECT TEXTURE**!',
      },
      {
        id: 'weatherCracks',
        slotId: 'cracks',
        label: 'CRACKS',
        subtitle: 'Surface Fracture Texture',
        texKind: 'cracks',
        tipTitle: 'Paint Cracks (Surface Texture)',
        tipDesc: 'Paints dark **CRACK TEXTURES** and chipped fracture patterns onto any surface. Tick the top-right box to target **CRACKS** with **SELECT TEXTURE**!',
      },
      {
        id: 'paintCobble',
        slotId: 'pebbles',
        label: 'PEBBLES',
        subtitle: 'Stony Cobble & Bed',
        texKind: 'pebbles',
        tipTitle: 'Paint Pebbles & Cobble',
        tipDesc: 'Paints rounded **PEBBLES** and stony cobble — awesome for shallow riverbeds and stone paths! Tick the top-right box to target **PEBBLES** with **SELECT TEXTURE**!',
      },
      {
        id: 'paintMoss',
        slotId: 'moss',
        label: 'MOSS',
        subtitle: 'Velvet Forest Moss',
        texKind: 'moss',
        tipTitle: 'Paint Moss',
        tipDesc: 'Paints soft green **MOSS** clumps or thin stained lichen over rocks, walls, and banks. Tick the top-right box to target **MOSS** with **SELECT TEXTURE**!',
      },
      {
        id: 'paintLeaves',
        slotId: 'leaves',
        label: 'LEAVES',
        subtitle: 'Autumn Forest Floor',
        texKind: 'leaves',
        tipTitle: 'Paint Fallen Leaves',
        tipDesc: 'Paints crunchy orange and gold **FALLEN LEAVES** under forest trees. Tick the top-right box to target **LEAVES** with **SELECT TEXTURE**!',
      },
    ];

    const brushEdgeOptions: {
      id: TerrainBrushEdgeStyle;
      label: string;
      tip: string;
    }[] = [
      { id: 'auto', label: 'AUTO', tip: 'Automatically matches the edge texture to the material you are painting (bladed for **GRASS**, craggy for **ROCKS**, clumpy for **MOSS** & **SOIL**).' },
      { id: 'bladed', label: 'BLADED', tip: 'Creates a tufted, grassy **BLADED EDGE** around your brush stroke.' },
      { id: 'craggy', label: 'CRAGGY', tip: 'Creates a jagged, chiseled **CRAGGY STONE EDGE** around your brush stroke.' },
      { id: 'clumpy', label: 'CLUMPY', tip: 'Creates organic **CLUMPY PATCHES** along the outer edge of your brush stroke.' },
      { id: 'feathered', label: 'SOFT', tip: 'Smoothly **FEATHERS** and fades the outer edge of your brush stroke.' },
      { id: 'sharp', label: 'CRISP', tip: 'Paints a clean, high-contrast **CRISP EDGE** with minimal feathering.' },
    ];

    // Determine which texture's contextual material sliders to show at the bottom of PAINT TEXTURE
    const activeTextureEntry =
      textureBrushes.find((t) => t.id === brush) ??
      textureBrushes.find((t) => Boolean(pal.tickedTextures[t.slotId])) ??
      textureBrushes[0];
    const activeSlot: TerrainTextureSlotId = activeTextureEntry.slotId;

    return (
      <aside
        onPointerDownCapture={(e) =>
          publishGuidanceFromControlEvent(e, controlHintBadge)
        }
        onFocusCapture={(e) =>
          publishGuidanceFromControlEvent(e, controlHintBadge)
        }
        className={asideScrollClass}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Mountain size={16} className="text-[#D99B26] dark:text-[#F3C454]" />
            <h2 className="text-sm font-black text-slate-900 dark:text-[#F7F3E9]">Terrain</h2>
          </div>
          <button
            type="button"
            onClick={() => store.setShowingTerrainEditor(true)}
            className="text-[11px] font-black text-[#26734D] dark:text-[#F3C454] hover:underline"
          >
            Heightmap Studio
          </button>
        </div>

        {/* TWO EMBOSSED TABS: SCULPT LAND vs PAINT TEXTURE */}
        <div className="grid grid-cols-2 gap-2 p-1.5 rounded-2xl bg-[#13261B] border-[3px] border-[#365B43]">
          <button
            type="button"
            data-testid="terrain-tab-sculpt"
            onClick={() => {
              setTerrainModeTab('sculpt');
              setTool('terrain');
              if (!sculptBrushes.some((b) => b.id === brush)) {
                setBrush('raiseGround');
              }
            }}
            className={`py-2.5 px-3 rounded-xl text-xs font-display font-black uppercase tracking-wide transition-all ${
              terrainModeTab === 'sculpt'
                ? EMBOSSED_TAB_YELLOW
                : 'bg-[#1D3526] text-[#DCE8DF] hover:text-white border-2 border-[#365B43]'
            }`}
          >
            Sculpt Land
          </button>
          <button
            type="button"
            data-testid="terrain-tab-texture"
            onClick={() => {
              setTerrainModeTab('texture');
              setTool('terrain');
              const tickedSlot = (
                Object.keys(pal.tickedTextures) as TerrainTextureSlotId[]
              ).find((k) => Boolean(pal.tickedTextures[k]));
              if (tickedSlot && brush !== 'selectTexture') {
                setBrush(slotToTextureBrush[tickedSlot]);
              } else if (
                !textureBrushes.some((b) => b.id === brush) &&
                brush !== 'selectTexture' &&
                brush !== 'eraseTexture'
              ) {
                setBrush('paintGrass');
                selectSingleTickedTexture('grass', true);
              }
            }}
            className={`py-2.5 px-3 rounded-xl text-xs font-display font-black uppercase tracking-wide transition-all ${
              terrainModeTab === 'texture'
                ? EMBOSSED_TAB_YELLOW
                : 'bg-[#1D3526] text-[#DCE8DF] hover:text-white border-2 border-[#365B43]'
            }`}
          >
            Paint Texture
          </button>
        </div>

        {/* TAB 1: SCULPT LAND (PURE GEOMETRY SCULPTING — ZERO TEXTURE CHANGES) */}
        {terrainModeTab === 'sculpt' ? (
          <div className="p-3 rounded-2xl bg-[#D1E2CE] dark:bg-[#0F1C14] border-2 border-[#365B43] space-y-3">
            <div className="flex items-center justify-between">
              <FieldLabel text="7 Pure Sculpt Brushes" />
              <span className="text-[10px] font-black uppercase text-[#26734D] dark:text-[#86EFAC]">
                Shapes Geometry Only
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {sculptBrushes.map((b) => {
                const active = activeTool === 'terrain' && brush === b.id;
                return (
                  <SkeuoHoverTip
                    key={b.id}
                    title={b.tipTitle}
                    description={b.tipDesc}
                    placement="left"
                  >
                    <button
                      type="button"
                      data-testid={`sculpt-brush-${b.id}`}
                      onClick={() => {
                        setTool('terrain');
                        setBrush(b.id);
                      }}
                      className={`w-full p-2.5 rounded-2xl border-[3px] flex items-center gap-2.5 text-left transition-all active:translate-y-[1px] ${
                        active
                          ? 'bg-[#F3C454] border-[#254230] text-[#171C18] shadow-[inset_0_2px_0_rgba(255,255,255,0.75),0_4px_0_rgba(10,20,14,0.45)]'
                          : 'bg-[#E6F0E4] dark:bg-[#182C20] border-[#365B43] text-slate-900 dark:text-[#F7F3E9] hover:border-[#F3C454] shadow-[inset_0_1px_0_rgba(255,255,255,0.18),0_3px_0_rgba(10,20,14,0.35)]'
                      }`}
                    >
                      <DrawnSculptBrushIcon kind={b.iconKind} size={42} className="shrink-0" />
                      <div className="min-w-0">
                        <div className="text-xs font-display font-black uppercase tracking-wide leading-tight">
                          {b.label}
                        </div>
                        <div
                          className={`text-[10px] font-extrabold leading-tight mt-0.5 ${
                            active ? 'text-[#254230]' : 'text-[#3C5C47] dark:text-[#9CB0A3]'
                          }`}
                        >
                          {b.subtitle}
                        </div>
                      </div>
                    </button>
                  </SkeuoHoverTip>
                );
              })}
            </div>

            {/* BRUSH TIP SHAPE (SMOOTH, DOME, PEAK, PLATEAU) */}
            <div className="pt-2 border-t-2 border-[#365B43]/50 space-y-2">
              <div className="flex items-center justify-between">
                <FieldLabel text="Brush Tip Shape" />
                <span className="text-[10px] font-bold text-[#3C5C47] dark:text-[#9CB0A3]">
                  Changes hill profile
                </span>
              </div>
              <div className="grid grid-cols-4 gap-1.5">
                {tipShapes.map((f) => {
                  const active = store.terrainBrushFalloff === f.id;
                  return (
                    <SkeuoHoverTip
                      key={f.id}
                      title={f.tipTitle}
                      description={f.tipDesc}
                      placement="left"
                    >
                      <button
                        type="button"
                        onClick={() => store.setTerrainBrushFalloff(f.id)}
                        className={`w-full py-2 px-1 rounded-2xl border-[2.5px] flex flex-col items-center justify-center gap-1 transition-all ${
                          active
                            ? 'bg-[#F3C454] border-[#254230] text-[#171C18] shadow-[inset_0_1px_0_rgba(255,255,255,0.7)]'
                            : 'bg-[#E6F0E4] dark:bg-[#182C20] border-[#365B43] text-slate-800 dark:text-[#DCE8DF] hover:border-[#F3C454]'
                        }`}
                      >
                        <DrawnBrushTipShapeIcon shape={f.id} size={28} />
                        <span className="text-[11px] font-black leading-none">{f.label}</span>
                        <span
                          className={`text-[9px] font-bold leading-none ${
                            active ? 'text-[#254230]' : 'text-[#3C5C47] dark:text-[#9CB0A3]'
                          }`}
                        >
                          {f.caption}
                        </span>
                      </button>
                    </SkeuoHoverTip>
                  );
                })}
              </div>
            </div>

            {/* BRUSH SIZE & STRENGTH */}
            <div className="pt-2 border-t-2 border-[#365B43]/50 space-y-2">
              <label className="block space-y-0.5">
                <div className="flex justify-between text-[11px] font-extrabold text-slate-800 dark:text-[#EFE9DB]">
                  <span>Brush Size</span>
                  <span className="tabular-nums text-[#3C5C47] dark:text-[#F3C454]">
                    {brushRadius.toFixed(0)}m
                  </span>
                </div>
                <input
                  type="range"
                  min={2}
                  max={36}
                  step={0.5}
                  value={brushRadius}
                  onChange={(e) => setBrushRadius(Number(e.target.value))}
                  className="w-full accent-[#F3C454]"
                />
              </label>
              <label className="block space-y-0.5">
                <div className="flex justify-between text-[11px] font-extrabold text-slate-800 dark:text-[#EFE9DB]">
                  <span>Sculpt Strength</span>
                  <span className="tabular-nums text-[#3C5C47] dark:text-[#F3C454]">
                    {Math.round(store.terrainBrushStrength * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0.15}
                  max={1.5}
                  step={0.05}
                  value={store.terrainBrushStrength}
                  onChange={(e) => store.setTerrainBrushStrength(Number(e.target.value))}
                  className="w-full accent-[#F3C454]"
                />
              </label>
            </div>

            {/* KID-FRIENDLY WEATHER ALL MOUNTAINS (RAIN & ROCKFALL) BUTTON */}
            <div className="pt-2 border-t-2 border-[#365B43]/50">
              <SkeuoHoverTip
                title="Weather All Mountains (Pure Sculpt)"
                description="Simulates thousands of years of **RAIN** and **ROCKFALL** across every mountain at once — carving natural stream gullies down cliffs and piling talus slopes without altering your painted textures!"
                placement="left"
              >
                <button
                  type="button"
                  onClick={() => store.erodeAllMountains(0.95)}
                  className={`w-full p-2.5 rounded-2xl flex items-center gap-2.5 text-left ${EMBOSSED_TAB_BASE} ${EMBOSSED_TAB_GREEN}`}
                >
                  <DrawnSculptBrushIcon kind="weatherAll" size={38} className="shrink-0" />
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-display font-black uppercase tracking-wide leading-tight">
                      Weather All Mountains
                    </div>
                    <div className="text-[10px] font-bold text-emerald-100 leading-snug mt-0.5">
                      Carves natural rain gullies &amp; slopes on all peaks (pure geometry)!
                    </div>
                  </div>
                </button>
              </SkeuoHoverTip>
            </div>
          </div>
        ) : (
          /* TAB 2: PAINT TEXTURE (MAGIC SELECT TEXTURE + 10 TEXTURE SWATCHES WITH TICK BOXES + BRUSH EDGE STYLE + ALTITUDE & TACTILE MATERIAL SLIDERS) */
          <div className="space-y-3">
            <div className="p-3 rounded-2xl bg-[#D1E2CE] dark:bg-[#0F1C14] border-2 border-[#365B43] space-y-3">
              {/* MAGIC SELECT TEXTURE BRUSH BAR */}
              <div className="space-y-2">
                <SkeuoHoverTip
                  title="Magic Select Texture Brush"
                  description="1. Tick the **CHECKBOX** in the top-right corner of any texture below (like **SNOW**, **ROCKS**, or **GRASS**). 2. Pick **SELECT TEXTURE** and paint over that area to highlight it with a **FAINT ORANGE GLOW**! 3. Use the **TEXTURE ALTITUDE & BLEND** sliders below to raise, lower, or blend ONLY that highlighted area!"
                  placement="left"
                >
                  <button
                    type="button"
                    data-testid="texture-brush-selectTexture"
                    onClick={() => {
                      setTool('terrain');
                      setBrush('selectTexture');
                    }}
                    className={`w-full p-2.5 rounded-2xl border-[3px] flex items-center gap-2.5 text-left transition-all active:translate-y-[1px] ${
                      activeTool === 'terrain' && brush === 'selectTexture'
                        ? 'bg-[#FF8C24] border-[#3B1D06] text-[#17110B] shadow-[inset_0_2px_0_rgba(255,255,255,0.75),0_4px_0_rgba(10,20,14,0.45)]'
                        : 'bg-[#2A1C11] border-[#FF8C24] text-[#FFF4E6] hover:bg-[#382516] shadow-[inset_0_1px_0_rgba(255,255,255,0.2),0_3px_0_rgba(10,20,14,0.4)]'
                    }`}
                  >
                    <DrawnTextureBrushIcon texture="selectTexture" size={40} className="shrink-0" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-xs font-display font-black uppercase tracking-wide leading-tight">
                          SELECT TEXTURE
                        </span>
                        <span
                          className={`px-1.5 py-0.5 rounded-md text-[9px] font-black uppercase ${
                            activeTool === 'terrain' && brush === 'selectTexture'
                              ? 'bg-[#3B1D06] text-[#FFD099]'
                              : 'bg-[#FF8C24]/25 text-[#FFB366]'
                          }`}
                        >
                          Orange Glow
                        </span>
                      </div>
                      <div
                        className={`text-[10px] font-extrabold leading-tight mt-0.5 ${
                          activeTool === 'terrain' && brush === 'selectTexture'
                            ? 'text-[#3B1D06]'
                            : 'text-[#F5CBA7]'
                        }`}
                      >
                        Tick textures below &amp; brush to highlight for altitude control
                      </div>
                    </div>
                  </button>
                </SkeuoHoverTip>

                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={handleSelectAllTickedOnLand}
                    className="py-1.5 px-2 rounded-xl border-2 border-[#FF8C24]/70 bg-[#2A1C11] hover:bg-[#3A2617] text-[#FFD099] text-[10px] font-black uppercase tracking-wide transition-colors"
                    title="Highlight every painted cell matching your ticked texture checkboxes with an orange glow"
                  >
                    Highlight All Ticked
                  </button>
                  <button
                    type="button"
                    onClick={handleClearOrangeHighlight}
                    disabled={highlightedCellCount === 0}
                    className={`py-1.5 px-2 rounded-xl border-2 text-[10px] font-black uppercase tracking-wide transition-colors ${
                      highlightedCellCount > 0
                        ? 'border-[#365B43] bg-[#E6F0E4] dark:bg-[#182C20] text-slate-900 dark:text-[#F7F3E9] hover:border-[#FF8C24]'
                        : 'border-[#365B43]/40 bg-[#E6F0E4]/40 dark:bg-[#182C20]/40 text-slate-400 dark:text-[#667A6E] cursor-not-allowed'
                    }`}
                  >
                    Clear Glow {highlightedCellCount > 0 ? `(${highlightedCellCount})` : ''}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between pt-1 border-t-2 border-[#365B43]/50">
                <FieldLabel text="10 Paint Textures" />
                <span className="text-[10px] font-black uppercase text-[#D97706] dark:text-[#FFB366]">
                  Tick [✓] 1 Texture
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2">
                {textureBrushes.map((t) => {
                  const active = activeTool === 'terrain' && brush === t.id;
                  const isTicked = Boolean(pal.tickedTextures[t.slotId]);
                  return (
                    <SkeuoHoverTip
                      key={t.id}
                      title={t.tipTitle}
                      description={t.tipDesc}
                      placement="left"
                    >
                      <div className="relative">
                        <button
                          type="button"
                          data-testid={`texture-brush-${t.id}`}
                          onClick={() => {
                            setTool('terrain');
                            setBrush(t.id);
                            selectSingleTickedTexture(t.slotId, true);
                          }}
                          className={`w-full p-2.5 pr-7 rounded-2xl border-[3px] flex items-center gap-2 text-left transition-all active:translate-y-[1px] ${
                            active
                              ? 'bg-[#F3C454] border-[#254230] text-[#171C18] shadow-[inset_0_2px_0_rgba(255,255,255,0.75),0_4px_0_rgba(10,20,14,0.45)]'
                              : isTicked
                              ? 'bg-[#E6F0E4] dark:bg-[#1E2E22] border-[#FF8C24] text-slate-900 dark:text-[#F7F3E9] shadow-[inset_0_1px_0_rgba(255,255,255,0.18),0_3px_0_rgba(10,20,14,0.35)]'
                              : 'bg-[#E6F0E4] dark:bg-[#182C20] border-[#365B43] text-slate-900 dark:text-[#F7F3E9] hover:border-[#F3C454] shadow-[inset_0_1px_0_rgba(255,255,255,0.18),0_3px_0_rgba(10,20,14,0.35)]'
                          }`}
                        >
                          <DrawnTextureBrushIcon texture={t.texKind} size={40} className="shrink-0" />
                          <div className="min-w-0">
                            <div className="text-xs font-display font-black uppercase tracking-wide leading-tight">
                              {t.label}
                            </div>
                            <div
                              className={`text-[10px] font-extrabold leading-tight mt-0.5 ${
                                active ? 'text-[#254230]' : 'text-[#3C5C47] dark:text-[#9CB0A3]'
                              }`}
                            >
                              {t.subtitle}
                            </div>
                          </div>
                        </button>

                        {/* Upper-Right Single-Select Tick Box */}
                        <button
                          type="button"
                          data-testid={`texture-tick-${t.slotId}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            selectSingleTickedTexture(t.slotId);
                          }}
                          title={`Tick ${t.label} (only 1 texture can be ticked at a time; paints without overwriting other textures)`}
                          aria-label={`Tick ${t.label}`}
                          className={`absolute top-1.5 right-1.5 w-5 h-5 rounded-md border-2 flex items-center justify-center text-[11px] font-black transition-all ${
                            isTicked
                              ? 'bg-[#FF8C24] border-[#2A1402] text-[#17110B] shadow-xs scale-105'
                              : 'bg-[#122117]/80 border-[#4A6B57] text-transparent hover:border-[#FF8C24]'
                          }`}
                        >
                          ✓
                        </button>
                      </div>
                    </SkeuoHoverTip>
                  );
                })}
              </div>

              {/* TEXTURE BRUSH SIZE, OPACITY & ORGANIC BRUSH EDGE STYLE (BEFORE ALTITUDE / DEPTH) */}
              <div className="pt-2 border-t-2 border-[#365B43]/50 space-y-2.5">
                <label className="block space-y-0.5">
                  <div className="flex justify-between text-[11px] font-extrabold text-slate-800 dark:text-[#EFE9DB]">
                    <span>Paint Brush Size</span>
                    <span className="tabular-nums text-[#3C5C47] dark:text-[#F3C454]">
                      {brushRadius.toFixed(0)}m
                    </span>
                  </div>
                  <input
                    type="range"
                    min={2}
                    max={36}
                    step={0.5}
                    value={brushRadius}
                    onChange={(e) => setBrushRadius(Number(e.target.value))}
                    className="w-full accent-[#F3C454]"
                  />
                </label>
                <label className="block space-y-0.5">
                  <div className="flex justify-between text-[11px] font-extrabold text-slate-800 dark:text-[#EFE9DB]">
                    <span>Paint Opacity / Strength</span>
                    <span className="tabular-nums text-[#3C5C47] dark:text-[#F3C454]">
                      {Math.round(store.terrainBrushStrength * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.15}
                    max={1.5}
                    step={0.05}
                    value={store.terrainBrushStrength}
                    onChange={(e) => store.setTerrainBrushStrength(Number(e.target.value))}
                    className="w-full accent-[#F3C454]"
                  />
                </label>

                {/* BRUSH EDGE TEXTURE & SHAPE (Right under Brush Size/Opacity, before Altitude/Depth) */}
                <div className="pt-2 border-t border-[#365B43]/40 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-black uppercase tracking-wide text-slate-800 dark:text-[#EFE9DB]">
                      Brush Outer Edge Texture
                    </span>
                    <span className="text-[10px] font-bold text-[#26734D] dark:text-[#86EFAC]">
                      Shapes stroke border
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-1">
                    {brushEdgeOptions.map((opt) => {
                      const activeEdge = pal.brushEdgeStyle === opt.id;
                      return (
                        <SkeuoHoverTip
                          key={opt.id}
                          title={`${opt.label} Brush Edge`}
                          description={opt.tip}
                          placement="left"
                        >
                          <button
                            type="button"
                            onClick={() =>
                              patchTexturePalette(
                                `set brush edge style ${opt.id}`,
                                (cur) => ({ ...cur, brushEdgeStyle: opt.id }),
                                true
                              )
                            }
                            className={`w-full py-1.5 px-1.5 rounded-xl border-2 text-[10px] font-black uppercase tracking-wide transition-all ${
                              activeEdge
                                ? 'bg-[#F3C454] border-[#254230] text-[#171C18]'
                                : 'bg-[#E6F0E4] dark:bg-[#182C20] border-[#365B43] text-slate-800 dark:text-[#DCE8DF] hover:border-[#F3C454]'
                            }`}
                          >
                            {opt.label}
                          </button>
                        </SkeuoHoverTip>
                      );
                    })}
                  </div>

                  <label className="block space-y-0.5">
                    <div className="flex justify-between text-[11px] font-extrabold text-slate-800 dark:text-[#EFE9DB]">
                      <span>Edge Texture Noise (Smooth ↔ Tufted/Craggy)</span>
                      <span className="tabular-nums text-[#3C5C47] dark:text-[#F3C454]">
                        {Math.round(pal.brushEdgeNoise * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.05}
                      value={pal.brushEdgeNoise}
                      onChange={(e) =>
                        patchTexturePalette('adjust brush edge noise', (cur) => ({
                          ...cur,
                          brushEdgeNoise: Number(e.target.value),
                        }))
                      }
                      className="w-full accent-[#2BB673]"
                    />
                  </label>

                  <label className="block space-y-0.5">
                    <div className="flex justify-between text-[11px] font-extrabold text-slate-800 dark:text-[#EFE9DB]">
                      <span>Edge Feather / Spread</span>
                      <span className="tabular-nums text-[#3C5C47] dark:text-[#F3C454]">
                        {Math.round(pal.brushEdgeSpread * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.1}
                      max={1}
                      step={0.05}
                      value={pal.brushEdgeSpread}
                      onChange={(e) =>
                        patchTexturePalette('adjust brush edge spread', (cur) => ({
                          ...cur,
                          brushEdgeSpread: Number(e.target.value),
                        }))
                      }
                      className="w-full accent-[#2BB673]"
                    />
                  </label>
                </div>
              </div>
            </div>

            {/* HIGHLIGHTED TEXTURE ALTITUDE & BLEND (FOR ORANGE-GLOW SELECTED AREA) */}
            <div className="p-3 rounded-2xl bg-[#D1E2CE] dark:bg-[#0F1C14] border-2 border-[#FF8C24] space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <FieldLabel text="Highlighted Texture Altitude & Blend" />
                <span className="px-2 py-0.5 rounded-lg bg-[#FF8C24]/20 border border-[#FF8C24]/60 text-[10px] font-black uppercase text-[#D97706] dark:text-[#FFB366]">
                  {highlightedCellCount > 0 ? `${highlightedCellCount} Glowing` : 'Brush or Highlight'}
                </span>
              </div>
              <p className="text-[11px] font-bold text-[#3C5C47] dark:text-[#E5C8A8] leading-snug">
                Raises or lowers **ONLY** the area highlighted with the **ORANGE GLOW** ({Object.entries(pal.tickedTextures).filter(([, v]) => Boolean(v)).map(([k]) => k.toUpperCase()).join(', ') || activeSlot.toUpperCase()}) and blends its border into neighboring textures!
              </p>

              <label className="block space-y-0.5">
                <div className="flex justify-between text-[11px] font-extrabold text-slate-800 dark:text-[#EFE9DB]">
                  <span>Highlighted Texture Altitude</span>
                  <span className="tabular-nums text-[#D97706] dark:text-[#FFB366]">
                    {pal.selectedElevationOffset > 0 ? '+' : ''}
                    {pal.selectedElevationOffset.toFixed(2)}m
                  </span>
                </div>
                <input
                  type="range"
                  min={-elevationLimit}
                  max={elevationLimit}
                  step={0.1}
                  value={Math.max(-elevationLimit, Math.min(elevationLimit, pal.selectedElevationOffset))}
                  onChange={(e) =>
                    handleElevationSliderChange({
                      selectedElevationOffset: Number(e.target.value),
                    })
                  }
                  onPointerUp={() =>
                    handleElevationSliderChange(
                      { selectedElevationOffset: pal.selectedElevationOffset },
                      true
                    )
                  }
                  className="w-full accent-[#FF8C24]"
                />
              </label>

              <label className="block space-y-0.5">
                <div className="flex justify-between text-[11px] font-extrabold text-slate-800 dark:text-[#EFE9DB]">
                  <span>Texture Top Elevation</span>
                  <span className="tabular-nums text-[#D97706] dark:text-[#FFB366]">
                    {pal.selectedTopElevationOffset > 0 ? '+' : ''}
                    {pal.selectedTopElevationOffset.toFixed(2)}m
                  </span>
                </div>
                <input
                  type="range"
                  data-testid="texture-top-elevation-slider"
                  min={-elevationLimit}
                  max={elevationLimit}
                  step={0.1}
                  value={Math.max(-elevationLimit, Math.min(elevationLimit, pal.selectedTopElevationOffset))}
                  onChange={(e) =>
                    handleElevationSliderChange({
                      selectedTopElevationOffset: Number(e.target.value),
                    })
                  }
                  onPointerUp={() =>
                    handleElevationSliderChange(
                      { selectedTopElevationOffset: pal.selectedTopElevationOffset },
                      true
                    )
                  }
                  className="w-full accent-[#FF8C24]"
                />
              </label>

              <label className="block space-y-0.5">
                <div className="flex justify-between text-[11px] font-extrabold text-slate-800 dark:text-[#EFE9DB]">
                  <span>Texture Bottom Elevation</span>
                  <span className="tabular-nums text-[#D97706] dark:text-[#FFB366]">
                    {pal.selectedBottomElevationOffset > 0 ? '+' : ''}
                    {pal.selectedBottomElevationOffset.toFixed(2)}m
                  </span>
                </div>
                <input
                  type="range"
                  data-testid="texture-bottom-elevation-slider"
                  min={-elevationLimit}
                  max={elevationLimit}
                  step={0.1}
                  value={Math.max(-elevationLimit, Math.min(elevationLimit, pal.selectedBottomElevationOffset))}
                  onChange={(e) =>
                    handleElevationSliderChange({
                      selectedBottomElevationOffset: Number(e.target.value),
                    })
                  }
                  onPointerUp={() =>
                    handleElevationSliderChange(
                      { selectedBottomElevationOffset: pal.selectedBottomElevationOffset },
                      true
                    )
                  }
                  className="w-full accent-[#FF8C24]"
                />
              </label>

              <label className="block space-y-0.5">
                <div className="flex justify-between text-[11px] font-extrabold text-slate-800 dark:text-[#EFE9DB]">
                  <span>Edge Blend (Crisp Lip ↔ Blurred Fade)</span>
                  <span className="tabular-nums text-[#3C5C47] dark:text-[#F3C454]">
                    {pal.selectedEdgeBlend <= 0.25
                      ? 'Crisp Lip'
                      : pal.selectedEdgeBlend >= 0.72
                      ? 'Smooth Blur'
                      : `${Math.round(pal.selectedEdgeBlend * 100)}%`}
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.04}
                  value={pal.selectedEdgeBlend}
                  onChange={(e) =>
                    handleElevationSliderChange({
                      selectedEdgeBlend: Number(e.target.value),
                    })
                  }
                  onMouseUp={() =>
                    handleElevationSliderChange(
                      { selectedEdgeBlend: pal.selectedEdgeBlend },
                      true
                    )
                  }
                  className="w-full accent-[#FF8C24]"
                />
              </label>

              <label className="block space-y-0.5">
                <div className="flex justify-between text-[11px] font-extrabold text-slate-800 dark:text-[#EFE9DB]">
                  <span>Neighbor &amp; Environment Guard</span>
                  <span className="tabular-nums text-[#3C5C47] dark:text-[#86EFAC]">
                    {Math.round(pal.selectedEnvironmentGuard * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={pal.selectedEnvironmentGuard}
                  onChange={(e) =>
                    handleElevationSliderChange({
                      selectedEnvironmentGuard: Number(e.target.value),
                    })
                  }
                  onMouseUp={() =>
                    handleElevationSliderChange(
                      { selectedEnvironmentGuard: pal.selectedEnvironmentGuard },
                      true
                    )
                  }
                  className="w-full accent-[#2BB673]"
                />
                <span className="block text-[10px] font-semibold text-[#3C5C47] dark:text-[#9CB0A3]">
                  Protects competing neighbor textures, steep cliffs &amp; water edges from distortion.
                </span>
              </label>
            </div>

            {/* CONTEXTUAL UP-CLOSE TEXTURE STYLE & TACTILE FEEL SLIDERS */}
            <div className="p-3 rounded-2xl bg-[#D1E2CE] dark:bg-[#0F1C14] border-2 border-[#365B43] space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <FieldLabel text={`${activeTextureEntry.label} Up-Close Style & Feel`} />
                <span className="text-[10px] font-black uppercase text-[#26734D] dark:text-[#F3C454]">
                  In-Game Detail
                </span>
              </div>

              {activeSlot === 'snow' && (
                <>
                  <label className="block space-y-0.5">
                    <div className="flex justify-between text-[11px] font-extrabold text-slate-800 dark:text-[#EFE9DB]">
                      <span>Snow Look (Flat Powder ↔ Melted Slush ↔ Icy)</span>
                      <span className="tabular-nums text-[#38BDF8]">
                        {pal.snow.finish < 0.33
                          ? 'Soft Powder'
                          : pal.snow.finish < 0.68
                          ? 'Melted Specular'
                          : 'Icy Glaze'}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.04}
                      value={pal.snow.finish}
                      onChange={(e) =>
                        patchTexturePalette('adjust snow finish', (cur) => ({
                          ...cur,
                          snow: { ...cur.snow, finish: Number(e.target.value) },
                        }))
                      }
                      className="w-full accent-[#38BDF8]"
                    />
                  </label>
                  <label className="block space-y-0.5">
                    <div className="flex justify-between text-[11px] font-extrabold text-slate-800 dark:text-[#EFE9DB]">
                      <span>Sun Sparkle &amp; Specular Glint</span>
                      <span className="tabular-nums text-[#38BDF8]">
                        {Math.round(pal.snow.sparkle * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.04}
                      value={pal.snow.sparkle}
                      onChange={(e) =>
                        patchTexturePalette('adjust snow sparkle', (cur) => ({
                          ...cur,
                          snow: { ...cur.snow, sparkle: Number(e.target.value) },
                        }))
                      }
                      className="w-full accent-[#38BDF8]"
                    />
                  </label>
                  <label className="block space-y-0.5">
                    <div className="flex justify-between text-[11px] font-extrabold text-slate-800 dark:text-[#EFE9DB]">
                      <span>Wind Drift Relief &amp; Bumps</span>
                      <span className="tabular-nums text-[#38BDF8]">
                        {Math.round(pal.snow.relief * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.04}
                      value={pal.snow.relief}
                      onChange={(e) =>
                        patchTexturePalette('adjust snow drift relief', (cur) => ({
                          ...cur,
                          snow: { ...cur.snow, relief: Number(e.target.value) },
                        }))
                      }
                      className="w-full accent-[#38BDF8]"
                    />
                  </label>
                </>
              )}

              {activeSlot === 'moss' && (
                <>
                  <label className="block space-y-0.5">
                    <div className="flex justify-between text-[11px] font-extrabold text-slate-800 dark:text-[#EFE9DB]">
                      <span>Moss Type (Smooth Clumps ↔ Stained Lichen ↔ Fuzzy)</span>
                      <span className="tabular-nums text-[#2BB673]">
                        {pal.moss.style < 0.34
                          ? 'Smooth Clumps'
                          : pal.moss.style < 0.68
                          ? 'Stained Lichen'
                          : 'Fuzzy Carpet'}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.04}
                      value={pal.moss.style}
                      onChange={(e) =>
                        patchTexturePalette('adjust moss style', (cur) => ({
                          ...cur,
                          moss: { ...cur.moss, style: Number(e.target.value) },
                        }))
                      }
                      className="w-full accent-[#2BB673]"
                    />
                  </label>
                  <label className="block space-y-0.5">
                    <div className="flex justify-between text-[11px] font-extrabold text-slate-800 dark:text-[#EFE9DB]">
                      <span>Clump Hue Range (Deep Emerald ↔ Golden Lichen)</span>
                      <span className="tabular-nums text-[#2BB673]">
                        {Math.round(pal.moss.hueShift * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.04}
                      value={pal.moss.hueShift}
                      onChange={(e) =>
                        patchTexturePalette('adjust moss hue shift', (cur) => ({
                          ...cur,
                          moss: { ...cur.moss, hueShift: Number(e.target.value) },
                        }))
                      }
                      className="w-full accent-[#2BB673]"
                    />
                  </label>
                  <label className="block space-y-0.5">
                    <div className="flex justify-between text-[11px] font-extrabold text-slate-800 dark:text-[#EFE9DB]">
                      <span>Clump Cushion Size &amp; Spread</span>
                      <span className="tabular-nums text-[#2BB673]">
                        {Math.round(pal.moss.clumpSpread * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.04}
                      value={pal.moss.clumpSpread}
                      onChange={(e) =>
                        patchTexturePalette('adjust moss clump spread', (cur) => ({
                          ...cur,
                          moss: { ...cur.moss, clumpSpread: Number(e.target.value) },
                        }))
                      }
                      className="w-full accent-[#2BB673]"
                    />
                  </label>
                  <label className="block space-y-0.5">
                    <div className="flex justify-between text-[11px] font-extrabold text-slate-800 dark:text-[#EFE9DB]">
                      <span>Fuzzy Micro-Bump</span>
                      <span className="tabular-nums text-[#2BB673]">
                        {Math.round(pal.moss.fuzziness * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.04}
                      value={pal.moss.fuzziness}
                      onChange={(e) =>
                        patchTexturePalette('adjust moss fuzziness', (cur) => ({
                          ...cur,
                          moss: { ...cur.moss, fuzziness: Number(e.target.value) },
                        }))
                      }
                      className="w-full accent-[#2BB673]"
                    />
                  </label>
                </>
              )}

              {activeSlot === 'rocks' && (
                <>
                  <label className="block space-y-0.5">
                    <div className="flex justify-between text-[11px] font-extrabold text-slate-800 dark:text-[#EFE9DB]">
                      <span>Rock Pattern (Craggy ↔ Smooth ↔ Stratified ↔ Cartoon)</span>
                      <span className="tabular-nums text-[#F3C454]">
                        {pal.rocks.style < 0.24
                          ? 'Craggy Alpine'
                          : pal.rocks.style < 0.52
                          ? 'Smooth Stone'
                          : pal.rocks.style < 0.78
                          ? 'Stratified Layers'
                          : 'Cartoon Pattern'}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.04}
                      value={pal.rocks.style}
                      onChange={(e) =>
                        patchTexturePalette('adjust rock style', (cur) => ({
                          ...cur,
                          rocks: { ...cur.rocks, style: Number(e.target.value) },
                        }))
                      }
                      className="w-full accent-[#F3C454]"
                    />
                  </label>
                  <label className="block space-y-0.5">
                    <div className="flex justify-between text-[11px] font-extrabold text-slate-800 dark:text-[#EFE9DB]">
                      <span>Surface Sheen (Matte Stone ↔ Reflective Wet)</span>
                      <span className="tabular-nums text-[#F3C454]">
                        {Math.round(pal.rocks.reflectivity * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.04}
                      value={pal.rocks.reflectivity}
                      onChange={(e) =>
                        patchTexturePalette('adjust rock reflectivity', (cur) => ({
                          ...cur,
                          rocks: { ...cur.rocks, reflectivity: Number(e.target.value) },
                        }))
                      }
                      className="w-full accent-[#F3C454]"
                    />
                  </label>
                  <label className="block space-y-0.5">
                    <div className="flex justify-between text-[11px] font-extrabold text-slate-800 dark:text-[#EFE9DB]">
                      <span>3D Crag &amp; Crevice Relief</span>
                      <span className="tabular-nums text-[#F3C454]">
                        {Math.round(pal.rocks.relief * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.04}
                      value={pal.rocks.relief}
                      onChange={(e) =>
                        patchTexturePalette('adjust rock relief', (cur) => ({
                          ...cur,
                          rocks: { ...cur.rocks, relief: Number(e.target.value) },
                        }))
                      }
                      className="w-full accent-[#F3C454]"
                    />
                  </label>
                </>
              )}

              {activeSlot === 'cracks' && (
                <>
                  <label className="block space-y-0.5">
                    <div className="flex justify-between text-[11px] font-extrabold text-slate-800 dark:text-[#EFE9DB]">
                      <span>Crack Pattern (Hairline ↔ Deep Chipped ↔ Spreading)</span>
                      <span className="tabular-nums text-[#F3C454]">
                        {pal.cracks.pattern < 0.34
                          ? 'Hairline Fine'
                          : pal.cracks.pattern < 0.68
                          ? 'Deep Chipped'
                          : 'Wide Spreading'}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.04}
                      value={pal.cracks.pattern}
                      onChange={(e) =>
                        patchTexturePalette('adjust crack pattern', (cur) => ({
                          ...cur,
                          cracks: { ...cur.cracks, pattern: Number(e.target.value) },
                        }))
                      }
                      className="w-full accent-[#F3C454]"
                    />
                  </label>
                  <label className="block space-y-0.5">
                    <div className="flex justify-between text-[11px] font-extrabold text-slate-800 dark:text-[#EFE9DB]">
                      <span>Crevice Darkness &amp; Depth</span>
                      <span className="tabular-nums text-[#F3C454]">
                        {Math.round(pal.cracks.depthDarkness * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.04}
                      value={pal.cracks.depthDarkness}
                      onChange={(e) =>
                        patchTexturePalette('adjust crack darkness', (cur) => ({
                          ...cur,
                          cracks: { ...cur.cracks, depthDarkness: Number(e.target.value) },
                        }))
                      }
                      className="w-full accent-[#F3C454]"
                    />
                  </label>
                  <label className="block space-y-0.5">
                    <div className="flex justify-between text-[11px] font-extrabold text-slate-800 dark:text-[#EFE9DB]">
                      <span>Chipped Edge Width</span>
                      <span className="tabular-nums text-[#F3C454]">
                        {Math.round(pal.cracks.chipWidth * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.04}
                      value={pal.cracks.chipWidth}
                      onChange={(e) =>
                        patchTexturePalette('adjust crack chip width', (cur) => ({
                          ...cur,
                          cracks: { ...cur.cracks, chipWidth: Number(e.target.value) },
                        }))
                      }
                      className="w-full accent-[#F3C454]"
                    />
                  </label>
                </>
              )}

              {activeSlot === 'pebbles' && (
                <>
                  <label className="block space-y-0.5">
                    <div className="flex justify-between text-[11px] font-extrabold text-slate-800 dark:text-[#EFE9DB]">
                      <span>Pebble Shape (Crushed Gravel ↔ Smooth River Stones)</span>
                      <span className="tabular-nums text-[#F3C454]">
                        {pal.pebbles.smoothness < 0.4 ? 'Rough Gravel' : 'Smooth Stones'}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.04}
                      value={pal.pebbles.smoothness}
                      onChange={(e) =>
                        patchTexturePalette('adjust pebble smoothness', (cur) => ({
                          ...cur,
                          pebbles: { ...cur.pebbles, smoothness: Number(e.target.value) },
                        }))
                      }
                      className="w-full accent-[#F3C454]"
                    />
                  </label>
                  <label className="block space-y-0.5">
                    <div className="flex justify-between text-[11px] font-extrabold text-slate-800 dark:text-[#EFE9DB]">
                      <span>Size Mix (Random Mixed Sizes ↔ Uniform Size)</span>
                      <span className="tabular-nums text-[#F3C454]">
                        {pal.pebbles.sizeUniformity < 0.5 ? 'Mixed Sizes' : 'Uniform Size'}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.04}
                      value={pal.pebbles.sizeUniformity}
                      onChange={(e) =>
                        patchTexturePalette('adjust pebble size uniformity', (cur) => ({
                          ...cur,
                          pebbles: { ...cur.pebbles, sizeUniformity: Number(e.target.value) },
                        }))
                      }
                      className="w-full accent-[#F3C454]"
                    />
                  </label>
                  <label className="block space-y-0.5">
                    <div className="flex justify-between text-[11px] font-extrabold text-slate-800 dark:text-[#EFE9DB]">
                      <span>Stone Packing Density</span>
                      <span className="tabular-nums text-[#F3C454]">
                        {Math.round(pal.pebbles.density * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.04}
                      value={pal.pebbles.density}
                      onChange={(e) =>
                        patchTexturePalette('adjust pebble density', (cur) => ({
                          ...cur,
                          pebbles: { ...cur.pebbles, density: Number(e.target.value) },
                        }))
                      }
                      className="w-full accent-[#F3C454]"
                    />
                  </label>
                  <label className="block space-y-0.5">
                    <div className="flex justify-between text-[11px] font-extrabold text-slate-800 dark:text-[#EFE9DB]">
                      <span>Up-Close 3D Pebble Bump</span>
                      <span className="tabular-nums text-[#F3C454]">
                        {Math.round(pal.pebbles.bump * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.04}
                      value={pal.pebbles.bump}
                      onChange={(e) =>
                        patchTexturePalette('adjust pebble 3D bump', (cur) => ({
                          ...cur,
                          pebbles: { ...cur.pebbles, bump: Number(e.target.value) },
                        }))
                      }
                      className="w-full accent-[#F3C454]"
                    />
                  </label>
                </>
              )}

              {activeSlot === 'sand' && (
                <>
                  <label className="block space-y-0.5">
                    <div className="flex justify-between text-[11px] font-extrabold text-slate-800 dark:text-[#EFE9DB]">
                      <span>Sand Tone (Shell White ↔ Golden Beach ↔ Desert Ochre)</span>
                      <span className="tabular-nums text-[#F3C454]">
                        {pal.sand.warmthHue < 0.33
                          ? 'Shell White'
                          : pal.sand.warmthHue < 0.68
                          ? 'Golden Beach'
                          : 'Desert Ochre'}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.04}
                      value={pal.sand.warmthHue}
                      onChange={(e) =>
                        patchTexturePalette('adjust sand tone', (cur) => ({
                          ...cur,
                          sand: { ...cur.sand, warmthHue: Number(e.target.value) },
                        }))
                      }
                      className="w-full accent-[#F3C454]"
                    />
                  </label>
                  <label className="block space-y-0.5">
                    <div className="flex justify-between text-[11px] font-extrabold text-slate-800 dark:text-[#EFE9DB]">
                      <span>Wind Ripples &amp; Grain Relief</span>
                      <span className="tabular-nums text-[#F3C454]">
                        {Math.round(pal.sand.grainRipple * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.04}
                      value={pal.sand.grainRipple}
                      onChange={(e) =>
                        patchTexturePalette('adjust sand ripple', (cur) => ({
                          ...cur,
                          sand: { ...cur.sand, grainRipple: Number(e.target.value) },
                        }))
                      }
                      className="w-full accent-[#F3C454]"
                    />
                  </label>
                  <label className="block space-y-0.5">
                    <div className="flex justify-between text-[11px] font-extrabold text-slate-800 dark:text-[#EFE9DB]">
                      <span>Sparkle &amp; Wet Sheen</span>
                      <span className="tabular-nums text-[#F3C454]">
                        {Math.round(pal.sand.wetSheen * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.04}
                      value={pal.sand.wetSheen}
                      onChange={(e) =>
                        patchTexturePalette('adjust sand sheen', (cur) => ({
                          ...cur,
                          sand: { ...cur.sand, wetSheen: Number(e.target.value) },
                        }))
                      }
                      className="w-full accent-[#F3C454]"
                    />
                  </label>
                </>
              )}

              {activeSlot === 'soil' && (
                <>
                  <label className="block space-y-0.5">
                    <div className="flex justify-between text-[11px] font-extrabold text-slate-800 dark:text-[#EFE9DB]">
                      <span>Soil Tone (Dark Garden Loam ↔ Rich Peat ↔ Red Clay)</span>
                      <span className="tabular-nums text-[#F3C454]">
                        {pal.soil.earthTone < 0.34
                          ? 'Dark Farm Loam'
                          : pal.soil.earthTone < 0.68
                          ? 'Rich Peat'
                          : 'Red Clay Loam'}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.04}
                      value={pal.soil.earthTone}
                      onChange={(e) =>
                        patchTexturePalette('adjust soil tone', (cur) => ({
                          ...cur,
                          soil: { ...cur.soil, earthTone: Number(e.target.value) },
                        }))
                      }
                      className="w-full accent-[#F3C454]"
                    />
                  </label>
                  <label className="block space-y-0.5">
                    <div className="flex justify-between text-[11px] font-extrabold text-slate-800 dark:text-[#EFE9DB]">
                      <span>Tilled Field Clumps &amp; Furrows</span>
                      <span className="tabular-nums text-[#F3C454]">
                        {Math.round(pal.soil.clumpFurrow * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.04}
                      value={pal.soil.clumpFurrow}
                      onChange={(e) =>
                        patchTexturePalette('adjust soil clump furrow', (cur) => ({
                          ...cur,
                          soil: { ...cur.soil, clumpFurrow: Number(e.target.value) },
                        }))
                      }
                      className="w-full accent-[#F3C454]"
                    />
                  </label>
                  <label className="block space-y-0.5">
                    <div className="flex justify-between text-[11px] font-extrabold text-slate-800 dark:text-[#EFE9DB]">
                      <span>Up-Close Tactile Grit Bump</span>
                      <span className="tabular-nums text-[#F3C454]">
                        {Math.round(pal.soil.gritRelief * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.04}
                      value={pal.soil.gritRelief}
                      onChange={(e) =>
                        patchTexturePalette('adjust soil grit relief', (cur) => ({
                          ...cur,
                          soil: { ...cur.soil, gritRelief: Number(e.target.value) },
                        }))
                      }
                      className="w-full accent-[#F3C454]"
                    />
                  </label>
                </>
              )}

              {activeSlot === 'dirt' && (
                <>
                  <label className="block space-y-0.5">
                    <div className="flex justify-between text-[11px] font-extrabold text-slate-800 dark:text-[#EFE9DB]">
                      <span>Dirt Warmth (Golden Trail ↔ Rich Sienna ↔ Umber)</span>
                      <span className="tabular-nums text-[#F3C454]">
                        {pal.dirt.warmthTone < 0.34
                          ? 'Golden Trail'
                          : pal.dirt.warmthTone < 0.68
                          ? 'Rich Sienna'
                          : 'Deep Umber'}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.04}
                      value={pal.dirt.warmthTone}
                      onChange={(e) =>
                        patchTexturePalette('adjust dirt warmth tone', (cur) => ({
                          ...cur,
                          dirt: { ...cur.dirt, warmthTone: Number(e.target.value) },
                        }))
                      }
                      className="w-full accent-[#F3C454]"
                    />
                  </label>
                  <label className="block space-y-0.5">
                    <div className="flex justify-between text-[11px] font-extrabold text-slate-800 dark:text-[#EFE9DB]">
                      <span>Embedded Trail Grit &amp; Small Stones</span>
                      <span className="tabular-nums text-[#F3C454]">
                        {Math.round(pal.dirt.trailGrit * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.04}
                      value={pal.dirt.trailGrit}
                      onChange={(e) =>
                        patchTexturePalette('adjust dirt trail grit', (cur) => ({
                          ...cur,
                          dirt: { ...cur.dirt, trailGrit: Number(e.target.value) },
                        }))
                      }
                      className="w-full accent-[#F3C454]"
                    />
                  </label>
                  <label className="block space-y-0.5">
                    <div className="flex justify-between text-[11px] font-extrabold text-slate-800 dark:text-[#EFE9DB]">
                      <span>Up-Close Tactile Bump</span>
                      <span className="tabular-nums text-[#F3C454]">
                        {Math.round(pal.dirt.bumpRelief * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.04}
                      value={pal.dirt.bumpRelief}
                      onChange={(e) =>
                        patchTexturePalette('adjust dirt bump relief', (cur) => ({
                          ...cur,
                          dirt: { ...cur.dirt, bumpRelief: Number(e.target.value) },
                        }))
                      }
                      className="w-full accent-[#F3C454]"
                    />
                  </label>
                </>
              )}

              {activeSlot === 'grass' && (
                <>
                  <label className="block space-y-0.5">
                    <div className="flex justify-between text-[11px] font-extrabold text-slate-800 dark:text-[#EFE9DB]">
                      <span>Grass Hue (Lush Emerald ↔ Sunlit Meadow Gold)</span>
                      <span className="tabular-nums text-[#2BB673]">
                        {Math.round(pal.grass.hueVariation * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.04}
                      value={pal.grass.hueVariation}
                      onChange={(e) =>
                        patchTexturePalette('adjust grass hue variation', (cur) => ({
                          ...cur,
                          grass: { ...cur.grass, hueVariation: Number(e.target.value) },
                        }))
                      }
                      className="w-full accent-[#2BB673]"
                    />
                  </label>
                  <label className="block space-y-0.5">
                    <div className="flex justify-between text-[11px] font-extrabold text-slate-800 dark:text-[#EFE9DB]">
                      <span>Up-Close Blade &amp; Tuft Grain (Anti-Tile Detail)</span>
                      <span className="tabular-nums text-[#2BB673]">
                        {Math.round(pal.grass.bladeDetail * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.04}
                      value={pal.grass.bladeDetail}
                      onChange={(e) =>
                        patchTexturePalette('adjust grass blade detail', (cur) => ({
                          ...cur,
                          grass: { ...cur.grass, bladeDetail: Number(e.target.value) },
                        }))
                      }
                      className="w-full accent-[#2BB673]"
                    />
                  </label>
                  <label className="block space-y-0.5">
                    <div className="flex justify-between text-[11px] font-extrabold text-slate-800 dark:text-[#EFE9DB]">
                      <span>Sunlit Meadow Patch Dapple</span>
                      <span className="tabular-nums text-[#2BB673]">
                        {Math.round(pal.grass.patchDapple * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.04}
                      value={pal.grass.patchDapple}
                      onChange={(e) =>
                        patchTexturePalette('adjust grass patch dapple', (cur) => ({
                          ...cur,
                          grass: { ...cur.grass, patchDapple: Number(e.target.value) },
                        }))
                      }
                      className="w-full accent-[#2BB673]"
                    />
                  </label>
                  <div className="pt-1.5 border-t border-[#365B43]/40 space-y-1.5">
                    <label className="flex items-center justify-between text-[11px] font-extrabold text-slate-800 dark:text-[#EFE9DB] cursor-pointer">
                      <span>3D Grass Overhang Lip on Dirt &amp; Banks</span>
                      <input
                        type="checkbox"
                        checked={grassCfg.underlayerOverhang !== false}
                        onChange={(e) => patchGrassEdge({ underlayerOverhang: e.target.checked }, true)}
                        className="accent-[#2BB673] w-4 h-4"
                      />
                    </label>
                    <label className="block space-y-0.5">
                      <div className="flex justify-between text-[11px] font-extrabold text-slate-800 dark:text-[#EFE9DB]">
                        <span>Grass-to-Dirt Edge Lip Contrast</span>
                        <span className="tabular-nums text-[#2BB673]">
                          {Math.round((grassCfg.underlayerContrast ?? 0.92) * 100)}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0.15}
                        max={1.5}
                        step={0.05}
                        value={grassCfg.underlayerContrast ?? 0.92}
                        onChange={(e) => patchGrassEdge({ underlayerContrast: Number(e.target.value) })}
                        className="w-full accent-[#2BB673]"
                      />
                    </label>
                  </div>
                </>
              )}

              {activeSlot === 'leaves' && (
                <>
                  <label className="block space-y-0.5">
                    <div className="flex justify-between text-[11px] font-extrabold text-slate-800 dark:text-[#EFE9DB]">
                      <span>Autumn Hue Mix (Golden Birch ↔ Amber Oak ↔ Russet)</span>
                      <span className="tabular-nums text-[#F3C454]">
                        {pal.leaves.autumnHueMix < 0.34
                          ? 'Golden Birch'
                          : pal.leaves.autumnHueMix < 0.68
                          ? 'Amber Oak'
                          : 'Crisp Russet'}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.04}
                      value={pal.leaves.autumnHueMix}
                      onChange={(e) =>
                        patchTexturePalette('adjust leaves autumn hue', (cur) => ({
                          ...cur,
                          leaves: { ...cur.leaves, autumnHueMix: Number(e.target.value) },
                        }))
                      }
                      className="w-full accent-[#F3C454]"
                    />
                  </label>
                  <label className="block space-y-0.5">
                    <div className="flex justify-between text-[11px] font-extrabold text-slate-800 dark:text-[#EFE9DB]">
                      <span>Leaf Scatter &amp; Crunch Relief</span>
                      <span className="tabular-nums text-[#F3C454]">
                        {Math.round(pal.leaves.crunchRelief * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.04}
                      value={pal.leaves.crunchRelief}
                      onChange={(e) =>
                        patchTexturePalette('adjust leaves crunch relief', (cur) => ({
                          ...cur,
                          leaves: { ...cur.leaves, crunchRelief: Number(e.target.value) },
                        }))
                      }
                      className="w-full accent-[#F3C454]"
                    />
                  </label>
                </>
              )}
            </div>
          </div>
        )}
      </aside>
    );
  }

  // --- DOMAIN: WATER BODIES (LAKES, RIVERS, STREAMS & LAYERED BANKS/RIVERBEDS) ---
  if (domain === 'water') {
    const waterBodies = terrain.waterBodies ?? createDefaultWaterBodies();
    const selectedWb =
      waterBodies.find((wb) => wb.id === store.selectedWaterBodyId) ?? waterBodies[0] ?? null;
    const grassCfg = resolveGrassConfig(currentLevel.grass);
    const dc: DirtAndRoadConfig = terrain.dirtAndRoadConfig ?? createDefaultDirtAndRoadConfig();

    const patchSelectedWb = (
      _label: string,
      patch: Partial<WaterBodyConfig>,
      recordUndo = false,
      recarveTerrain = false
    ) => {
      if (!selectedWb) return;
      store.updateWaterBody(selectedWb.id, patch, recarveTerrain, recordUndo);
    };

    const patchGrass = (patch: Partial<GrassFieldConfig>, recordUndo = false) => {
      store.updateLevel(
        'adjust river bank grass overhang',
        (lvl) => ({
          ...lvl,
          grass: {
            ...resolveGrassConfig(lvl.grass),
            ...patch,
          },
        }),
        recordUndo
      );
    };

    const patchDirt = (label: string, patch: Partial<DirtAndRoadConfig>, recordUndo = false) => {
      store.updateLevel(
        label,
        (lvl) => {
          const base = lvl.terrain ?? createInitialTerrain();
          return {
            ...lvl,
            terrain: {
              ...base,
              dirtAndRoadConfig: {
                ...(base.dirtAndRoadConfig ?? createDefaultDirtAndRoadConfig()),
                ...patch,
              },
            },
          };
        },
        recordUndo
      );
    };

    const addNewWater = (kind: 'lake' | 'river') => {
      const cx = Math.round((Math.random() - 0.5) * 55);
      const cz = Math.round((Math.random() - 0.5) * 55);
      store.addWaterBody(kind, [cx, cz]);
    };

    // 1-Click Auto-Layer River: Contrasty Grass Lip at Top -> Dirt Down the Banks -> Pebbly Riverbed at the Very Bottom!
    const handleAutoLayerRiverBanksAndBed = () => {
      store.updateLevel(
        'auto-layer river grass overhang, dirt banks, and pebbly riverbed',
        (lvl) => {
          const base = lvl.terrain ?? createInitialTerrain();
          const size = base.size;
          const width = size + 1;
          const heights = base.heights;
          const nextLayers = [...base.layers];
          const wLevel = IslandTerrain.waterLevel;

          // First pass: mark submerged riverbed cells vs sloping bank cells
          const isRiverOrBank = new Uint8Array(width * width);
          for (let r = 0; r < width; r++) {
            for (let c = 0; c < width; c++) {
              const idx = r * width + c;
              const h = heights[idx];
              if (h <= wLevel - 0.16) {
                // Very bottom of the riverbed: Pebbles & Cobble texture only!
                nextLayers[idx] = 5;
                isRiverOrBank[idx] = 2;
              } else if (h < 0.08) {
                // Check if adjacent to submerged water within 2 cells so outer ocean beaches stay untouched if desired, or bank slopes get Dirt
                let nearSubmerged = false;
                for (let dr = -2; dr <= 2 && !nearSubmerged; dr++) {
                  for (let dcOff = -2; dcOff <= 2; dcOff++) {
                    const nr = r + dr;
                    const nc = c + dcOff;
                    if (nr >= 0 && nr < width && nc >= 0 && nc < width) {
                      if (heights[nr * width + nc] <= wLevel - 0.12) {
                        nearSubmerged = true;
                        break;
                      }
                    }
                  }
                }
                if (nearSubmerged) {
                  // Sloping bank walls going all the way down to the riverbed: Natural Dirt!
                  nextLayers[idx] = 6;
                  isRiverOrBank[idx] = 1;
                }
              }
            }
          }

          // Second pass: add a crisp green Grass rim (layer 0) right along the top edge of the dirt banks!
          for (let r = 1; r < width - 1; r++) {
            for (let c = 1; c < width - 1; c++) {
              const idx = r * width + c;
              if (isRiverOrBank[idx] !== 0 || heights[idx] < 0.05) continue;
              let touchesBank = false;
              for (let dr = -1; dr <= 1 && !touchesBank; dr++) {
                for (let dcOff = -1; dcOff <= 1; dcOff++) {
                  if (isRiverOrBank[(r + dr) * width + (c + dcOff)] === 1) {
                    touchesBank = true;
                    break;
                  }
                }
              }
              if (touchesBank) {
                nextLayers[idx] = 0; // Contrasty green Grass rim at the top of the bank
              }
            }
          }

          const curDirt = base.dirtAndRoadConfig ?? createDefaultDirtAndRoadConfig();
          const curGrass = resolveGrassConfig(lvl.grass);
          return {
            ...lvl,
            grass: {
              ...curGrass,
              enabled: true,
              quality: curGrass.quality === 'off' ? 'lush' : curGrass.quality,
              underlayerOverhang: true,
              underlayerThickness: Math.max(0.95, curGrass.underlayerThickness ?? 0.95),
              underlayerContrast: Math.max(1.15, curGrass.underlayerContrast ?? 1.15),
            },
            terrain: {
              ...base,
              layers: nextLayers,
              dirtAndRoadConfig: {
                ...curDirt,
                pebbleDensity: Math.max(0.95, curDirt.pebbleDensity ?? 0.95),
              },
              revision: (base.revision ?? 0) + 1,
            },
          };
        },
        true
      );
    };

    return (
      <aside
        onPointerDownCapture={(e) =>
          publishGuidanceFromControlEvent(e, controlHintBadge)
        }
        onFocusCapture={(e) =>
          publishGuidanceFromControlEvent(e, controlHintBadge)
        }
        className={asideScrollClass}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Waves size={16} className="text-[#38BDF8]" />
            <h2 className="text-sm font-black text-slate-900 dark:text-[#F7F3E9]">
              Water, Banks &amp; Riverbeds
            </h2>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => addNewWater('lake')}
              className="px-2 py-1 rounded-lg bg-[#E6F0E4] dark:bg-[#1B2F23] border-2 border-[#365B43] text-[#0284C7] dark:text-[#38BDF8] text-[10px] font-black hover:border-[#F3C454]"
            >
              + Lake
            </button>
            <button
              type="button"
              onClick={() => addNewWater('river')}
              className="px-2 py-1 rounded-lg bg-[#E6F0E4] dark:bg-[#1B2F23] border-2 border-[#365B43] text-[#26734D] dark:text-[#2BB673] text-[10px] font-black hover:border-[#F3C454]"
            >
              + River
            </button>
          </div>
        </div>

        {/* FAT GRAPHIC WATER CARVING BRUSHES */}
        <div className="p-3 rounded-2xl bg-[#D1E2CE] dark:bg-[#0F1C14] border-2 border-[#365B43] space-y-2.5">
          <FieldLabel text="Carve Rivers & Lakes" />
          <div className="grid grid-cols-2 gap-2">
            <SkeuoHoverTip
              title="Carve River Bed"
              description="Drag across your Land to carve a winding **RIVER** with **DIRT** banks and a **PEBBLY** riverbed floor!"
              placement="left"
            >
              <button
                type="button"
                onClick={() => {
                  setTool('terrain');
                  setBrush('carveRiver');
                }}
                className={`w-full p-2.5 rounded-2xl border-[3px] flex items-center gap-2.5 text-left transition-all ${
                  activeTool === 'terrain' && brush === 'carveRiver'
                    ? 'bg-[#F3C454] border-[#254230] text-[#171C18] shadow-[inset_0_2px_0_rgba(255,255,255,0.75)]'
                    : 'bg-[#E6F0E4] dark:bg-[#182C20] border-[#365B43] text-slate-900 dark:text-[#F7F3E9] hover:border-[#F3C454]'
                }`}
              >
                <DrawnWaterBrushIcon kind="carveRiver" size={40} className="shrink-0" />
                <div className="min-w-0">
                  <div className="text-xs font-display font-black uppercase leading-tight">
                    Carve River
                  </div>
                  <div className="text-[10px] font-bold opacity-80 leading-tight mt-0.5">
                    Winding Stream
                  </div>
                </div>
              </button>
            </SkeuoHoverTip>

            <SkeuoHoverTip
              title="Carve Lake Basin"
              description="Drag on your Land to dig out a sparkling blue **LAKE** or cozy pond basin."
              placement="left"
            >
              <button
                type="button"
                onClick={() => {
                  setTool('terrain');
                  setBrush('paintWaterLake');
                }}
                className={`w-full p-2.5 rounded-2xl border-[3px] flex items-center gap-2.5 text-left transition-all ${
                  activeTool === 'terrain' && brush === 'paintWaterLake'
                    ? 'bg-[#F3C454] border-[#254230] text-[#171C18] shadow-[inset_0_2px_0_rgba(255,255,255,0.75)]'
                    : 'bg-[#E6F0E4] dark:bg-[#182C20] border-[#365B43] text-slate-900 dark:text-[#F7F3E9] hover:border-[#F3C454]'
                }`}
              >
                <DrawnWaterBrushIcon kind="paintWaterLake" size={40} className="shrink-0" />
                <div className="min-w-0">
                  <div className="text-xs font-display font-black uppercase leading-tight">
                    Carve Lake
                  </div>
                  <div className="text-[10px] font-bold opacity-80 leading-tight mt-0.5">
                    Deep Pond Basin
                  </div>
                </div>
              </button>
            </SkeuoHoverTip>
          </div>

          <label className="block space-y-0.5 pt-1">
            <div className="flex justify-between text-[11px] font-extrabold text-slate-800 dark:text-[#EFE9DB]">
              <span>Water Carve Brush Size</span>
              <span className="tabular-nums text-[#3C5C47] dark:text-[#F3C454]">
                {brushRadius.toFixed(1)}m
              </span>
            </div>
            <input
              type="range"
              min={2}
              max={24}
              step={0.5}
              value={brushRadius}
              onChange={(e) => setBrushRadius(Number(e.target.value))}
              className="w-full accent-[#F3C454]"
            />
          </label>
        </div>

        {/* RIVER BANK & RIVERBED 3-TIER LAYERING (TOP GRASS LIP -> MIDDLE DIRT BANK -> BOTTOM PEBBLY BED) */}
        <div className="p-3 rounded-2xl bg-[#D1E2CE] dark:bg-[#0F1C14] border-2 border-[#365B43] space-y-3">
          <FieldLabel text="River Bank & Riverbed Layers (Top → Bottom)" />

          <SkeuoHoverTip
            title="Auto-Layer River Banks & Pebbly Bed"
            description="Automatically gives your carved rivers a contrasty overhanging **GRASS EDGE** at the top, **DIRT** going all the way down the bank walls, and **PEBBLES** strictly on the bottom riverbed!"
            placement="left"
          >
            <button
              type="button"
              data-testid="auto-layer-river-btn"
              onClick={handleAutoLayerRiverBanksAndBed}
              className={`w-full p-2.5 rounded-2xl flex items-center gap-2.5 text-left ${EMBOSSED_TAB_BASE} ${EMBOSSED_TAB_GREEN}`}
            >
              <DrawnWaterBrushIcon kind="autoLayerRiver" size={40} className="shrink-0" />
              <div className="min-w-0 flex-1">
                <div className="text-xs font-display font-black uppercase tracking-wide leading-tight">
                  Auto-Layer River Banks &amp; Bed
                </div>
                <div className="text-[10px] font-bold text-emerald-100 leading-snug mt-0.5">
                  Top **Grass Overhang** + **Dirt Banks** + **Pebbly Riverbed** in 1 click!
                </div>
              </div>
            </button>
          </SkeuoHoverTip>

          {/* TIER 1: TOP GRASS OVERHANG EDGE */}
          <div className="p-2.5 rounded-xl bg-[#E6F0E4] dark:bg-[#182C20] border-2 border-[#365B43] space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-black uppercase tracking-wide text-[#26734D] dark:text-[#4ADE80]">
                1. Top Edge · Grass Overhang Lip
              </span>
              <button
                type="button"
                onClick={() => {
                  setTool('terrain');
                  setBrush('paintGrass');
                }}
                className={`px-2 py-1 rounded-lg text-[10px] font-black border transition-colors ${
                  activeTool === 'terrain' && brush === 'paintGrass'
                    ? 'bg-[#F3C454] border-[#254230] text-[#171C18]'
                    : 'bg-[#13261B] border-[#365B43] text-[#86EFAC] hover:border-[#F3C454]'
                }`}
              >
                Brush Grass Edge
              </button>
            </div>
            <label className="flex items-center justify-between text-[11px] font-bold text-slate-800 dark:text-[#EFE9DB] cursor-pointer">
              <span>3D Overhanging Grass Lip</span>
              <input
                type="checkbox"
                checked={grassCfg.underlayerOverhang !== false}
                onChange={(e) => patchGrass({ underlayerOverhang: e.target.checked }, true)}
                className="accent-[#2BB673] w-4 h-4"
              />
            </label>
            <label className="block space-y-0.5">
              <div className="flex justify-between text-[10px] font-bold text-slate-800 dark:text-[#EFE9DB]">
                <span>Overhang Lip Thickness</span>
                <span className="tabular-nums text-[#2BB673]">
                  {Math.round((grassCfg.underlayerThickness ?? 0.88) * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0.25}
                max={1.5}
                step={0.05}
                value={grassCfg.underlayerThickness ?? 0.88}
                onChange={(e) => patchGrass({ underlayerThickness: Number(e.target.value) })}
                className="w-full accent-[#2BB673]"
              />
            </label>
            <label className="block space-y-0.5">
              <div className="flex justify-between text-[10px] font-bold text-slate-800 dark:text-[#EFE9DB]">
                <span>Grass-to-Dirt Transition (Smooth ↔ Sharp Lip)</span>
                <span className="tabular-nums text-[#2BB673]">
                  {Math.round((grassCfg.underlayerContrast ?? 0.92) * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0.15}
                max={1.5}
                step={0.05}
                value={grassCfg.underlayerContrast ?? 0.92}
                onChange={(e) => patchGrass({ underlayerContrast: Number(e.target.value) })}
                className="w-full accent-[#2BB673]"
              />
            </label>
          </div>

          {/* TIER 2: MIDDLE DIRT BANK WALLS */}
          <div className="p-2.5 rounded-xl bg-[#E6F0E4] dark:bg-[#182C20] border-2 border-[#365B43] space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-black uppercase tracking-wide text-[#9A5B25] dark:text-[#F3C454]">
                2. Middle Bank · Dirt to Riverbed
              </span>
              <button
                type="button"
                onClick={() => {
                  setTool('terrain');
                  setBrush('paintDirt');
                }}
                className={`px-2 py-1 rounded-lg text-[10px] font-black border transition-colors ${
                  activeTool === 'terrain' && brush === 'paintDirt'
                    ? 'bg-[#F3C454] border-[#254230] text-[#171C18]'
                    : 'bg-[#13261B] border-[#365B43] text-[#F3C454] hover:border-[#F3C454]'
                }`}
              >
                Brush Dirt Bank
              </button>
            </div>
            <div className="flex items-center justify-between text-[11px] font-bold text-slate-800 dark:text-[#EFE9DB]">
              <span>Riverbank Dirt Color</span>
              <input
                type="color"
                value={dc.shoreEarthColor ?? '#5C3E2B'}
                onChange={(e) => patchDirt('shore earth color', { shoreEarthColor: e.target.value })}
                className="w-7 h-5 rounded border-0 bg-transparent cursor-pointer"
              />
            </div>
            {selectedWb && (
              <label className="block space-y-0.5">
                <div className="flex justify-between text-[10px] font-bold text-slate-800 dark:text-[#EFE9DB]">
                  <span>Bank Slope (Steep Drop ↔ Gentle Shore)</span>
                  <span className="tabular-nums text-[#3C5C47] dark:text-[#9CB0A3]">
                    {Math.round(selectedWb.bankSlope * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0.15}
                  max={1.0}
                  step={0.05}
                  value={selectedWb.bankSlope}
                  onChange={(e) =>
                    patchSelectedWb('bank slope', { bankSlope: Number(e.target.value) })
                  }
                  className="w-full accent-[#F3C454]"
                />
              </label>
            )}
          </div>

          {/* TIER 3: VERY BOTTOM RIVERBED PEBBLES & STONES */}
          <div className="p-2.5 rounded-xl bg-[#E6F0E4] dark:bg-[#182C20] border-2 border-[#365B43] space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-black uppercase tracking-wide text-[#0284C7] dark:text-[#38BDF8]">
                3. Very Bottom · Riverbed Pebbles
              </span>
              <button
                type="button"
                onClick={() => {
                  setTool('terrain');
                  setBrush('paintCobble');
                }}
                className={`px-2 py-1 rounded-lg text-[10px] font-black border transition-colors ${
                  activeTool === 'terrain' && brush === 'paintCobble'
                    ? 'bg-[#F3C454] border-[#254230] text-[#171C18]'
                    : 'bg-[#13261B] border-[#365B43] text-[#38BDF8] hover:border-[#F3C454]'
                }`}
              >
                Brush Pebbly Bed
              </button>
            </div>
            <label className="block space-y-0.5">
              <div className="flex justify-between text-[10px] font-bold text-slate-800 dark:text-[#EFE9DB]">
                <span>3D Riverbed Pebbles &amp; Stones</span>
                <span className="tabular-nums text-[#38BDF8]">
                  {Math.round((dc.pebbleDensity ?? 0.68) * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={1.5}
                step={0.05}
                value={dc.pebbleDensity ?? 0.68}
                onChange={(e) =>
                  patchDirt('riverbed pebble density', { pebbleDensity: Number(e.target.value) })
                }
                className="w-full accent-[#38BDF8]"
              />
            </label>
            <div className="flex items-center justify-between text-[11px] font-bold text-slate-800 dark:text-[#EFE9DB]">
              <span>Riverbed Pebble Tint</span>
              <input
                type="color"
                value={dc.pebbleColor ?? '#8B877E'}
                onChange={(e) => patchDirt('pebble tint', { pebbleColor: e.target.value })}
                className="w-7 h-5 rounded border-0 bg-transparent cursor-pointer"
              />
            </div>
          </div>
        </div>

        {/* WATER DEPTH, COLOR, CLARITY & REFLECTIVE OPACITY */}
        {selectedWb && (
          <div className="p-3 rounded-2xl bg-[#D1E2CE] dark:bg-[#0F1C14] border-2 border-[#365B43] space-y-2.5">
            <FieldLabel text="Water Depth, Color & Clarity" />

            {/* Selectable Water Bodies */}
            {waterBodies.length > 1 && (
              <div className="space-y-1 max-h-28 overflow-y-auto maker-scroll">
                {waterBodies.map((wb) => {
                  const active = selectedWb?.id === wb.id;
                  return (
                    <button
                      key={wb.id}
                      type="button"
                      onClick={() => {
                        store.setSelectedWaterBodyId(wb.id);
                        store.focusCameraOnWorldPoint({
                          id: wb.id,
                          x: wb.center[0],
                          y: IslandTerrain.waterLevel,
                          z: wb.center[1],
                          distance: 32,
                        });
                      }}
                      className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-xl text-left text-xs font-extrabold border-2 transition-colors ${
                        active
                          ? 'bg-[#F3C454] border-[#2F503B] text-[#171C18]'
                          : 'bg-[#E6F0E4] dark:bg-[#182C20] border-[#365B43] text-slate-800 dark:text-[#CBE0D2]'
                      }`}
                    >
                      <span
                        className="w-3 h-3 rounded-full shrink-0 border border-black/25"
                        style={{ backgroundColor: wb.waterColor }}
                      />
                      <span className="truncate flex-1">{wb.name}</span>
                      <span className="text-[10px] uppercase opacity-75">{wb.kind}</span>
                    </button>
                  );
                })}
              </div>
            )}

            <div className="grid grid-cols-2 gap-2">
              <label className="flex items-center justify-between px-2.5 py-1.5 rounded-xl bg-[#E6F0E4] dark:bg-[#1B2F23] border-2 border-[#365B43] text-[11px] font-bold text-slate-800 dark:text-[#EFE9DB]">
                <span>Water Color</span>
                <input
                  type="color"
                  value={selectedWb.waterColor}
                  onChange={(e) => patchSelectedWb('tint water', { waterColor: e.target.value })}
                  className="w-6 h-5 rounded border-0 bg-transparent cursor-pointer"
                />
              </label>
              <label className="flex items-center justify-between px-2.5 py-1.5 rounded-xl bg-[#E6F0E4] dark:bg-[#1B2F23] border-2 border-[#365B43] text-[11px] font-bold text-slate-800 dark:text-[#EFE9DB]">
                <span>Deep Color</span>
                <input
                  type="color"
                  value={selectedWb.deepMurkColor}
                  onChange={(e) => patchSelectedWb('tint deep murk', { deepMurkColor: e.target.value })}
                  className="w-6 h-5 rounded border-0 bg-transparent cursor-pointer"
                />
              </label>
            </div>

            {[
              { key: 'depth', label: 'Water Depth & Falloff', min: 0.3, max: 5, step: 0.1, def: 1.8, fmt: (v: number) => `${v.toFixed(1)}m` },
              { key: 'clarity', label: 'See-Through Clarity', min: 0, max: 1, step: 0.02, def: 0.76, fmt: (v: number) => `${Math.round(v * 100)}%` },
              { key: 'murkiness', label: 'Murkiness & Silt', min: 0, max: 1, step: 0.02, def: 0.22, fmt: (v: number) => `${Math.round(v * 100)}%` },
              { key: 'opacity', label: 'Surface Opacity & Reflection', min: 0.2, max: 1, step: 0.02, def: 0.78, fmt: (v: number) => `${Math.round(v * 100)}%` },
              { key: 'foamAmount', label: 'Shoreline Foam Edge', min: 0, max: 1.5, step: 0.05, def: 1.0, fmt: (v: number) => `${Math.round(v * 100)}%` },
              { key: 'flowSpeed', label: 'Current Flow Speed', min: 0, max: 3.0, step: 0.05, def: 0.9, fmt: (v: number) => `${v.toFixed(1)}×` },
            ].map((s) => {
              const rawVal = (selectedWb as unknown as Record<string, number | undefined>)[s.key];
              const val = typeof rawVal === 'number' && Number.isFinite(rawVal) ? rawVal : s.def;
              return (
                <label key={s.key} className="block space-y-0.5">
                  <div className="flex justify-between text-[11px] font-bold text-slate-800 dark:text-[#EFE9DB]">
                    <span>{s.label}</span>
                    <span className="tabular-nums text-[#3C5C47] dark:text-[#9CB0A3]">{s.fmt(val)}</span>
                  </div>
                  <input
                    type="range"
                    min={s.min}
                    max={s.max}
                    step={s.step}
                    value={val}
                    onChange={(e) =>
                      patchSelectedWb(`adjust ${s.label}`, { [s.key]: Number(e.target.value) })
                    }
                    className="w-full accent-[#38BDF8]"
                  />
                </label>
              );
            })}
          </div>
        )}
      </aside>
    );
  }

  // --- DOMAIN: CAVES & GROTTOS ---
  if (domain === 'caves') {
    const caves = terrain.caves ?? [];
    const selectedCave = caves.find((c) => c.id === store.selectedCaveId) ?? caves[0] ?? null;

    const patchCave = (_label: string, patch: Partial<CaveGrotto>, recordUndo = false) => {
      if (!selectedCave) return;
      store.updateCaveGrotto(selectedCave.id, patch, recordUndo);
    };

    const winFlags = window as unknown as {
      __makerDisableCaveXRay?: boolean;
      __makerForceScareCaveId?: string | null;
    };
    const isXRayOn = winFlags.__makerDisableCaveXRay !== true;

    const caveBrushes: Array<{ id: TerrainBrush; label: string; color: string }> = [
      { id: 'carveCave', label: 'Carve Tunnel', color: '#38BDF8' },
      { id: 'cavePaintMoss', label: 'Paint Moss', color: '#4D8B4C' },
      { id: 'cavePaintPuddles', label: 'Paint Puddles', color: '#0EA5E9' },
      { id: 'cavePaintGrass', label: 'Paint Grass', color: '#22C55E' },
      { id: 'cavePaintStalactites', label: 'Stalactites', color: '#94A3B8' },
      { id: 'cavePaintCrystals', label: 'Crystals', color: '#67E8F9' },
      { id: 'cavePlaceDrips', label: 'Add Drips', color: '#38BDF8' },
      { id: 'cavePlaceBats', label: 'Add Bats', color: '#A855F7' },
      { id: 'cavePlaceTorch', label: 'Add Torch', color: '#F97316' },
    ];

    const surfacePresets: Array<{ id: CaveSurfacePresetId; label: string }> = [
      { id: 'mossyDrip', label: 'Mossy Drip Cavern' },
      { id: 'crystalSanctum', label: 'Crystal Sanctum' },
      { id: 'floodedPuddle', label: 'Flooded Puddle Grotto' },
      { id: 'stalactiteVault', label: 'Stalactite Vault' },
      { id: 'lushGrotto', label: 'Lush Overgrown Grotto' },
    ];

    return (
      <aside
      onPointerDownCapture={(e) =>
        publishGuidanceFromControlEvent(e, controlHintBadge)
      }
      onFocusCapture={(e) =>
        publishGuidanceFromControlEvent(e, controlHintBadge)
      }
      className={asideScrollClass}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Mountain size={16} className="text-[#D99B26] dark:text-[#F3C454]" />
            <h2 className="text-sm font-black text-slate-900 dark:text-[#F7F3E9]">Caves &amp; Grottos</h2>
          </div>
          <button
            type="button"
            onClick={() => {
              setTool('terrain');
              setBrush('carveCave');
            }}
            className={`px-2.5 py-1 rounded-xl text-[11px] font-black border-2 transition-colors ${
              activeTool === 'terrain' && brush === 'carveCave'
                ? 'bg-[#F3C454] border-[#2F503B] text-[#171C18]'
                : 'bg-[#E6F0E4] dark:bg-[#1B2F23] border-[#365B43] text-[#26734D] dark:text-[#F3C454]'
            }`}
          >
            Carve Tunnel
          </button>
        </div>

        {/* Live X-Ray Mountain Cave Carver & Fast Sculpt Performance */}
        <div className="p-2.5 rounded-2xl bg-[#D1E2CE] dark:bg-[#0F1C14] border-2 border-[#365B43] space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-black text-[#0284C7] dark:text-[#38BDF8]">
              X-Ray Mountain Carver View
            </span>
            <button
              type="button"
              onClick={() => {
                winFlags.__makerDisableCaveXRay = isXRayOn;
                store.updateLevel('toggle cave x-ray view', (l) => ({ ...l }), false);
              }}
              className={`px-2.5 py-0.5 rounded-lg text-[10px] font-black border-2 transition-colors ${
                isXRayOn
                  ? 'bg-[#F3C454] border-[#2F503B] text-[#171C18]'
                  : 'bg-[#E6F0E4] dark:bg-[#1B2F23] border-[#365B43] text-slate-700 dark:text-[#CBE0D2]'
              }`}
            >
              {isXRayOn ? 'X-Ray ON' : 'X-Ray OFF'}
            </button>
          </div>
          <p className="text-[10px] text-[#3C5C47] dark:text-[#9CB0A3] leading-snug">
            Click a mountain and drag smoothly to sketch a live 3D tunnel curve (<span className="text-cyan-600 dark:text-cyan-400 font-bold">cyan</span> = deep inside, <span className="text-amber-600 dark:text-[#F3C454] font-bold">amber</span> = thin wall, <span className="text-emerald-600 dark:text-[#2BB673] font-bold">green</span> = open exit). Release to build the full cavern; press <span className="font-bold">Esc</span> to cancel mid-drag.
          </p>
          <div className="pt-1.5 border-t-2 border-[#365B43]/60 space-y-1">
            <label className="flex items-center justify-between text-[11px] font-bold text-slate-800 dark:text-[#EFE9DB] cursor-pointer">
              <span>Auto-hide scenery while sculpting</span>
              <input
                type="checkbox"
                checked={(window as unknown as { __makerHideSceneryOnSculpt?: boolean }).__makerHideSceneryOnSculpt === true}
                onChange={(e) => {
                  (window as unknown as { __makerHideSceneryOnSculpt?: boolean }).__makerHideSceneryOnSculpt =
                    e.target.checked;
                  store.updateLevel('toggle auto-hide scenery on sculpt', (l) => ({ ...l }), false);
                }}
                className="accent-[#F3C454] w-3.5 h-3.5"
              />
            </label>
            <label className="flex items-center justify-between text-[11px] font-bold text-slate-800 dark:text-[#EFE9DB] cursor-pointer">
              <span>Hide all scenery now (Clay View)</span>
              <input
                type="checkbox"
                checked={Boolean((window as unknown as { __makerMinimalSculptAlways?: boolean }).__makerMinimalSculptAlways)}
                onChange={(e) => {
                  (window as unknown as { __makerMinimalSculptAlways?: boolean }).__makerMinimalSculptAlways =
                    e.target.checked;
                  store.updateLevel('toggle minimal sculpt clay view', (l) => ({ ...l }), false);
                }}
                className="accent-[#F3C454] w-3.5 h-3.5"
              />
            </label>
          </div>
        </div>

        {/* Cave Carver & Multi-Surface Hand-Paint Brush Palette + Brush Size Settings */}
        <div className="p-3 rounded-2xl bg-[#D1E2CE] dark:bg-[#0F1C14] border-2 border-[#365B43] space-y-2.5">
          <FieldLabel text="Cave Carving & Hand-Paint Brushes" />
          <div className="grid grid-cols-3 gap-1.5">
            {caveBrushes.map((b) => {
              const active = activeTool === 'terrain' && brush === b.id;
              return (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => {
                    setTool('terrain');
                    setBrush(b.id);
                  }}
                  className={`px-2 py-1.5 rounded-xl text-[10px] font-extrabold border-2 transition ${
                    active
                      ? 'bg-[#F3C454] border-[#2F503B] text-[#171C18]'
                      : 'bg-[#E6F0E4] dark:bg-[#1B2F23] border-[#365B43] text-slate-800 dark:text-[#CBE0D2] hover:border-[#F3C454]/70'
                  }`}
                >
                  {b.label}
                </button>
              );
            })}
          </div>

          {/* Direct Brush Size, Quick Tunnel Presets, Falloff & Strength inside Caves Panel */}
          <div className="pt-2 border-t-2 border-[#365B43]/60 space-y-2">
            <FieldLabel text="Cave Brush Size & Tunnel Width" />
            <div className="grid grid-cols-4 gap-1">
              {[
                { r: 3.5, label: '3.5m Narrow' },
                { r: 5.0, label: '5m Tunnel' },
                { r: 8.0, label: '8m Cavern' },
                { r: 12.0, label: '12m Hall' },
              ].map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => {
                    setTool('terrain');
                    setBrushRadius(preset.r);
                  }}
                  className={`py-1 rounded-lg text-[10px] font-extrabold border-2 transition-colors ${
                    Math.abs(brushRadius - preset.r) < 0.4
                      ? 'bg-[#F3C454] border-[#2F503B] text-[#171C18]'
                      : 'bg-[#E6F0E4] dark:bg-[#1B2F23] border-[#365B43] text-slate-700 dark:text-[#9CB0A3]'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>

            <label className="block space-y-0.5">
              <div className="flex justify-between text-[11px] font-bold text-slate-800 dark:text-[#EFE9DB]">
                <span>Brush Radius (Tunnel Size)</span>
                <span className="tabular-nums text-[#3C5C47] dark:text-[#F3C454] font-bold">{brushRadius.toFixed(1)}m</span>
              </div>
              <input
                type="range"
                min={2.5}
                max={16}
                step={0.5}
                value={brushRadius}
                onChange={(e) => setBrushRadius(Number(e.target.value))}
                className="w-full accent-[#F3C454]"
              />
            </label>

            <label className="block space-y-0.5">
              <div className="flex justify-between text-[11px] font-bold text-slate-800 dark:text-[#EFE9DB]">
                <span>Brush Strength</span>
                <span className="tabular-nums text-[#3C5C47] dark:text-[#9CB0A3]">
                  {Math.round(store.terrainBrushStrength * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0.2}
                max={1.5}
                step={0.05}
                value={store.terrainBrushStrength}
                onChange={(e) => store.setTerrainBrushStrength(Number(e.target.value))}
                className="w-full accent-[#2BB673]"
              />
            </label>

            <div className="grid grid-cols-4 gap-1">
              {(['smooth', 'dome', 'peak', 'plateau'] as TerrainBrushFalloff[]).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => store.setTerrainBrushFalloff(f)}
                  className={`py-1 rounded-lg text-[10px] font-extrabold capitalize border-2 transition-colors ${
                    store.terrainBrushFalloff === f
                      ? 'bg-[#F3C454] border-[#2F503B] text-[#171C18]'
                      : 'bg-[#E6F0E4] dark:bg-[#1B2F23] border-[#365B43] text-slate-700 dark:text-[#9CB0A3]'
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="space-y-1 max-h-36 overflow-y-auto maker-scroll">
          {caves.length === 0 ? (
            <div className="text-xs text-[#3C5C47] dark:text-[#9CB0A3] p-3 rounded-xl bg-[#D1E2CE] dark:bg-[#0F1C14] border-2 border-[#365B43]">
              No caves yet — select <strong>Carve Tunnel</strong> and drag inside any mountain or hillside.
            </div>
          ) : (
            caves.map((c, idx) => {
              const active = selectedCave?.id === c.id;
              const nodeCount = c.tunnelNodes?.length ?? 0;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => {
                    store.setSelectedCaveId(c.id);
                    store.focusCameraOnWorldPoint({
                      id: c.id,
                      x: c.x,
                      y: (c.floorElevation ?? sampleTerrainHeight(terrain, c.x, c.z)) + 1.5,
                      z: c.z,
                      distance: 22,
                    });
                  }}
                  className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-xl text-left text-xs font-extrabold border-2 transition-colors ${
                    active
                      ? 'bg-[#F3C454] border-[#2F503B] text-[#171C18]'
                      : 'bg-[#D1E2CE] dark:bg-[#0F1C14] border-[#365B43] text-slate-800 dark:text-[#CBE0D2] hover:border-[#F3C454]/70'
                  }`}
                >
                  <span className="truncate">{c.name || `Cave Grotto ${idx + 1}`}</span>
                  <span className="text-[10px] tabular-nums opacity-75">
                    {nodeCount > 0 ? `${nodeCount} segs · ` : ''}
                    {Math.round(c.x)}, {Math.round(c.z)}
                  </span>
                </button>
              );
            })
          )}
        </div>

        {selectedCave && (
          <div className="p-3 rounded-2xl bg-[#D1E2CE] dark:bg-[#0F1C14] border-2 border-[#365B43] space-y-3">
            <div className="flex items-center gap-1.5">
              <input
                type="text"
                value={selectedCave.name ?? 'Cave Grotto'}
                onChange={(e) => patchCave('rename cave', { name: e.target.value })}
                className="flex-1 min-w-0 px-2.5 py-1.5 rounded-xl bg-[#E6F0E4] dark:bg-[#1B2F23] border-2 border-[#365B43] text-xs font-extrabold text-slate-900 dark:text-[#F7F3E9]"
              />
              {(selectedCave.tunnelNodes?.length ?? 0) > 1 && (
                <button
                  type="button"
                  onClick={() => {
                    const trimmed = (selectedCave.tunnelNodes ?? []).slice(0, -1);
                    patchCave('undo last cave segment', { tunnelNodes: trimmed }, true);
                  }}
                  className="px-2 py-1.5 rounded-xl bg-[#F3C454]/20 border-2 border-[#365B43] text-amber-800 dark:text-[#F3C454] text-[10px] font-black hover:bg-[#F3C454]/30 shrink-0"
                  title="Remove last carved tunnel segment"
                >
                  Undo Seg
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  store.updateLevel(
                    'delete cave grotto',
                    (lvl) => ({
                      ...lvl,
                      terrain: {
                        ...(lvl.terrain ?? createInitialTerrain()),
                        caves: (lvl.terrain?.caves ?? []).filter((c) => c.id !== selectedCave.id),
                      },
                    }),
                    true
                  );
                }}
                className="p-1.5 rounded-xl bg-[#F2545B]/15 border-2 border-[#365B43] text-[#F2545B] hover:bg-[#F2545B]/25 shrink-0"
                title="Delete cave"
              >
                <Trash2 size={13} />
              </button>
            </div>

            {/* Cave Elevation & Position Relative to Mountain */}
            <div className="p-2.5 rounded-xl bg-[#E6F0E4] dark:bg-[#1B2F23] space-y-2 border-2 border-[#365B43]">
              <FieldLabel text="Cave Elevation & Mountain Position" />
              {(() => {
                const curFloorY =
                  selectedCave.floorElevation ??
                  selectedCave.tunnelNodes?.[0]?.floorY ??
                  Math.max(
                    IslandTerrain.waterLevel + 0.55,
                    Math.min(sampleTerrainHeight(terrain, selectedCave.x, selectedCave.z), 2.5)
                  );
                const mountainPeakH = sampleTerrainHeight(terrain, selectedCave.x, selectedCave.z);
                const applyCaveElevation = (nextY: number, recordUndo = false) => {
                  const clampedY = Number(nextY.toFixed(2));
                  const nextNodes = (selectedCave.tunnelNodes ?? []).map((n) => ({
                    ...n,
                    floorY: clampedY,
                  }));
                  patchCave(
                    'adjust cave floor elevation',
                    {
                      floorElevation: clampedY,
                      tunnelNodes: nextNodes.length > 0 ? nextNodes : selectedCave.tunnelNodes,
                    },
                    recordUndo
                  );
                };
                const shiftCavePosition = (dx: number, dz: number, recordUndo = false) => {
                  const nx = Number((selectedCave.x + dx).toFixed(2));
                  const nz = Number((selectedCave.z + dz).toFixed(2));
                  const nextNodes = (selectedCave.tunnelNodes ?? []).map((n) => ({
                    ...n,
                    x: Number((n.x + dx).toFixed(2)),
                    z: Number((n.z + dz).toFixed(2)),
                  }));
                  patchCave(
                    'shift cave position relative to mountain',
                    {
                      x: nx,
                      z: nz,
                      tunnelNodes: nextNodes.length > 0 ? nextNodes : selectedCave.tunnelNodes,
                    },
                    recordUndo
                  );
                };
                return (
                  <div className="space-y-2">
                    <label className="block space-y-0.5">
                      <div className="flex justify-between text-[11px] font-bold text-slate-800 dark:text-[#EFE9DB]">
                        <span>Floor Elevation (Y)</span>
                        <span className="tabular-nums text-[#0284C7] dark:text-[#38BDF8] font-bold">
                          {curFloorY.toFixed(1)}m{' '}
                          <span className="text-[10px] text-[#3C5C47] dark:text-[#9CB0A3] font-normal">
                            ({curFloorY < 0 ? 'Underground · ' : ''}Roof {mountainPeakH.toFixed(1)}m)
                          </span>
                        </span>
                      </div>
                      <input
                        type="range"
                        min={-18.0}
                        max={16.0}
                        step={0.1}
                        value={curFloorY}
                        onChange={(e) => applyCaveElevation(Number(e.target.value), false)}
                        className="w-full accent-[#38BDF8]"
                      />
                    </label>

                    <div className="grid grid-cols-2 gap-2">
                      <label className="block space-y-0.5">
                        <div className="flex justify-between text-[10px] font-bold text-slate-800 dark:text-[#EFE9DB]">
                          <span>West / East (X)</span>
                          <span className="tabular-nums text-[#3C5C47] dark:text-[#9CB0A3]">{selectedCave.x.toFixed(1)}m</span>
                        </div>
                        <input
                          type="range"
                          min={-85}
                          max={85}
                          step={0.5}
                          value={selectedCave.x}
                          onChange={(e) => shiftCavePosition(Number(e.target.value) - selectedCave.x, 0, false)}
                          className="w-full accent-[#2BB673]"
                        />
                      </label>
                      <label className="block space-y-0.5">
                        <div className="flex justify-between text-[10px] font-bold text-slate-800 dark:text-[#EFE9DB]">
                          <span>North / South (Z)</span>
                          <span className="tabular-nums text-[#3C5C47] dark:text-[#9CB0A3]">{selectedCave.z.toFixed(1)}m</span>
                        </div>
                        <input
                          type="range"
                          min={-85}
                          max={85}
                          step={0.5}
                          value={selectedCave.z}
                          onChange={(e) => shiftCavePosition(0, Number(e.target.value) - selectedCave.z, false)}
                          className="w-full accent-[#2BB673]"
                        />
                      </label>
                    </div>

                    <div className="grid grid-cols-5 gap-1">
                      <button
                        type="button"
                        onClick={() => shiftCavePosition(-1.5, 0, true)}
                        className="py-1 rounded-lg bg-[#D1E2CE] dark:bg-[#0F1C14] border border-[#365B43] text-[10px] font-bold text-slate-800 dark:text-[#CBE0D2] hover:border-[#F3C454]"
                      >
                        ← West
                      </button>
                      <button
                        type="button"
                        onClick={() => shiftCavePosition(1.5, 0, true)}
                        className="py-1 rounded-lg bg-[#D1E2CE] dark:bg-[#0F1C14] border border-[#365B43] text-[10px] font-bold text-slate-800 dark:text-[#CBE0D2] hover:border-[#F3C454]"
                      >
                        East →
                      </button>
                      <button
                        type="button"
                        onClick={() => shiftCavePosition(0, -1.5, true)}
                        className="py-1 rounded-lg bg-[#D1E2CE] dark:bg-[#0F1C14] border border-[#365B43] text-[10px] font-bold text-slate-800 dark:text-[#CBE0D2] hover:border-[#F3C454]"
                      >
                        ↑ North
                      </button>
                      <button
                        type="button"
                        onClick={() => shiftCavePosition(0, 1.5, true)}
                        className="py-1 rounded-lg bg-[#D1E2CE] dark:bg-[#0F1C14] border border-[#365B43] text-[10px] font-bold text-slate-800 dark:text-[#CBE0D2] hover:border-[#F3C454]"
                      >
                        South ↓
                      </button>
                      <button
                        type="button"
                        onClick={() => applyCaveElevation(1.55, true)}
                        className="py-1 rounded-lg bg-[#F3C454]/20 border border-[#2F503B] text-amber-800 dark:text-[#F3C454] text-[10px] font-black hover:bg-[#F3C454]/30"
                        title="Reset floor elevation to mountain base (1.55m)"
                      >
                        Base Y
                      </button>
                    </div>
                  </div>
                );
              })()}
            </div>

            {/* Multi-Surface Cave Presets */}
            <div className="space-y-1.5">
              <FieldLabel text="Multi-Surface Cave Presets" />
              <div className="grid grid-cols-2 gap-1.5">
                {surfacePresets.map((p) => {
                  const isActive = selectedCave.surfacePreset === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() =>
                        patchCave(
                          `apply ${p.label} cave preset`,
                          applyCaveSurfacePresetValues(p.id),
                          true
                        )
                      }
                      className={`px-2 py-1.5 rounded-xl text-[10px] font-extrabold text-left border-2 transition-colors ${
                        isActive
                          ? 'bg-[#F3C454] border-[#2F503B] text-[#171C18]'
                          : 'bg-[#E6F0E4] dark:bg-[#1B2F23] border-[#365B43] text-slate-800 dark:text-[#CBE0D2]'
                      }`}
                    >
                      {p.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Ground, Ceiling & Formation Mix */}
            <div className="space-y-1.5 pt-1 border-t-2 border-[#365B43]/60">
              <FieldLabel text="Ground Surfaces & Formations" />
              {[
                { key: 'mossDensity', label: 'Moss Carpet', min: 0, max: 1.5, step: 0.05, fallback: 0.65 },
                { key: 'puddleDensity', label: 'Reflective Puddles', min: 0, max: 1.5, step: 0.05, fallback: 0.45 },
                { key: 'grassDensity', label: 'Cave Grass Tufts', min: 0, max: 1.5, step: 0.05, fallback: 0.25 },
                { key: 'stalactiteDensity', label: 'Stalactites (Ceiling)', min: 0, max: 1.5, step: 0.05, fallback: 0.65 },
                { key: 'stalagmiteDensity', label: 'Stalagmites (Floor)', min: 0, max: 1.5, step: 0.05, fallback: 0.5 },
                { key: 'crystalDensity', label: 'Glowing Crystals', min: 0, max: 1.5, step: 0.05, fallback: 0.5 },
              ].map((s) => {
                const rawVal = (selectedCave as unknown as Record<string, number | undefined>)[s.key];
                const val = typeof rawVal === 'number' ? rawVal : s.fallback;
                return (
                  <label key={s.key} className="block space-y-0.5">
                    <div className="flex justify-between text-[11px] font-bold text-slate-800 dark:text-[#EFE9DB]">
                      <span>{s.label}</span>
                      <span className="tabular-nums text-[#3C5C47] dark:text-[#9CB0A3]">{Math.round(val * 100)}%</span>
                    </div>
                    <input
                      type="range"
                      min={s.min}
                      max={s.max}
                      step={s.step}
                      value={val}
                      onChange={(e) =>
                        patchCave(`adjust ${s.label}`, {
                          surfacePreset: 'custom',
                          [s.key]: Number(e.target.value),
                        })
                      }
                      className="w-full accent-[#2BB673]"
                    />
                  </label>
                );
              })}
            </div>

            {/* Ceiling Water Drips to Puddles FX */}
            <div className="space-y-1.5 pt-2 border-t-2 border-[#365B43]/60">
              <label className="flex items-center justify-between text-xs font-bold text-slate-800 dark:text-[#EFE9DB] cursor-pointer">
                <span>Ceiling Drips → Puddles FX</span>
                <input
                  type="checkbox"
                  checked={selectedCave.hasCeilingDrips !== false}
                  onChange={(e) =>
                    patchCave('toggle ceiling drips', { hasCeilingDrips: e.target.checked }, true)
                  }
                  className="accent-[#38BDF8] w-4 h-4"
                />
              </label>
              {selectedCave.hasCeilingDrips !== false && (
                <label className="block space-y-0.5">
                  <div className="flex justify-between text-[11px] font-bold text-slate-800 dark:text-[#EFE9DB]">
                    <span>Drip Frequency &amp; Ripples</span>
                    <span className="tabular-nums text-[#3C5C47] dark:text-[#9CB0A3]">
                      {Math.round((selectedCave.dripRate ?? 0.6) * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.1}
                    max={1.5}
                    step={0.05}
                    value={selectedCave.dripRate ?? 0.6}
                    onChange={(e) => patchCave('drip rate', { dripRate: Number(e.target.value) })}
                    className="w-full accent-[#38BDF8]"
                  />
                </label>
              )}
            </div>

            {/* Hanging Upside-Down Bats + Proximity Scare Rule */}
            <div className="space-y-2 pt-2 border-t-2 border-[#365B43]/60">
              <div className="flex items-center justify-between">
                <label className="flex items-center gap-2 text-xs font-bold text-slate-800 dark:text-[#EFE9DB] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={selectedCave.hasHangingBats !== false}
                    onChange={(e) =>
                      patchCave('toggle hanging bats', { hasHangingBats: e.target.checked }, true)
                    }
                    className="accent-[#F3C454] w-4 h-4"
                  />
                  <span>Upside-Down Hanging Bats</span>
                </label>
                {selectedCave.hasHangingBats !== false && (
                  <button
                    type="button"
                    onClick={() => {
                      winFlags.__makerForceScareCaveId = selectedCave.id;
                      window.setTimeout(() => {
                        if (winFlags.__makerForceScareCaveId === selectedCave.id) {
                          winFlags.__makerForceScareCaveId = null;
                        }
                      }, 4600);
                    }}
                    className={`px-2 py-0.5 rounded-lg text-[10px] ${EMBOSSED_TAB_BASE} ${EMBOSSED_TAB_YELLOW}`}
                  >
                    Test Scare Bats!
                  </button>
                )}
              </div>

              {selectedCave.hasHangingBats !== false && (
                <>
                  <label className="block space-y-0.5">
                    <div className="flex justify-between text-[11px] font-bold text-slate-800 dark:text-[#EFE9DB]">
                      <span>Roosting Bat Count</span>
                      <span className="tabular-nums text-[#3C5C47] dark:text-[#9CB0A3]">{selectedCave.batCount ?? 5}</span>
                    </div>
                    <input
                      type="range"
                      min={1}
                      max={16}
                      step={1}
                      value={selectedCave.batCount ?? 5}
                      onChange={(e) => patchCave('bat count', { batCount: Number(e.target.value) })}
                      className="w-full accent-[#F3C454]"
                    />
                  </label>
                  <label className="block space-y-0.5">
                    <div className="flex justify-between text-[11px] font-bold text-slate-800 dark:text-[#EFE9DB]">
                      <span>Rule: Scare &amp; Fly-Away Distance</span>
                      <span className="tabular-nums text-[#3C5C47] dark:text-[#9CB0A3]">
                        {(selectedCave.batScareRadius ?? 6.5).toFixed(1)}m
                      </span>
                    </div>
                    <input
                      type="range"
                      min={2.5}
                      max={16}
                      step={0.5}
                      value={selectedCave.batScareRadius ?? 6.5}
                      onChange={(e) =>
                        patchCave('bat scare radius', { batScareRadius: Number(e.target.value) })
                      }
                      className="w-full accent-[#F3C454]"
                    />
                  </label>
                </>
              )}
            </div>

            {/* Wall Torches & Entrance Dimensions */}
            <div className="space-y-1.5 pt-2 border-t-2 border-[#365B43]/60">
              <FieldLabel text="Torches & Chamber Dimensions" />
              <label className="block space-y-0.5">
                <div className="flex justify-between text-[11px] font-bold text-slate-800 dark:text-[#EFE9DB]">
                  <span>Flickering Wall Torches</span>
                  <span className="tabular-nums text-[#3C5C47] dark:text-[#9CB0A3]">{selectedCave.torchCount ?? 2}</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={8}
                  step={1}
                  value={selectedCave.torchCount ?? 2}
                  onChange={(e) => patchCave('torch count', { torchCount: Number(e.target.value) })}
                  className="w-full accent-[#F3C454]"
                />
              </label>

              {[
                { key: 'entranceWidth', label: 'Entrance Width', min: 0.6, max: 2.2, step: 0.05 },
                { key: 'entranceHeight', label: 'Entrance Height', min: 0.6, max: 2.2, step: 0.05 },
                { key: 'archSharpness', label: 'Arch Sharpness', min: 0.1, max: 1.0, step: 0.05 },
                { key: 'cavityDepth', label: 'Chamber Depth', min: 0.6, max: 2.2, step: 0.05 },
                { key: 'cavityWidth', label: 'Chamber Width', min: 0.6, max: 2.2, step: 0.05 },
              ].map((s) => {
                const val = Number((selectedCave as unknown as Record<string, number>)[s.key] ?? 1);
                return (
                  <label key={s.key} className="block space-y-0.5">
                    <div className="flex justify-between text-[11px] font-bold text-slate-800 dark:text-[#EFE9DB]">
                      <span>{s.label}</span>
                      <span className="tabular-nums text-[#3C5C47] dark:text-[#9CB0A3]">{Math.round(val * 100)}%</span>
                    </div>
                    <input
                      type="range"
                      min={s.min}
                      max={s.max}
                      step={s.step}
                      value={val}
                      onChange={(e) =>
                        patchCave(`adjust ${s.label}`, { [s.key]: Number(e.target.value) })
                      }
                      className="w-full accent-[#2BB673]"
                    />
                  </label>
                );
              })}
            </div>

            <div className="flex items-center justify-between pt-1">
              <span className="text-[11px] font-bold text-slate-800 dark:text-[#EFE9DB]">Crystal Color</span>
              <input
                type="color"
                value={selectedCave.crystalColor ?? '#67E8F9'}
                onChange={(e) => patchCave('crystal color', { crystalColor: e.target.value })}
                className="w-7 h-6 rounded border-0 bg-transparent cursor-pointer"
              />
            </div>

            <label className="flex items-center justify-between text-xs font-bold text-slate-800 dark:text-[#EFE9DB] cursor-pointer pt-1 border-t-2 border-[#365B43]/60">
              <span>Interior Spring Pool</span>
              <input
                type="checkbox"
                checked={Boolean(selectedCave.hasSpring)}
                onChange={(e) => patchCave('toggle interior spring', { hasSpring: e.target.checked }, true)}
                className="accent-[#38BDF8] w-4 h-4"
              />
            </label>
          </div>
        )}
      </aside>
    );
  }

  // --- DOMAIN: STYLIZED GRASS FIELD & GRASS-TO-DIRT OVERHANG LEVELS ---
  if (domain === 'grass') {
    const grassCfg = resolveGrassConfig(currentLevel.grass);
    const patchGrass = (patch: Partial<GrassFieldConfig>, recordUndo = false) => {
      store.updateLevel(
        'adjust stylized grass',
        (lvl) => ({
          ...lvl,
          grass: {
            ...resolveGrassConfig(lvl.grass),
            ...patch,
          },
        }),
        recordUndo
      );
    };
    const activeQuality: GrassQuality = grassCfg.enabled ? grassCfg.quality : 'off';
    const qualities: { id: GrassQuality; label: string }[] = [
      { id: 'off', label: 'Off' },
      { id: 'light', label: 'Light' },
      { id: 'lush', label: 'Lush' },
      { id: 'dense', label: 'Dense' },
      { id: 'ultra', label: 'Ultra' },
    ];

    return (
      <aside
        onPointerDownCapture={(e) =>
          publishGuidanceFromControlEvent(e, controlHintBadge)
        }
        onFocusCapture={(e) =>
          publishGuidanceFromControlEvent(e, controlHintBadge)
        }
        className={asideScrollClass}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sprout size={16} className="text-[#2BB673]" />
            <h2 className="text-sm font-black text-slate-900 dark:text-[#F7F3E9]">
              Grass &amp; Meadows
            </h2>
          </div>
          <span className="text-[11px] font-black tabular-nums text-[#2BB673]">
            {activeQuality === 'off' ? 'Off' : `3D Grass · ${Math.round(grassCfg.viewDistance)}m`}
          </span>
        </div>

        {/* FAT GRAPHIC GRASS BRUSHES */}
        <div className="p-3 rounded-2xl bg-[#D1E2CE] dark:bg-[#0F1C14] border-2 border-[#365B43] space-y-2.5">
          <FieldLabel text="Paint 3D Grass" />
          <div className="grid grid-cols-2 gap-2">
            <SkeuoHoverTip
              title="Paint 3D Grass"
              description="Brush lush green **3D GRASS** blades and turf over your hills and valleys."
              placement="left"
            >
              <button
                type="button"
                onClick={() => {
                  setTool('terrain');
                  setBrush('paintGrass');
                }}
                className={`w-full p-2.5 rounded-2xl border-[3px] flex items-center gap-2.5 text-left transition-all ${
                  activeTool === 'terrain' && brush === 'paintGrass'
                    ? 'bg-[#F3C454] border-[#254230] text-[#171C18] shadow-[inset_0_2px_0_rgba(255,255,255,0.75)]'
                    : 'bg-[#E6F0E4] dark:bg-[#182C20] border-[#365B43] text-slate-900 dark:text-[#F7F3E9] hover:border-[#F3C454]'
                }`}
              >
                <DrawnTextureBrushIcon texture="grass" size={40} className="shrink-0" />
                <div className="min-w-0">
                  <div className="text-xs font-display font-black uppercase leading-tight">
                    Paint Grass
                  </div>
                  <div className="text-[10px] font-bold opacity-80 leading-tight mt-0.5">
                    3D Green Meadow
                  </div>
                </div>
              </button>
            </SkeuoHoverTip>

            <SkeuoHoverTip
              title="Clear Grass to Dirt"
              description="Wipes away **3D GRASS** blades to reveal the natural brown **DIRT** underneath."
              placement="left"
            >
              <button
                type="button"
                onClick={() => {
                  setTool('terrain');
                  setBrush('paintGrassErase');
                }}
                className={`w-full p-2.5 rounded-2xl border-[3px] flex items-center gap-2.5 text-left transition-all ${
                  activeTool === 'terrain' && brush === 'paintGrassErase'
                    ? 'bg-[#F3C454] border-[#254230] text-[#171C18] shadow-[inset_0_2px_0_rgba(255,255,255,0.75)]'
                    : 'bg-[#E6F0E4] dark:bg-[#182C20] border-[#365B43] text-slate-900 dark:text-[#F7F3E9] hover:border-[#F3C454]'
                }`}
              >
                <DrawnTextureBrushIcon texture="dirt" size={40} className="shrink-0" />
                <div className="min-w-0">
                  <div className="text-xs font-display font-black uppercase leading-tight">
                    Clear Grass
                  </div>
                  <div className="text-[10px] font-bold opacity-80 leading-tight mt-0.5">
                    Back to Dirt
                  </div>
                </div>
              </button>
            </SkeuoHoverTip>
          </div>
        </div>

        {/* 3D GRASS DENSITY & BLADE LEVELS */}
        <div className="p-3 rounded-2xl bg-[#D1E2CE] dark:bg-[#0F1C14] border-2 border-[#365B43] space-y-2.5">
          <FieldLabel text="3D Grass Lushness & Blade Levels" />
          <div className="grid grid-cols-5 gap-1">
            {qualities.map((q) => (
              <button
                key={q.id}
                type="button"
                onClick={() =>
                  patchGrass(
                    q.id === 'off' ? { enabled: false, quality: 'off' } : { enabled: true, quality: q.id },
                    true
                  )
                }
                className={`py-1.5 rounded-xl text-[10px] font-black border-2 transition-colors ${
                  activeQuality === q.id
                    ? 'border-[#254230] bg-[#F3C454] text-[#171C18]'
                    : 'border-[#365B43] bg-[#E6F0E4] dark:bg-[#182C20] text-slate-700 dark:text-[#CBE0D2]'
                }`}
              >
                {q.label}
              </button>
            ))}
          </div>

          {activeQuality !== 'off' && (
            <div className="space-y-2 pt-1">
              <div className="grid grid-cols-2 gap-2">
                <label className="flex items-center justify-between px-2.5 py-1.5 rounded-xl bg-[#E6F0E4] dark:bg-[#182C20] border-2 border-[#365B43] text-[11px] font-bold text-slate-800 dark:text-[#EFE9DB]">
                  <span>Base Green</span>
                  <input
                    type="color"
                    value={grassCfg.primaryColor ?? '#347A38'}
                    onChange={(e) => patchGrass({ primaryColor: e.target.value })}
                    className="w-6 h-5 rounded border-0 bg-transparent cursor-pointer"
                  />
                </label>
                <label className="flex items-center justify-between px-2.5 py-1.5 rounded-xl bg-[#E6F0E4] dark:bg-[#182C20] border-2 border-[#365B43] text-[11px] font-bold text-slate-800 dark:text-[#EFE9DB]">
                  <span>Sunlit Tips</span>
                  <input
                    type="color"
                    value={grassCfg.secondaryColor ?? '#8ED14F'}
                    onChange={(e) => patchGrass({ secondaryColor: e.target.value })}
                    className="w-6 h-5 rounded border-0 bg-transparent cursor-pointer"
                  />
                </label>
              </div>

              {[
                { key: 'grassCoverage', label: 'Grass Thickness / Cover', min: 0.3, max: 2.0, step: 0.05, defaultVal: 1.0, fmt: (v: number) => `${Math.round(v * 100)}%` },
                { key: 'bladeHeight', label: '3D Blade Height', min: 0.25, max: 1.85, step: 0.05, defaultVal: 0.44, fmt: (v: number) => `${v.toFixed(2)}m` },
                { key: 'carexMix', label: 'Tall Meadow Tuft Mix', min: 0, max: 1, step: 0.05, defaultVal: 0.34, fmt: (v: number) => `${Math.round(v * 100)}%` },
                { key: 'tuftClumpiness', label: 'Meadow Clumpiness', min: 0, max: 1, step: 0.05, defaultVal: 0.56, fmt: (v: number) => `${Math.round(v * 100)}%` },
                { key: 'windWaveStrength', label: 'Wind Breeze Sway', min: 0.2, max: 2.0, step: 0.1, defaultVal: 1.0, fmt: (v: number) => `${Math.round(v * 100)}%` },
              ].map((s) => {
                const val = Number((grassCfg as unknown as Record<string, number>)[s.key] ?? s.defaultVal);
                return (
                  <label key={s.key} className="block space-y-0.5">
                    <div className="flex justify-between text-[11px] font-bold text-slate-800 dark:text-[#EFE9DB]">
                      <span>{s.label}</span>
                      <span className="tabular-nums text-[#3C5C47] dark:text-[#9CB0A3]">{s.fmt(val)}</span>
                    </div>
                    <input
                      type="range"
                      min={s.min}
                      max={s.max}
                      step={s.step}
                      value={val}
                      onChange={(e) => patchGrass({ [s.key]: Number(e.target.value) })}
                      className="w-full accent-[#2BB673]"
                    />
                  </label>
                );
              })}
            </div>
          )}
        </div>

        {/* GRASS-TO-DIRT OVERHANGING SOD UNDERLAYER (CREEK BANKS & TRAILS) */}
        <div className="p-3 rounded-2xl bg-[#D1E2CE] dark:bg-[#0F1C14] border-2 border-[#365B43] space-y-2.5">
          <FieldLabel text="Grass-to-Dirt Overhang Lip" />
          <p className="text-[11px] font-bold text-[#3C5C47] dark:text-[#A4C7B0] leading-snug">
            Creates a thick green **GRASS OVERHANG LIP** and dark root shadow where **GRASS** meets **DIRT** trails or carved **RIVER BANKS**.
          </p>
          <label className="flex items-center justify-between text-[11px] font-extrabold text-slate-800 dark:text-[#EFE9DB] cursor-pointer">
            <span>3D Overhanging Grass Lip</span>
            <input
              type="checkbox"
              checked={grassCfg.underlayerOverhang !== false}
              onChange={(e) => patchGrass({ underlayerOverhang: e.target.checked }, true)}
              className="accent-[#2BB673] w-4 h-4"
            />
          </label>
          <label className="block space-y-0.5">
            <div className="flex justify-between text-[11px] font-bold text-slate-800 dark:text-[#EFE9DB]">
              <span>Overhang Lip Thickness</span>
              <span className="tabular-nums text-[#2BB673]">
                {Math.round((grassCfg.underlayerThickness ?? 0.88) * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={0.25}
              max={1.5}
              step={0.05}
              value={grassCfg.underlayerThickness ?? 0.88}
              onChange={(e) => patchGrass({ underlayerThickness: Number(e.target.value) })}
              className="w-full accent-[#2BB673]"
            />
          </label>
          <label className="block space-y-0.5">
            <div className="flex justify-between text-[11px] font-bold text-slate-800 dark:text-[#EFE9DB]">
              <span>Grass-to-Dirt Edge (Smooth Fade ↔ Sharp Lip)</span>
              <span className="tabular-nums text-[#2BB673]">
                {Math.round((grassCfg.underlayerContrast ?? 0.92) * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={0.15}
              max={1.5}
              step={0.05}
              value={grassCfg.underlayerContrast ?? 0.92}
              onChange={(e) => patchGrass({ underlayerContrast: Number(e.target.value) })}
              className="w-full accent-[#2BB673]"
            />
          </label>
        </div>
      </aside>
    );
  }

  // --- DOMAIN: DIRT, PEBBLES & ROADS ---
  if (domain === 'dirtRoads') {
    const dc: DirtAndRoadConfig = terrain.dirtAndRoadConfig ?? createDefaultDirtAndRoadConfig();
    const roads = terrain.roads ?? [];
    const selectedRoad = roads.find((r) => r.id === store.selectedRoadId) ?? roads[0] ?? null;

    const patchDirt = (label: string, patch: Partial<DirtAndRoadConfig>, recordUndo = false) => {
      store.updateLevel(
        label,
        (lvl) => {
          const base = lvl.terrain ?? createInitialTerrain();
          return {
            ...lvl,
            terrain: {
              ...base,
              dirtAndRoadConfig: {
                ...(base.dirtAndRoadConfig ?? createDefaultDirtAndRoadConfig()),
                ...patch,
              },
            },
          };
        },
        recordUndo
      );
    };

    const patchRoad = (_label: string, patch: Partial<RoadSpline>, recordUndo = false, reapply = false) => {
      if (!selectedRoad) return;
      store.updateRoadSpline(selectedRoad.id, patch, reapply, recordUndo);
    };

    return (
      <aside
      onPointerDownCapture={(e) =>
        publishGuidanceFromControlEvent(e, controlHintBadge)
      }
      onFocusCapture={(e) =>
        publishGuidanceFromControlEvent(e, controlHintBadge)
      }
      className={asideScrollClass}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Route size={16} className="text-[#C2854E]" />
            <h2 className="text-sm font-extrabold">Dirt, Pebbles &amp; Roads</h2>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-1">
          {(
            [
              ['paintDirt', 'Paint Dirt'],
              ['paintRoad', 'Carve Road'],
              ['paintCobble', 'Cobble'],
            ] as const
          ).map(([id, lbl]) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                setTool('terrain');
                setBrush(id);
              }}
              className={`py-1.5 rounded-xl text-[10px] font-bold border ${
                activeTool === 'terrain' && brush === id
                  ? 'bg-[#C2854E] border-[#C2854E] text-white'
                  : 'bg-slate-100 dark:bg-[#1F2430] border-transparent'
              }`}
            >
              {lbl}
            </button>
          ))}
        </div>

        {/* Ground Detail & Chocolate Soil Presets */}
        <div className="p-3 rounded-2xl bg-slate-100 dark:bg-[#1F2430] space-y-2">
          <FieldLabel text="Ground Surface Presets" />
          <div className="grid grid-cols-2 gap-1.5">
            {[
              {
                label: 'Chocolate River Loam',
                patch: {
                  heroColor: '#765239',
                  secondaryColor: '#523724',
                  shoreEarthColor: '#5C3E2B',
                  noiseKind: 'fineLoam' as DirtNoiseKind,
                  noiseContrast: 0.64,
                  bumpStrength: 0.65,
                  puddleDensity: 0.52,
                  puddleScale: 1.0,
                  pebbleDensity: 0.72,
                  pebbleColor: '#7A6E63',
                },
              },
              {
                label: 'Pebbled Forest Trail',
                patch: {
                  heroColor: '#7D583D',
                  secondaryColor: '#563B27',
                  shoreEarthColor: '#63432E',
                  noiseKind: 'rockyGritty' as DirtNoiseKind,
                  noiseContrast: 0.75,
                  bumpStrength: 0.82,
                  puddleDensity: 0.34,
                  puddleScale: 0.85,
                  pebbleDensity: 1.25,
                  pebbleColor: '#857C73',
                },
              },
              {
                label: 'Muddy Puddles & Stones',
                patch: {
                  heroColor: '#5E3F29',
                  secondaryColor: '#3E2819',
                  shoreEarthColor: '#4B311F',
                  noiseKind: 'patchy' as DirtNoiseKind,
                  noiseContrast: 0.72,
                  bumpStrength: 0.7,
                  puddleDensity: 0.88,
                  puddleScale: 1.15,
                  pebbleDensity: 0.9,
                  pebbleColor: '#6E665E',
                },
              },
              {
                label: 'Cracked Dry Earth',
                patch: {
                  heroColor: '#8C6244',
                  secondaryColor: '#63432C',
                  shoreEarthColor: '#6E4C34',
                  noiseKind: 'crackedEarth' as DirtNoiseKind,
                  noiseContrast: 0.8,
                  bumpStrength: 0.78,
                  puddleDensity: 0.12,
                  puddleScale: 0.8,
                  pebbleDensity: 0.65,
                  pebbleColor: '#8E8377',
                },
              },
            ].map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => patchDirt(`apply ${p.label}`, p.patch, true)}
                className="px-2 py-1.5 rounded-xl bg-white dark:bg-[#171A23] text-[10px] font-bold text-left hover:border-[#C2854E] border border-transparent"
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        {/* Dual-Tone Dirt Material, Chocolate Shore Earth & Puddles */}
        <div className="p-3 rounded-2xl bg-slate-100 dark:bg-[#1F2430] space-y-2.5">
          <FieldLabel text="Dirt, Chocolate Shore & Puddles" />
          <div className="grid grid-cols-3 gap-1.5">
            <label className="flex items-center justify-between px-2 py-1.5 rounded-xl bg-white dark:bg-[#171A23] text-[10px] font-semibold">
              <span>Hero</span>
              <input
                type="color"
                value={dc.heroColor}
                onChange={(e) => patchDirt('dirt hero color', { heroColor: e.target.value })}
                className="w-5 h-5 rounded border-0 bg-transparent cursor-pointer"
              />
            </label>
            <label className="flex items-center justify-between px-2 py-1.5 rounded-xl bg-white dark:bg-[#171A23] text-[10px] font-semibold">
              <span>Deep</span>
              <input
                type="color"
                value={dc.secondaryColor}
                onChange={(e) => patchDirt('dirt secondary color', { secondaryColor: e.target.value })}
                className="w-5 h-5 rounded border-0 bg-transparent cursor-pointer"
              />
            </label>
            <label className="flex items-center justify-between px-2 py-1.5 rounded-xl bg-white dark:bg-[#171A23] text-[10px] font-semibold">
              <span>Shore</span>
              <input
                type="color"
                value={dc.shoreEarthColor ?? '#5C3E2B'}
                onChange={(e) => patchDirt('shore earth color', { shoreEarthColor: e.target.value })}
                className="w-5 h-5 rounded border-0 bg-transparent cursor-pointer"
              />
            </label>
          </div>
          <select
            value={dc.noiseKind}
            onChange={(e) => patchDirt('dirt noise kind', { noiseKind: e.target.value as DirtNoiseKind }, true)}
            className="w-full px-2.5 py-1.5 rounded-xl bg-white dark:bg-[#171A23] text-xs font-semibold"
          >
            <option value="fineLoam">Fine Loam Soil</option>
            <option value="crackedEarth">Cracked Dry Earth</option>
            <option value="rockyGritty">Rocky Gritty Grit</option>
            <option value="patchy">Patchy Wild Trail</option>
          </select>
          {[
            { key: 'noiseContrast', label: 'Color Mix Contrast', min: 0, max: 1, fallback: 0.62 },
            { key: 'bumpStrength', label: 'Soil & Pebble Relief', min: 0, max: 1, fallback: 0.65 },
            { key: 'puddleDensity', label: 'Surface Puddle Density', min: 0, max: 1, fallback: 0.48 },
            { key: 'puddleScale', label: 'Puddle Size Scale', min: 0.4, max: 1.8, fallback: 1.0 },
            { key: 'degradeAmount', label: 'Ground Weathering', min: 0, max: 1, fallback: 0.35 },
          ].map((s) => {
            const raw = (dc as unknown as Record<string, number | undefined>)[s.key];
            const val = typeof raw === 'number' ? raw : s.fallback;
            return (
              <label key={s.key} className="block space-y-0.5">
                <div className="flex justify-between text-[11px] font-semibold">
                  <span>{s.label}</span>
                  <span className="tabular-nums text-slate-500">
                    {Math.round(val * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={s.min}
                  max={s.max}
                  step={0.05}
                  value={val}
                  onChange={(e) => patchDirt(`adjust ${s.label}`, { [s.key]: Number(e.target.value) })}
                  className="w-full accent-[#C2854E]"
                />
              </label>
            );
          })}
        </div>

        {/* Pebbles & Stones */}
        <div className="p-3 rounded-2xl bg-slate-100 dark:bg-[#1F2430] space-y-2">
          <FieldLabel text="3D Pebbles & Surface Rocks" />
          <div className="flex items-center justify-between px-2.5 py-1.5 rounded-xl bg-white dark:bg-[#171A23] text-[11px] font-semibold">
            <span>Pebble Tint</span>
            <input
              type="color"
              value={dc.pebbleColor}
              onChange={(e) => patchDirt('pebble tint', { pebbleColor: e.target.value })}
              className="w-6 h-5 rounded border-0 bg-transparent cursor-pointer"
            />
          </div>
          {[
            { key: 'pebbleDensity', label: 'Pebble Density', max: 1.5 },
            { key: 'pebbleSpread', label: 'Cluster Spread', max: 1 },
            { key: 'pebbleShapeRandomness', label: 'Shape Variety', max: 1 },
            { key: 'pebbleHueVariance', label: 'Color Variance', max: 1 },
          ].map((s) => (
            <label key={s.key} className="block space-y-0.5">
              <div className="flex justify-between text-[11px] font-semibold">
                <span>{s.label}</span>
                <span className="tabular-nums text-slate-500">
                  {Math.round(Number((dc as unknown as Record<string, number>)[s.key]) * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={s.max}
                step={0.05}
                value={Number((dc as unknown as Record<string, number>)[s.key])}
                onChange={(e) => patchDirt(`adjust ${s.label}`, { [s.key]: Number(e.target.value) })}
                className="w-full accent-[#64748B]"
              />
            </label>
          ))}
        </div>

        {/* Selected Road / Trail Spline */}
        {selectedRoad && (
          <div className="p-3 rounded-2xl bg-slate-100 dark:bg-[#1F2430] space-y-2">
            <div className="flex items-center justify-between">
              <FieldLabel text={`Road: ${selectedRoad.name}`} />
            </div>
            {[
              { key: 'width', label: 'Road Width', min: 1.4, max: 6.5, step: 0.2, fmt: (v: number) => `${v.toFixed(1)}m` },
              { key: 'recessDepth', label: 'Bed Recess', min: 0, max: 1.0, step: 0.05, fmt: (v: number) => `${v.toFixed(2)}m` },
              { key: 'bankSlopeAngle', label: 'Bank Slope', min: 0.1, max: 1.0, step: 0.05, fmt: (v: number) => `${Math.round(v * 100)}%` },
              { key: 'edgeTransition', label: 'Edge Blend', min: 0.1, max: 1.0, step: 0.05, fmt: (v: number) => `${Math.round(v * 100)}%` },
              { key: 'borderDensity', label: 'Border Flora Density', min: 0, max: 1.5, step: 0.05, fmt: (v: number) => `${Math.round(v * 100)}%` },
              { key: 'borderRandomness', label: 'Border Randomness', min: 0, max: 1.0, step: 0.05, fmt: (v: number) => `${Math.round(v * 100)}%` },
            ].map((s) => {
              const val = Number((selectedRoad as unknown as Record<string, number>)[s.key] ?? 0.5);
              return (
                <label key={s.key} className="block space-y-0.5">
                  <div className="flex justify-between text-[10px] font-semibold">
                    <span>{s.label}</span>
                    <span className="tabular-nums text-slate-500">{s.fmt(val)}</span>
                  </div>
                  <input
                    type="range"
                    min={s.min}
                    max={s.max}
                    step={s.step}
                    value={val}
                    onChange={(e) => patchRoad(`adjust road ${s.label}`, { [s.key]: Number(e.target.value) })}
                    className="w-full accent-[#C2854E]"
                  />
                </label>
              );
            })}
            <select
              value={selectedRoad.borderScatter}
              onChange={(e) =>
                patchRoad('change border scatter', {
                  borderScatter: e.target.value as RoadBorderScatterKind,
                }, true)
              }
              className="w-full px-2.5 py-1.5 rounded-xl bg-white dark:bg-[#171A23] text-xs font-semibold"
            >
              <option value="none">No Road Border</option>
              <option value="wildflowers">Border: Wildflowers</option>
              <option value="grass">Border: Tall Grass</option>
              <option value="boulders">Border: Stones &amp; Rocks</option>
              <option value="mixed">Border: Mixed Foliage</option>
              <option value="custom">Border: Custom Plant/Prop</option>
            </select>
            {selectedRoad.borderScatter === 'custom' && store.customAssets.length > 0 && (
              <select
                value={selectedRoad.borderCustomAssetId ?? ''}
                onChange={(e) =>
                  patchRoad('set road border asset', { borderCustomAssetId: e.target.value || undefined }, true)
                }
                className="w-full px-2.5 py-1.5 rounded-xl bg-white dark:bg-[#171A23] text-xs font-semibold"
              >
                <option value="">Choose custom asset…</option>
                {store.customAssets.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name} ({a.category})
                  </option>
                ))}
              </select>
            )}
            <button
              type="button"
              onClick={() =>
                store.updateLevel(`rebuild road ${selectedRoad.name}`, (lvl) => ({
                  ...lvl,
                  terrain: applyRoadSplineToTerrain(
                    lvl.terrain ?? createInitialTerrain(),
                    selectedRoad,
                    true
                  ),
                }))
              }
              className="w-full py-1.5 rounded-xl bg-[#C2854E] text-white text-[11px] font-extrabold"
            >
              Rebuild Road &amp; Border
            </button>
          </div>
        )}
      </aside>
    );
  }

  // --- DOMAIN: FLORA & SCATTER ---
  if (domain === 'flora') {
    const floraBrushes: { id: TerrainBrush; label: string; spanClass: string }[] = [
      { id: 'scatterTree', label: 'Trees', spanClass: 'col-span-2' },
      { id: 'scatterRock', label: 'Rocks', spanClass: 'col-span-2' },
      { id: 'scatterFlower', label: 'Flowers', spanClass: 'col-span-2' },
      { id: 'scatterPlant', label: 'Plants', spanClass: 'col-span-3' },
      { id: 'scatterCustom', label: 'Custom GLB', spanClass: 'col-span-3' },
    ];
    const floraCfg = resolveFloraScatterSettings(terrain.floraScatterSettings);
    const patchFloraSettings = (
      updater: (cur: FloraScatterSettings) => FloraScatterSettings
    ) => {
      store.updateLevel(
        'update flora scatter settings',
        (lvl) => {
          const curTerrain = lvl.terrain ?? createInitialTerrain();
          const curResolved = resolveFloraScatterSettings(curTerrain.floraScatterSettings);
          return {
            ...lvl,
            terrain: {
              ...curTerrain,
              floraScatterSettings: updater(curResolved),
            },
          };
        },
        false
      );
    };
    const rockCfg = floraCfg.rocks;
    const savedFlowers = store.customAssets.filter(
      (a) => a.category === 'plant' && a.plantSubKind === 'flower'
    );
    const savedPlants = store.customAssets.filter(
      (a) => a.category === 'plant' && a.plantSubKind !== 'flower'
    );

    return (
      <aside
      onPointerDownCapture={(e) =>
        publishGuidanceFromControlEvent(e, controlHintBadge)
      }
      onFocusCapture={(e) =>
        publishGuidanceFromControlEvent(e, controlHintBadge)
      }
      className={asideScrollClass}>
        <div className="flex items-center gap-2">
          <Trees size={16} className="text-[#20B46A]" />
          <h2 className="text-sm font-extrabold">Flora &amp; Scatter</h2>
        </div>

        <div className="p-3 rounded-2xl bg-[#D1E2CE] dark:bg-[#0F1C14] border-2 border-[#365B43] space-y-2.5">
          <FieldLabel text="3D Scatter Brush" />
          <div className="grid grid-cols-6 gap-1.5">
            {floraBrushes.map((b) => (
              <button
                key={b.id}
                type="button"
                onClick={() => {
                  if (b.id === 'scatterCustom' && store.customAssets.length === 0) {
                    store.setShowingAssetVault(true);
                    return;
                  }
                  setTool('terrain');
                  setBrush(b.id);
                }}
                className={`${b.spanClass} py-2 px-1 rounded-xl text-xs font-extrabold border-2 whitespace-nowrap truncate ${
                  activeTool === 'terrain' && brush === b.id
                    ? 'bg-[#F3C454] border-[#2F503B] text-[#171C18]'
                    : 'bg-[#E6F0E4] dark:bg-[#1B2F23] border-[#365B43] text-slate-900 dark:text-[#EFE9DB] hover:border-[#F3C454]'
                }`}
              >
                {b.label}
              </button>
            ))}
          </div>

          {brush === 'scatterCustom' && store.customAssets.length > 0 && (
            <select
              value={activeScatterAssetId}
              onChange={(e) => setScatterAssetId(e.target.value)}
              className="w-full px-2.5 py-1.5 rounded-xl bg-[#E6F0E4] dark:bg-[#1B2F23] border-2 border-[#365B43] text-slate-900 dark:text-[#EFE9DB] text-xs font-bold focus:outline-none focus:border-[#F3C454]"
            >
              {store.customAssets.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name} ({a.category})
                </option>
              ))}
            </select>
          )}

          <label className="block space-y-0.5">
            <div className="flex justify-between text-[11px] font-semibold">
              <span>Scatter Radius</span>
              <span className="tabular-nums">{brushRadius.toFixed(0)}m</span>
            </div>
            <input
              type="range"
              min={2}
              max={24}
              step={0.5}
              value={brushRadius}
              onChange={(e) => setBrushRadius(Number(e.target.value))}
              className="w-full accent-[#2BB673]"
            />
          </label>
        </div>

        <div className="grid grid-cols-3 gap-1.5">
          <button
            type="button"
            onClick={() => store.openTreeMaker()}
            className="py-2 px-1 rounded-xl bg-[#20B46A]/15 hover:bg-[#20B46A]/25 text-[#20B46A] text-[11px] font-extrabold inline-flex items-center justify-center gap-1 whitespace-nowrap"
          >
            <Trees size={12} />
            <span>Trees</span>
          </button>
          <button
            type="button"
            onClick={() => store.openPlantMaker(undefined, 'flower')}
            className="py-2 px-1 rounded-xl bg-[#EC4899]/15 hover:bg-[#EC4899]/25 text-[#EC4899] text-[11px] font-extrabold inline-flex items-center justify-center gap-1 whitespace-nowrap"
          >
            <Flower2 size={12} />
            <span>Flowers</span>
          </button>
          <button
            type="button"
            onClick={() => store.openPlantMaker(undefined, 'plant')}
            className="py-2 px-1 rounded-xl bg-[#16A34A]/15 hover:bg-[#16A34A]/25 text-[#16A34A] text-[11px] font-extrabold inline-flex items-center justify-center gap-1 whitespace-nowrap"
          >
            <Sprout size={12} />
            <span>Plants</span>
          </button>
        </div>

        {/* ROCKS SUB-CONTROLS: 4 Interactive Tiers + Size Ranges + Color/Pattern/Shape */}
        {brush === 'scatterRock' && (
          <div className="p-3 rounded-2xl bg-[#D1E2CE] dark:bg-[#0F1C14] border-2 border-[#365B43] space-y-3">
            <div className="flex items-center justify-between gap-2">
              <FieldLabel text="Rock Tiers to Paint" />
              <span className="text-[10px] font-bold text-[#3C5C47] dark:text-[#9CB0A3]">
                Tick any mix
              </span>
            </div>

            <div className="space-y-1.5">
              {ROCK_CLASS_META.map((tier) => {
                const enabled = rockCfg.enabledTiers[tier.id];
                return (
                  <label
                    key={tier.id}
                    className={`flex items-start gap-2 p-2 rounded-xl border-2 cursor-pointer transition-colors ${
                      enabled
                        ? 'bg-[#E6F0E4] dark:bg-[#1B2F23] border-[#2BB673]'
                        : 'bg-[#E6F0E4]/50 dark:bg-[#1B2F23]/40 border-[#365B43]/60 opacity-70'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={enabled}
                      onChange={(e) =>
                        patchFloraSettings((cur) => ({
                          ...cur,
                          rocks: {
                            ...cur.rocks,
                            enabledTiers: {
                              ...cur.rocks.enabledTiers,
                              [tier.id]: e.target.checked,
                            },
                          },
                        }))
                      }
                      className="mt-0.5 w-3.5 h-3.5 accent-[#2BB673] shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-xs font-extrabold leading-tight">{tier.label}</span>
                        <span className="text-[10px] font-bold text-[#1D8A52] dark:text-[#6EE7B7] shrink-0">
                          {tier.interactionLabel}
                        </span>
                      </div>
                      <p className="text-[10px] text-[#3C5C47] dark:text-[#9CB0A3] leading-snug mt-0.5">
                        {tier.description}
                      </p>
                    </div>
                  </label>
                );
              })}
            </div>

            {/* Min / Max Size for Each Ticked Tier */}
            {ROCK_CLASS_META.some((t) => rockCfg.enabledTiers[t.id]) && (
              <div className="space-y-2 pt-2 border-t border-[#365B43]/60">
                <FieldLabel text="Size Range (Selected Tiers)" />
                {ROCK_CLASS_META.filter((t) => rockCfg.enabledTiers[t.id]).map((tier) => {
                  const range = rockCfg.tierScales[tier.id];
                  return (
                    <div
                      key={tier.id}
                      className="p-2 rounded-xl bg-[#E6F0E4] dark:bg-[#1B2F23] border border-[#365B43] space-y-1.5"
                    >
                      <div className="flex items-center justify-between text-[11px] font-bold">
                        <span>{tier.label}</span>
                        <span className="tabular-nums text-[#1D8A52] dark:text-[#F3C454]">
                          {range.minSize.toFixed(2)} – {range.maxSize.toFixed(2)}
                        </span>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <label className="block text-[10px] font-semibold text-[#3C5C47] dark:text-[#9CB0A3]">
                          <span>Min</span>
                          <input
                            type="range"
                            min={tier.sliderMin}
                            max={tier.sliderMax}
                            step={tier.sliderStep}
                            value={range.minSize}
                            onChange={(e) => {
                              const nextMin = Number(e.target.value);
                              patchFloraSettings((cur) => ({
                                ...cur,
                                rocks: {
                                  ...cur.rocks,
                                  tierScales: {
                                    ...cur.rocks.tierScales,
                                    [tier.id]: {
                                      minSize: nextMin,
                                      maxSize: Math.max(nextMin, cur.rocks.tierScales[tier.id].maxSize),
                                    },
                                  },
                                },
                              }));
                            }}
                            className="w-full accent-[#2BB673]"
                          />
                        </label>
                        <label className="block text-[10px] font-semibold text-[#3C5C47] dark:text-[#9CB0A3]">
                          <span>Max</span>
                          <input
                            type="range"
                            min={tier.sliderMin}
                            max={tier.sliderMax}
                            step={tier.sliderStep}
                            value={range.maxSize}
                            onChange={(e) => {
                              const nextMax = Number(e.target.value);
                              patchFloraSettings((cur) => ({
                                ...cur,
                                rocks: {
                                  ...cur.rocks,
                                  tierScales: {
                                    ...cur.rocks.tierScales,
                                    [tier.id]: {
                                      minSize: Math.min(cur.rocks.tierScales[tier.id].minSize, nextMax),
                                      maxSize: nextMax,
                                    },
                                  },
                                },
                              }));
                            }}
                            className="w-full accent-[#2BB673]"
                          />
                        </label>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Color, Pattern, Noise & Shape Controls */}
            <div className="space-y-2.5 pt-2 border-t border-[#365B43]/60">
              <FieldLabel text="Color, Pattern & Shape" />
              <div className="grid grid-cols-2 gap-1.5">
                {(
                  [
                    { id: 'single', label: 'Single Color' },
                    { id: 'gradient', label: '2-Color Gradient' },
                  ] as const
                ).map((mode) => (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() =>
                      patchFloraSettings((cur) => ({
                        ...cur,
                        rocks: { ...cur.rocks, colorMode: mode.id },
                      }))
                    }
                    className={`py-1.5 px-2 rounded-xl text-[11px] font-bold border whitespace-nowrap ${
                      rockCfg.colorMode === mode.id
                        ? 'bg-[#F3C454] border-[#2F503B] text-[#171C18]'
                        : 'bg-[#E6F0E4] dark:bg-[#1B2F23] border-[#365B43] text-slate-900 dark:text-[#EFE9DB]'
                    }`}
                  >
                    {mode.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2">
                <label className="flex-1 flex items-center justify-between gap-2 px-2 py-1.5 rounded-xl bg-[#E6F0E4] dark:bg-[#1B2F23] border border-[#365B43] text-[11px] font-bold">
                  <span>Color A</span>
                  <input
                    type="color"
                    value={rockCfg.primaryColor}
                    onChange={(e) =>
                      patchFloraSettings((cur) => ({
                        ...cur,
                        rocks: { ...cur.rocks, primaryColor: e.target.value },
                      }))
                    }
                    className="w-6 h-5 rounded border-0 bg-transparent cursor-pointer"
                  />
                </label>
                {rockCfg.colorMode === 'gradient' && (
                  <label className="flex-1 flex items-center justify-between gap-2 px-2 py-1.5 rounded-xl bg-[#E6F0E4] dark:bg-[#1B2F23] border border-[#365B43] text-[11px] font-bold">
                    <span>Color B</span>
                    <input
                      type="color"
                      value={rockCfg.secondaryColor}
                      onChange={(e) =>
                        patchFloraSettings((cur) => ({
                          ...cur,
                          rocks: { ...cur.rocks, secondaryColor: e.target.value },
                        }))
                      }
                      className="w-6 h-5 rounded border-0 bg-transparent cursor-pointer"
                    />
                  </label>
                )}
              </div>

              <label className="block space-y-0.5">
                <div className="flex justify-between text-[11px] font-semibold">
                  <span>Color Variation</span>
                  <span className="tabular-nums">{Math.round(rockCfg.colorVariation * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={rockCfg.colorVariation}
                  onChange={(e) =>
                    patchFloraSettings((cur) => ({
                      ...cur,
                      rocks: { ...cur.rocks, colorVariation: Number(e.target.value) },
                    }))
                  }
                  className="w-full accent-[#2BB673]"
                />
              </label>

              <div className="space-y-1">
                <span className="text-[11px] font-semibold">Rock Pattern</span>
                <select
                  value={rockCfg.pattern}
                  onChange={(e) =>
                    patchFloraSettings((cur) => ({
                      ...cur,
                      rocks: { ...cur.rocks, pattern: e.target.value as RockPatternKind },
                    }))
                  }
                  className="w-full px-2.5 py-1.5 rounded-xl bg-[#E6F0E4] dark:bg-[#1B2F23] border-2 border-[#365B43] text-slate-900 dark:text-[#EFE9DB] text-xs font-bold focus:outline-none focus:border-[#F3C454]"
                >
                  {ROCK_PATTERN_OPTIONS.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.label}
                    </option>
                  ))}
                </select>
              </div>

              <label className="block space-y-0.5">
                <div className="flex justify-between text-[11px] font-semibold">
                  <span>Pattern Noise</span>
                  <span className="tabular-nums">{Math.round(rockCfg.patternNoise * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={rockCfg.patternNoise}
                  onChange={(e) =>
                    patchFloraSettings((cur) => ({
                      ...cur,
                      rocks: { ...cur.rocks, patternNoise: Number(e.target.value) },
                    }))
                  }
                  className="w-full accent-[#2BB673]"
                />
              </label>

              <div className="space-y-1">
                <span className="text-[11px] font-semibold">Shape Style</span>
                <select
                  value={rockCfg.shape}
                  onChange={(e) =>
                    patchFloraSettings((cur) => ({
                      ...cur,
                      rocks: { ...cur.rocks, shape: e.target.value as RockShapeKind },
                    }))
                  }
                  className="w-full px-2.5 py-1.5 rounded-xl bg-[#E6F0E4] dark:bg-[#1B2F23] border-2 border-[#365B43] text-slate-900 dark:text-[#EFE9DB] text-xs font-bold focus:outline-none focus:border-[#F3C454]"
                >
                  {ROCK_SHAPE_OPTIONS.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.label}
                    </option>
                  ))}
                </select>
              </div>

              <label className="block space-y-0.5">
                <div className="flex justify-between text-[11px] font-semibold">
                  <span>Shape Irregularity</span>
                  <span className="tabular-nums">{Math.round(rockCfg.shapeVariation * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={rockCfg.shapeVariation}
                  onChange={(e) =>
                    patchFloraSettings((cur) => ({
                      ...cur,
                      rocks: { ...cur.rocks, shapeVariation: Number(e.target.value) },
                    }))
                  }
                  className="w-full accent-[#20B46A]"
                />
              </label>
            </div>
          </div>
        )}

        {/* FLOWERS SUB-CONTROLS: 4 Flower Dropdown Slots + Single / Group / All 4 Selection */}
        {brush === 'scatterFlower' && (() => {
          const enabledFlowers = floraCfg.flowerEnabledSlots ?? [true, true, true, true];
          const enabledCount = enabledFlowers.filter(Boolean).length;
          return (
            <div className="p-3 rounded-2xl bg-[#D1E2CE] dark:bg-[#0F1C14] border-2 border-[#365B43] space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <FieldLabel text="Flower Brush Slots" />
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      setTool('terrain');
                      setBrush('scatterFlower');
                      patchFloraSettings((cur) => ({
                        ...cur,
                        flowerPaintAll: true,
                        flowerEnabledSlots: [true, true, true, true],
                      }));
                    }}
                    className={`px-2 py-0.5 rounded-lg text-[10px] font-extrabold whitespace-nowrap border ${
                      enabledCount === 4
                        ? 'bg-[#EC4899] border-[#2F503B] text-white'
                        : 'bg-[#E6F0E4] dark:bg-[#1B2F23] border-[#365B43] text-[#3C5C47] dark:text-[#9CB0A3]'
                    }`}
                  >
                    All 4
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setTool('terrain');
                      setBrush('scatterFlower');
                      patchFloraSettings((cur) => {
                        const soloIdx = Math.max(0, Math.min(3, cur.activeFlowerSlot));
                        return {
                          ...cur,
                          flowerPaintAll: false,
                          flowerEnabledSlots: [
                            soloIdx === 0,
                            soloIdx === 1,
                            soloIdx === 2,
                            soloIdx === 3,
                          ],
                        };
                      });
                    }}
                    className={`px-2 py-0.5 rounded-lg text-[10px] font-extrabold whitespace-nowrap border ${
                      enabledCount === 1
                        ? 'bg-[#EC4899] border-[#2F503B] text-white'
                        : 'bg-[#E6F0E4] dark:bg-[#1B2F23] border-[#365B43] text-[#3C5C47] dark:text-[#9CB0A3]'
                    }`}
                  >
                    Single
                  </button>
                </div>
              </div>
              <p className="text-[10.5px] text-[#3C5C47] dark:text-[#9CB0A3] leading-snug">
                Tick one flower or any group below, then paint directly on the land map.
              </p>

              <div className="space-y-1.5">
                {floraCfg.flowerSlots.map((slotKey, idx) => {
                  const isChecked = enabledFlowers[idx];
                  return (
                    <div
                      key={idx}
                      className={`flex items-center gap-1.5 p-1.5 rounded-xl border transition-colors ${
                        isChecked
                          ? 'bg-[#EC4899]/10 border-[#EC4899]/60'
                          : 'bg-[#E6F0E4] dark:bg-[#1B2F23] border-[#365B43]/60 opacity-70'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={isChecked}
                        aria-label={`Include Flower ${idx + 1} in brush`}
                        onChange={(e) => {
                          const nextChecked = e.target.checked;
                          setTool('terrain');
                          setBrush('scatterFlower');
                          patchFloraSettings((cur) => {
                            const base = [...(cur.flowerEnabledSlots ?? [true, true, true, true])] as [
                              boolean,
                              boolean,
                              boolean,
                              boolean,
                            ];
                            base[idx] = nextChecked;
                            if (!base.some(Boolean)) {
                              base[idx] = true;
                            }
                            const firstOn = base.findIndex(Boolean);
                            return {
                              ...cur,
                              flowerEnabledSlots: base,
                              flowerPaintAll: base.every(Boolean),
                              activeFlowerSlot: nextChecked ? idx : firstOn >= 0 ? firstOn : 0,
                            };
                          });
                        }}
                        className="accent-[#EC4899] w-3.5 h-3.5 shrink-0 cursor-pointer"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          setTool('terrain');
                          setBrush('scatterFlower');
                          patchFloraSettings((cur) => ({
                            ...cur,
                            flowerPaintAll: false,
                            activeFlowerSlot: idx,
                            flowerEnabledSlots: [idx === 0, idx === 1, idx === 2, idx === 3],
                          }));
                        }}
                        title={`Paint only Flower ${idx + 1}`}
                        className={`w-5 h-5 rounded-md text-[10px] font-extrabold shrink-0 ${
                          isChecked
                            ? 'bg-[#EC4899] text-white'
                            : 'bg-[#D1E2CE] dark:bg-[#0F1C14] text-[#3C5C47] dark:text-[#9CB0A3]'
                        }`}
                      >
                        {idx + 1}
                      </button>
                      <select
                        value={slotKey}
                        onChange={(e) => {
                          const val = e.target.value;
                          setTool('terrain');
                          setBrush('scatterFlower');
                          patchFloraSettings((cur) => {
                            const nextSlots = [...cur.flowerSlots] as [string, string, string, string];
                            nextSlots[idx] = val;
                            return { ...cur, flowerSlots: nextSlots };
                          });
                        }}
                        className="flex-1 min-w-0 px-2 py-1 rounded-lg bg-[#E6F0E4] dark:bg-[#1B2F23] border border-[#365B43] text-slate-900 dark:text-[#EFE9DB] text-xs font-semibold truncate"
                      >
                        <optgroup label="Premade Flowers">
                          {FLOWER_STARTER_RECIPES.map((f) => (
                            <option key={`flower:${f.id}`} value={`flower:${f.id}`}>
                              {f.name}
                            </option>
                          ))}
                        </optgroup>
                        {savedFlowers.length > 0 && (
                          <optgroup label="Your Flower Maker Creations">
                            {savedFlowers.map((a) => (
                              <option key={`asset:${a.id}`} value={`asset:${a.id}`}>
                                {a.name}
                              </option>
                            ))}
                          </optgroup>
                        )}
                      </select>
                    </div>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => store.openPlantMaker(undefined, 'flower')}
                className="w-full py-2 px-3 rounded-xl bg-[#EC4899] hover:bg-[#DB2777] text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5"
              >
                <Flower2 size={13} />
                <span>Create Custom Flower</span>
              </button>
            </div>
          );
        })()}

        {/* PLANTS SUB-CONTROLS: 4 Plant Dropdown Slots + Single / Group / All 4 Selection */}
        {brush === 'scatterPlant' && (() => {
          const enabledPlants = floraCfg.plantEnabledSlots ?? [true, true, true, true];
          const enabledCount = enabledPlants.filter(Boolean).length;
          return (
            <div className="p-3 rounded-2xl bg-[#D1E2CE] dark:bg-[#0F1C14] border-2 border-[#365B43] space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <FieldLabel text="Plant Brush Slots" />
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      setTool('terrain');
                      setBrush('scatterPlant');
                      patchFloraSettings((cur) => ({
                        ...cur,
                        plantPaintAll: true,
                        plantEnabledSlots: [true, true, true, true],
                      }));
                    }}
                    className={`px-2 py-0.5 rounded-lg text-[10px] font-extrabold whitespace-nowrap border ${
                      enabledCount === 4
                        ? 'bg-[#2BB673] border-[#2F503B] text-[#0D1A12]'
                        : 'bg-[#E6F0E4] dark:bg-[#1B2F23] border-[#365B43] text-[#3C5C47] dark:text-[#9CB0A3]'
                    }`}
                  >
                    All 4
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setTool('terrain');
                      setBrush('scatterPlant');
                      patchFloraSettings((cur) => {
                        const soloIdx = Math.max(0, Math.min(3, cur.activePlantSlot));
                        return {
                          ...cur,
                          plantPaintAll: false,
                          plantEnabledSlots: [
                            soloIdx === 0,
                            soloIdx === 1,
                            soloIdx === 2,
                            soloIdx === 3,
                          ],
                        };
                      });
                    }}
                    className={`px-2 py-0.5 rounded-lg text-[10px] font-extrabold whitespace-nowrap border ${
                      enabledCount === 1
                        ? 'bg-[#2BB673] border-[#2F503B] text-[#0D1A12]'
                        : 'bg-[#E6F0E4] dark:bg-[#1B2F23] border-[#365B43] text-[#3C5C47] dark:text-[#9CB0A3]'
                    }`}
                  >
                    Single
                  </button>
                </div>
              </div>
              <p className="text-[10.5px] text-[#3C5C47] dark:text-[#9CB0A3] leading-snug">
                Tick one plant or any group below (or click a number to solo it), then paint on the land map.
              </p>

              <div className="space-y-1.5">
                {floraCfg.plantSlots.map((slotKey, idx) => {
                  const isChecked = enabledPlants[idx];
                  return (
                    <div
                      key={idx}
                      className={`flex items-center gap-1.5 p-1.5 rounded-xl border transition-colors ${
                        isChecked
                          ? 'bg-[#2BB673]/12 border-[#2BB673]/60'
                          : 'bg-[#E6F0E4] dark:bg-[#1B2F23] border-[#365B43]/60 opacity-70'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={isChecked}
                        aria-label={`Include Plant ${idx + 1} in brush`}
                        onChange={(e) => {
                          const nextChecked = e.target.checked;
                          setTool('terrain');
                          setBrush('scatterPlant');
                          patchFloraSettings((cur) => {
                            const base = [...(cur.plantEnabledSlots ?? [true, true, true, true])] as [
                              boolean,
                              boolean,
                              boolean,
                              boolean,
                            ];
                            base[idx] = nextChecked;
                            if (!base.some(Boolean)) {
                              base[idx] = true;
                            }
                            const firstOn = base.findIndex(Boolean);
                            return {
                              ...cur,
                              plantEnabledSlots: base,
                              plantPaintAll: base.every(Boolean),
                              activePlantSlot: nextChecked ? idx : firstOn >= 0 ? firstOn : 0,
                            };
                          });
                        }}
                        className="accent-[#16A34A] w-3.5 h-3.5 shrink-0 cursor-pointer"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          setTool('terrain');
                          setBrush('scatterPlant');
                          patchFloraSettings((cur) => ({
                            ...cur,
                            plantPaintAll: false,
                            activePlantSlot: idx,
                            plantEnabledSlots: [idx === 0, idx === 1, idx === 2, idx === 3],
                          }));
                        }}
                        title={`Paint only Plant ${idx + 1}`}
                        className={`w-5 h-5 rounded-md text-[10px] font-extrabold shrink-0 ${
                          isChecked
                            ? 'bg-[#2BB673] text-[#0D1A12]'
                            : 'bg-[#D1E2CE] dark:bg-[#0F1C14] text-[#3C5C47] dark:text-[#9CB0A3]'
                        }`}
                      >
                        {idx + 1}
                      </button>
                      <select
                        value={slotKey}
                        onChange={(e) => {
                          const val = e.target.value;
                          setTool('terrain');
                          setBrush('scatterPlant');
                          patchFloraSettings((cur) => {
                            const nextSlots = [...cur.plantSlots] as [string, string, string, string];
                            nextSlots[idx] = val;
                            return { ...cur, plantSlots: nextSlots };
                          });
                        }}
                        className="flex-1 min-w-0 px-2 py-1 rounded-lg bg-[#E6F0E4] dark:bg-[#1B2F23] border border-[#365B43] text-slate-900 dark:text-[#EFE9DB] text-xs font-semibold truncate"
                      >
                        <optgroup label="Premade Plants">
                          {PLANT_STARTER_PRESETS.map((p) => (
                            <option key={`plant:${p.id}`} value={`plant:${p.id}`}>
                              {p.name}
                            </option>
                          ))}
                        </optgroup>
                        <optgroup label="Oak-Style Bushes">
                          {BUSH_STARTER_RECIPES.map((b) => (
                            <option key={`bush:${b.id}`} value={`bush:${b.id}`}>
                              {b.name}
                            </option>
                          ))}
                        </optgroup>
                        {savedPlants.length > 0 && (
                          <optgroup label="Your Plant &amp; Bush Creations">
                            {savedPlants.map((a) => (
                              <option key={`asset:${a.id}`} value={`asset:${a.id}`}>
                                {a.name}
                              </option>
                            ))}
                          </optgroup>
                        )}
                      </select>
                    </div>
                  );
                })}
              </div>

              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => store.openPlantMaker(undefined, 'plant')}
                  className="py-2 px-2 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white text-[11px] font-extrabold inline-flex items-center justify-center gap-1"
                >
                  <Sprout size={13} />
                  <span>Create Plant</span>
                </button>
                <button
                  type="button"
                  onClick={() => store.openPlantMaker(undefined, 'bush')}
                  className="py-2 px-2 rounded-xl bg-[#20B46A] hover:bg-[#179456] text-white text-[11px] font-extrabold inline-flex items-center justify-center gap-1"
                >
                  <Trees size={13} />
                  <span>Create Bush</span>
                </button>
              </div>
            </div>
          );
        })()}

        {/* Persistent Default Spawn Tree Styles */}
        <div className="p-3 rounded-2xl bg-[#D1E2CE] dark:bg-[#0F1C14] border-2 border-[#365B43] space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <FieldLabel text="Default Spawn Trees" />
            <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#3C5C47] dark:text-[#CBE0D2] cursor-pointer select-none">
              <input
                type="checkbox"
                checked={defaultTreePrefs.autoApplyOnNewMaps}
                onChange={(e) => setAutoApplyDefaultTreeStyles(e.target.checked)}
                className="accent-[#2BB673]"
              />
              <span>Auto on new maps</span>
            </label>
          </div>
          <p className="text-[11px] text-[#3C5C47] dark:text-[#9CB0A3] leading-snug">
            Pick your default styles so newly spawned trees &amp; lands always use them.
          </p>

          {(
            [
              { slot: 'conifer', title: 'Conifers' },
              { slot: 'oak', title: 'Oaks' },
              { slot: 'birch', title: 'Birches' },
            ] as { slot: SpawnTreeCategory; title: string }[]
          ).map(({ slot, title }) => {
            const savedEntry = defaultTreePrefs.species[slot];
            const catalog = getTreeStyleChoiceCatalog(slot, store.customAssets);
            const stylizedItems = catalog.filter((c) => c.group === 'stylized');
            const ezItems = catalog.filter((c) => c.group === 'ezTree');
            const assetItems = catalog.filter((c) => c.group === 'customAsset');
            const currentSelectValue = savedEntry
              ? savedEntry.presetId && catalog.some((c) => c.id === savedEntry.presetId)
                ? savedEntry.presetId
                : '__custom__'
              : '';

            return (
              <div key={slot} className="space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-900 dark:text-[#EFE9DB]">
                    {title}
                  </span>
                  <button
                    type="button"
                    onClick={() => store.openTreeMaker(undefined, slot)}
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-[#1D8A52] dark:text-[#F3C454] hover:underline"
                    title={`Customize ${title} in Tree Maker`}
                  >
                    <Pencil size={10} />
                    <span>Edit in Studio</span>
                  </button>
                </div>
                <select
                  value={currentSelectValue}
                  onChange={(e) => {
                    const val = e.target.value;
                    if (!val) {
                      clearDefaultTreeStyle(slot);
                      return;
                    }
                    if (val === '__custom__') return;
                    const picked = catalog.find((c) => c.id === val);
                    if (!picked) return;
                    saveDefaultTreeStyle(slot, picked.buildConfig(), picked.label, picked.id);
                    store.applyDefaultTreeStylesToLevels('current');
                  }}
                  className="w-full px-2.5 py-1.5 rounded-xl bg-[#E6F0E4] dark:bg-[#1B2F23] border-2 border-[#365B43] text-slate-900 dark:text-[#EFE9DB] text-xs font-semibold focus:outline-none focus:border-[#F3C454]"
                >
                  <option value="">Built-in Default</option>
                  {savedEntry && currentSelectValue === '__custom__' && (
                    <option value="__custom__">Custom · {savedEntry.label}</option>
                  )}
                  {stylizedItems.length > 0 && (
                    <optgroup label="Stylized Canopy Styles">
                      {stylizedItems.map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.label}
                        </option>
                      ))}
                    </optgroup>
                  )}
                  {ezItems.length > 0 && (
                    <optgroup label="EZ-Tree Branching Styles">
                      {ezItems.map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.label}
                        </option>
                      ))}
                    </optgroup>
                  )}
                  {assetItems.length > 0 && (
                    <optgroup label="Your Saved Tree Assets">
                      {assetItems.map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.label}
                        </option>
                      ))}
                    </optgroup>
                  )}
                </select>
              </div>
            );
          })}

          {Object.keys(defaultTreePrefs.species).length > 0 && (
            <div className="grid grid-cols-2 gap-1.5 pt-1">
              <button
                type="button"
                onClick={() => {
                  store.applyDefaultTreeStylesToLevels('current');
                  setAppliedTreeDefaultsNote('current');
                  window.setTimeout(() => setAppliedTreeDefaultsNote(null), 2000);
                }}
                className="py-1.5 px-2 rounded-xl bg-[#E6F0E4] dark:bg-[#1B2F23] hover:border-[#F3C454] border-2 border-[#365B43] text-slate-900 dark:text-[#EFE9DB] text-[11px] font-bold transition-colors"
              >
                {appliedTreeDefaultsNote === 'current' ? 'Applied Here' : 'Apply to Land'}
              </button>
              <button
                type="button"
                onClick={() => {
                  store.applyDefaultTreeStylesToLevels('all');
                  setAppliedTreeDefaultsNote('all');
                  window.setTimeout(() => setAppliedTreeDefaultsNote(null), 2000);
                }}
                className="py-1.5 px-2 rounded-xl bg-[#2BB673] hover:bg-[#32C880] border-2 border-[#2F503B] text-[#0D1A12] text-[11px] font-extrabold transition-colors"
              >
                {appliedTreeDefaultsNote === 'all' ? 'Applied to All' : 'Apply to All Lands'}
              </button>
            </div>
          )}
        </div>
      </aside>
    );
  }

  // --- DOMAIN: SELECT / ENTITY OR BUILDINGS ---
  const isHeroSelected = store.selectedEntityID === HERO_START_ENTITY_ID;
  const heroCustomAsset = currentProject.heroCustomAssetId
    ? store.customAssets.find((a) => a.id === currentProject.heroCustomAssetId) ?? null
    : null;
  const heroBp =
    store.playFromPoint ??
    currentLevel.startPoint ??
    (envType === 'sideScroller' ? { x: 0.1, y: 0.5 } : { x: 0.14, y: 0.8 });
  const [heroWorldX, heroWorldZ] = levelBoardToWorld(currentLevel, heroBp);
  const heroRotationDeg =
    currentLevel.startRotation ?? (envType === 'sideScroller' ? 90 : 135);

  const showBuildingPlacementInspector =
    !isHeroSelected &&
    !currentEntity &&
    store.worldViewMode === '3d' &&
    (domain === 'buildings' || (activeTool === 'add' && addPaletteMode === 'blocks'));

  return (
    <aside
      onPointerDownCapture={(e) =>
        publishGuidanceFromControlEvent(e, controlHintBadge)
      }
      onFocusCapture={(e) =>
        publishGuidanceFromControlEvent(e, controlHintBadge)
      }
      className={asideScrollClass}>
      {isHeroSelected ? (
        <>
          <div className="flex items-center gap-3">
            <AssetThumbnail
              customAsset={heroCustomAsset}
              hero={{
                body: currentProject.heroBody,
                colors: currentProject.heroColors,
              }}
              size={46}
              rounded="rounded-xl"
              alt={currentProject.heroName}
            />
            <div className="min-w-0 flex-1">
              <input
                type="text"
                value={currentProject.heroName}
                onChange={(e) =>
                  store.updateProject('rename hero', (p) => ({ ...p, heroName: e.target.value }), false)
                }
                className="w-full text-sm font-extrabold bg-transparent focus:outline-none border-b border-transparent focus:border-[#F3C454]"
              />
              <div className="text-[11px] text-[#1D8A52] dark:text-[#F3C454] font-bold truncate">
                Playable Hero · World Start
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                const wy = sampleTerrainHeight(terrain, heroWorldX, heroWorldZ);
                store.focusCameraOnWorldPoint({
                  id: HERO_START_ENTITY_ID,
                  x: heroWorldX,
                  y: wy + 1.1,
                  z: heroWorldZ,
                  distance: 10,
                });
              }}
              title="Focus camera on Hero"
              className="p-2 rounded-xl bg-[#E6F0E4] dark:bg-[#1B2F23] border border-[#365B43] hover:border-[#F3C454] text-[#1D8A52] dark:text-[#F3C454] shrink-0"
            >
              <Crosshair size={14} />
            </button>
          </div>

          <button
            type="button"
            onClick={() => onStartPlaceHero?.()}
            className={`w-full py-2.5 px-3 rounded-xl text-xs font-extrabold border-2 border-[#2F503B] inline-flex items-center justify-center gap-1.5 shadow-xs transition-colors ${
              isPlacingHero
                ? 'bg-[#2BB673] text-[#0D1A12]'
                : 'bg-[#F3C454] hover:bg-[#F7D174] text-[#171C18]'
            }`}
          >
            <MapPin size={13} />
            <span>{isPlacingHero ? 'Click Anywhere on Map to Place…' : 'Place Hero on Map'}</span>
          </button>

          <p className="text-[11px] text-[#3C5C47] dark:text-[#9CB0A3] leading-relaxed">
            Drag your Hero directly in the 3D viewport (Move tool) or click <strong className="text-slate-900 dark:text-[#EFE9DB]">Place Hero on Map</strong> to drop them anywhere on the terrain.
          </p>

          <div className="space-y-3 pt-2 border-t border-[#365B43]/60">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs font-semibold">
                <span>Facing / Turn</span>
                <div className="flex items-center gap-1">
                  {[-90, -45, 45, 90].map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() =>
                        store.rotateHeroStart((Math.round((heroRotationDeg + d) / 45) * 45 + 360) % 360, true)
                      }
                      className="px-1.5 py-0.5 rounded bg-[#E6F0E4] dark:bg-[#1B2F23] border border-[#365B43] hover:border-[#F3C454] text-[10px] font-bold"
                    >
                      {d > 0 ? `+${d}°` : `${d}°`}
                    </button>
                  ))}
                  <span className="tabular-nums text-[#3C5C47] dark:text-[#9CB0A3] ml-1">
                    {Math.round(heroRotationDeg)}°
                  </span>
                </div>
              </div>
              <input
                type="range"
                min={0}
                max={360}
                value={((heroRotationDeg % 360) + 360) % 360}
                onChange={(e) => store.rotateHeroStart(Number(e.target.value), false)}
                className="w-full accent-[#F3C454]"
              />
            </div>

            <div className="p-2.5 rounded-xl bg-[#D1E2CE] dark:bg-[#0F1C14] border-2 border-[#365B43] flex items-center justify-between text-[11px] font-semibold">
              <span className="text-[#3C5C47] dark:text-[#9CB0A3]">Position</span>
              <span className="tabular-nums">
                X {heroWorldX.toFixed(1)}m · Z {heroWorldZ.toFixed(1)}m
              </span>
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => store.moveEntity(HERO_START_ENTITY_ID, { x: 0.5, y: 0.5 }, true)}
                className="py-2 rounded-xl bg-[#E6F0E4] dark:bg-[#1B2F23] border-2 border-[#365B43] hover:border-[#F3C454] text-[11px] font-bold"
              >
                Center on Land
              </button>
              <button
                type="button"
                onClick={() => {
                  store.setSelectedEntityID(null);
                  store.setSelectedSection('cast');
                  store.setSelectedTab('cast');
                }}
                className="py-2 rounded-xl bg-[#F3C454] hover:bg-[#F7D174] border-2 border-[#2F503B] text-[#171C18] text-[11px] font-extrabold inline-flex items-center justify-center gap-1"
              >
                <User size={12} />
                <span>Edit in Cast</span>
              </button>
            </div>

            <label className="flex items-center justify-between gap-2 pt-1 text-xs font-semibold cursor-pointer">
              <span>Hero spawns in this land</span>
              <input
                type="checkbox"
                checked={currentLevel.hasStart}
                onChange={(e) =>
                  store.updateLevel('toggle hero spawn', (lvl) => ({
                    ...lvl,
                    hasStart: e.target.checked,
                  }))
                }
                className="w-4 h-4 accent-[#2BB673]"
              />
            </label>
          </div>
        </>
      ) : currentEntity ? (() => {
        const isChar = isCharacterEntityKind(currentEntity.kind);
        const isBuilding = isBuildingEntity(currentEntity, selectedEntityCustom ?? undefined);
        const dialogueLines: string[] = currentEntity.dialogue.trim()
          ? currentEntity.dialogue.split(/\r?\n/)
          : currentEntity.conversation?.length
          ? currentEntity.conversation.map((c) => c.words).filter(Boolean)
          : [];
        const commitDialogueLines = (nextLines: string[], label: string) => {
          store.updateEntity(currentEntity.id, label, (ent) => ({
            ...ent,
            dialogue: nextLines.join('\n'),
          }));
        };
        const activeRole: 'buddy' | 'enemy' | 'neutralSpeaker' | 'neutralSilent' =
          currentEntity.kind === 'baddie'
            ? 'enemy'
            : currentEntity.isBuddy
            ? 'buddy'
            : currentEntity.dialogue.trim()
            ? 'neutralSpeaker'
            : 'neutralSilent';
        const applyCharacterRole = (
          role: 'buddy' | 'enemy' | 'neutralSpeaker' | 'neutralSilent'
        ) => {
          store.updateEntity(currentEntity.id, `set role to ${role}`, (ent) => {
            if (role === 'enemy') {
              return {
                ...ent,
                kind: 'baddie',
                isBuddy: false,
                critterAttitude: undefined,
                brain: ent.brain || 'Patrol',
                health: Math.max(1, ent.health || 3),
                speed: Math.max(1, ent.speed || 3),
              };
            }
            if (role === 'buddy') {
              return {
                ...ent,
                kind: 'npc',
                isBuddy: true,
                isBoss: false,
                critterAttitude: 'none',
                dialogue:
                  ent.dialogue || "Count me in! Let's stick together on this trail.",
              };
            }
            if (role === 'neutralSpeaker') {
              return {
                ...ent,
                kind: 'npc',
                isBuddy: false,
                isBoss: false,
                dialogue: ent.dialogue || 'Hello, traveler! Enjoy exploring the land.',
              };
            }
            return {
              ...ent,
              kind: 'npc',
              isBuddy: false,
              isBoss: false,
              dialogue: '',
            };
          });
        };

        return (
        <>
          <div className="flex items-center gap-3">
            {isChar ? (
              <div className="w-[46px] h-[46px] rounded-xl bg-[#E6F0E4] dark:bg-[#1B2F23] border-2 border-[#365B43] flex items-center justify-center shrink-0">
                <CharacterShapeIcon
                  seedId={getEntityMarkerKey(currentEntity)}
                  orderedIds={orderedCharacterIds}
                  size={34}
                />
              </div>
            ) : isBuilding ? (
              <div className="w-[46px] h-[46px] rounded-xl bg-[#E6F0E4] dark:bg-[#1B2F23] border-2 border-[#365B43] flex items-center justify-center shrink-0">
                <BuildingHouseIcon size={34} />
              </div>
            ) : currentEntity.kind !== 'fxEmitter' &&
              currentEntity.kind !== 'light' &&
              !currentEntity.canopyTree ? (
              <div className="w-[46px] h-[46px] rounded-xl bg-[#E6F0E4] dark:bg-[#1B2F23] border-2 border-[#365B43] flex items-center justify-center shrink-0">
                <PropChairIcon size={34} />
              </div>
            ) : (
              <AssetThumbnail
                entity={currentEntity}
                customAsset={selectedEntityCustom}
                size={46}
                rounded="rounded-xl"
              />
            )}
            <div className="min-w-0 flex-1">
              <input
                type="text"
                value={currentEntity.name}
                onChange={(e) =>
                  store.updateEntity(currentEntity.id, 'rename', (ent) => ({
                    ...ent,
                    name: e.target.value,
                  }))
                }
                className="w-full text-sm font-extrabold bg-transparent focus:outline-none border-b border-transparent focus:border-[#F3C454]"
              />
              <div className="text-[11px] text-[#3C5C47] dark:text-[#9CB0A3] truncate">
                {EntityKindMeta[currentEntity.kind].title}
                {selectedEntityCustom ? ` · ${selectedEntityCustom.name}` : ''}
              </div>
            </div>
            <button
              type="button"
              onClick={() => focusEntityCamera(currentEntity)}
              title="Magnify map onto selected item"
              className="p-2 rounded-xl bg-[#E6F0E4] dark:bg-[#1B2F23] border border-[#365B43] hover:border-[#F3C454] text-[#1D8A52] dark:text-[#F3C454] shrink-0"
            >
              <Crosshair size={14} />
            </button>
          </div>

          {/* Primary Attribute Modifier Trigger */}
          <button
            type="button"
            onClick={() =>
              store.setAttributeModifierTarget({
                kind: 'entity',
                entityId: currentEntity.id,
              })
            }
            className="w-full py-2.5 px-3 rounded-xl bg-[#F3C454] hover:bg-[#F7D174] border-2 border-[#2F503B] text-[#171C18] text-xs font-extrabold inline-flex items-center justify-center gap-1.5 shadow-xs"
          >
            <SlidersHorizontal size={13} />
            <span>Edit Attributes, Role &amp; Dialogue</span>
          </button>

          {/* Character Dialogue List OR Prop/Building Spatial Sliders */}
          {isChar ? (
            <div className="p-2.5 rounded-xl bg-[#D1E2CE] dark:bg-[#0F1C14] space-y-2 border-2 border-[#365B43]">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#3C5C47] dark:text-[#9CB0A3]">
                  Dialogue Lines
                </span>
                <span className="text-[10px] font-semibold text-[#3C5C47] dark:text-[#9CB0A3] tabular-nums">
                  {dialogueLines.length} {dialogueLines.length === 1 ? 'line' : 'lines'}
                </span>
              </div>

              {dialogueLines.length === 0 ? (
                <div className="px-2.5 py-2 rounded-lg bg-[#E6F0E4] dark:bg-[#1B2F23] border border-[#365B43] text-[11px] text-[#3C5C47] dark:text-[#9CB0A3]">
                  No dialogue lines yet. Add a line below for this character to say.
                </div>
              ) : (
                <div className="space-y-1.5 max-h-40 overflow-y-auto maker-scroll pr-0.5">
                  {dialogueLines.map((line, idx) => (
                    <div key={idx} className="flex items-center gap-1.5">
                      <span className="text-[10px] font-bold text-[#3C5C47] dark:text-[#9CB0A3] w-4 text-right tabular-nums shrink-0">
                        {idx + 1}.
                      </span>
                      <input
                        type="text"
                        value={line}
                        onChange={(e) => {
                          const next = [...dialogueLines];
                          next[idx] = e.target.value;
                          store.updateEntity(
                            currentEntity.id,
                            'edit dialogue line',
                            (ent) => ({ ...ent, dialogue: next.join('\n') }),
                            false
                          );
                        }}
                        placeholder="Say something…"
                        className="flex-1 min-w-0 px-2 py-1 rounded-lg bg-[#E6F0E4] dark:bg-[#1B2F23] border border-[#365B43] text-slate-900 dark:text-[#EFE9DB] text-[11px] font-medium focus:outline-none focus:border-[#F3C454]"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const next = dialogueLines.filter((_, i) => i !== idx);
                          commitDialogueLines(next, 'remove dialogue line');
                        }}
                        title="Remove dialogue line"
                        className="p-1 rounded-lg text-[#3C5C47] dark:text-[#9CB0A3] hover:text-[#F2545B] hover:bg-[#F2545B]/10 shrink-0"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <div className="flex items-center gap-1.5 pt-1">
                <input
                  type="text"
                  value={newDialogueLine}
                  onChange={(e) => setNewDialogueLine(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      const trimmed = newDialogueLine.trim();
                      if (!trimmed) return;
                      commitDialogueLines([...dialogueLines, trimmed], 'add dialogue line');
                      setNewDialogueLine('');
                    }
                  }}
                  placeholder="Add dialogue line…"
                  className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg bg-[#E6F0E4] dark:bg-[#1B2F23] border border-[#365B43] text-slate-900 dark:text-[#EFE9DB] text-[11px] font-medium focus:outline-none focus:border-[#F3C454]"
                />
                <button
                  type="button"
                  onClick={() => {
                    const trimmed = newDialogueLine.trim();
                    if (!trimmed) return;
                    commitDialogueLines([...dialogueLines, trimmed], 'add dialogue line');
                    setNewDialogueLine('');
                  }}
                  className="px-2.5 py-1.5 rounded-lg bg-[#F3C454] hover:bg-[#F7D174] border border-[#2F503B] text-[#171C18] text-[11px] font-extrabold inline-flex items-center gap-1 shrink-0"
                >
                  <Plus size={12} />
                  <span>Add</span>
                </button>
              </div>
            </div>
          ) : (
            /* Spatial Turn / Elevation / Scale (kept for props & buildings) */
            <div className="space-y-3 pt-2 border-t border-[#365B43]/60">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span>Turn</span>
                  <div className="flex items-center gap-1">
                    {[-90, -45, 45, 90].map((d) => (
                      <button
                        key={d}
                        type="button"
                        onClick={() => {
                          const nextRot = (Math.round((currentEntity.rotation + d) / 45) * 45 + 360) % 360;
                          store.updateEntity(currentEntity.id, `rotate ${d}°`, (ent) => ({
                            ...ent,
                            rotation: nextRot,
                          }));
                          if (keepToolAdjustments && (currentEntity.buildingBlock || currentEntity.kind === 'door')) {
                            setActiveBlockAdjustments((prev) => ({ ...prev, rotation: nextRot }));
                          }
                        }}
                        className="px-1.5 py-0.5 rounded bg-[#E6F0E4] dark:bg-[#1B2F23] border border-[#365B43] hover:border-[#F3C454] text-[10px] font-bold"
                      >
                        {d > 0 ? `+${d}°` : `${d}°`}
                      </button>
                    ))}
                    <span className="tabular-nums text-[#3C5C47] dark:text-[#9CB0A3] ml-1">
                      {Math.round(currentEntity.rotation)}°
                    </span>
                  </div>
                </div>
                <input
                  type="range"
                  min={0}
                  max={360}
                  value={currentEntity.rotation}
                  onChange={(e) => {
                    const nextRot = Number(e.target.value);
                    store.updateEntity(currentEntity.id, 'rotate', (ent) => ({ ...ent, rotation: nextRot }), false);
                    if (keepToolAdjustments && (currentEntity.buildingBlock || currentEntity.kind === 'door')) {
                      setActiveBlockAdjustments((prev) => ({ ...prev, rotation: nextRot }));
                    }
                  }}
                  className="w-full accent-[#F3C454]"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span>Elevation (Stack Y)</span>
                  <span className="tabular-nums text-[#3C5C47] dark:text-[#9CB0A3]">
                    {(currentEntity.elevationY ?? 0).toFixed(2)}m
                  </span>
                </div>
                <div className="grid grid-cols-5 gap-1">
                  {[
                    { label: '-2m', delta: -2 },
                    { label: '-0.5m', delta: -0.5 },
                    { label: '0m', delta: null },
                    { label: '+0.5m', delta: 0.5 },
                    { label: '+2m', delta: 2 },
                  ].map((btn) => (
                    <button
                      key={btn.label}
                      type="button"
                      onClick={() =>
                        store.updateEntity(currentEntity.id, 'change elevation', (ent) => ({
                          ...ent,
                          elevationY:
                            btn.delta === null
                              ? 0
                              : Number(Math.max(-4, (ent.elevationY ?? 0) + btn.delta).toFixed(2)),
                        }))
                      }
                      className="py-1 rounded-lg bg-[#E6F0E4] dark:bg-[#1B2F23] border border-[#365B43] hover:border-[#F3C454] text-[10px] font-bold"
                    >
                      {btn.label}
                    </button>
                  ))}
                </div>
                <input
                  type="range"
                  min={-2}
                  max={8}
                  step={0.05}
                  value={currentEntity.elevationY ?? 0}
                  onChange={(e) =>
                    store.updateEntity(
                      currentEntity.id,
                      'fine elevation',
                      (ent) => ({ ...ent, elevationY: Number(e.target.value) }),
                      false
                    )
                  }
                  className="w-full accent-[#F3C454]"
                />
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-xs font-semibold">
                  <span>Size</span>
                  <span className="tabular-nums text-[#3C5C47] dark:text-[#9CB0A3]">{currentEntity.scale.toFixed(1)}×</span>
                </div>
                <input
                  type="range"
                  min={0.5}
                  max={2.4}
                  step={0.1}
                  value={currentEntity.scale}
                  onChange={(e) => {
                    const nextScale = Number(e.target.value);
                    store.updateEntity(currentEntity.id, 'resize', (ent) => ({ ...ent, scale: nextScale }), false);
                    if (keepToolAdjustments && (currentEntity.buildingBlock || currentEntity.kind === 'door')) {
                      setActiveBlockAdjustments((prev) => ({ ...prev, scale: nextScale }));
                    }
                  }}
                  className="w-full accent-[#2BB673]"
                />
              </div>
            </div>
          )}

          {/* Building Block Inspector */}
          {currentEntity.buildingBlock && (() => {
            const bb = currentEntity.buildingBlock!;
            const [baseW, baseH, baseD] = getBuildingShapeBaseSize(bb.shape);
            const curW = Number((baseW * (bb.scaleX ?? 1)).toFixed(2));
            const curH = Number((baseH * (bb.scaleY ?? 1)).toFixed(2));
            const curD = Number((baseD * (bb.scaleZ ?? 1)).toFixed(2));
            const patchBb = (label: string, patch: Partial<typeof bb>, recordUndo = true) => {
              store.updateEntity(
                currentEntity.id,
                label,
                (ent) => ({
                  ...ent,
                  buildingBlock: { ...(ent.buildingBlock ?? bb), ...patch },
                }),
                recordUndo
              );
              if (keepToolAdjustments) {
                if (patch.shape) setActiveBuildShape(patch.shape);
                if (patch.material) setActiveBuildMaterial(patch.material);
                setActiveBlockAdjustments((prev) => ({
                  ...prev,
                  ...(patch.scaleX !== undefined ? { scaleX: patch.scaleX } : {}),
                  ...(patch.scaleY !== undefined ? { scaleY: patch.scaleY } : {}),
                  ...(patch.scaleZ !== undefined ? { scaleZ: patch.scaleZ } : {}),
                  ...(patch.edgeWear !== undefined ? { edgeWear: patch.edgeWear } : {}),
                  ...(patch.archStyle !== undefined ? { archStyle: patch.archStyle } : {}),
                  ...(patch.windowStyle !== undefined ? { windowStyle: patch.windowStyle } : {}),
                  ...(patch.roofStyle !== undefined ? { roofStyle: patch.roofStyle } : {}),
                  ...(patch.roofMedievalTruss !== undefined ? { roofMedievalTruss: patch.roofMedievalTruss } : {}),
                  ...(patch.beamOrientation !== undefined ? { beamOrientation: patch.beamOrientation } : {}),
                  ...(patch.fenceStyle !== undefined ? { fenceStyle: patch.fenceStyle } : {}),
                }));
              }
            };
            const isWallLike =
              bb.shape === 'wallCube' || bb.shape === 'wallCubeHalf' || bb.shape === 'halfWall';
            return (
              <div className="p-2.5 rounded-xl bg-[#D1E2CE] dark:bg-[#0F1C14] border-2 border-[#365B43] space-y-2.5">
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#3C5C47] dark:text-[#9CB0A3]">
                    Building Block
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        if (!keepToolAdjustments) toggleKeepToolAdjustments();
                        captureEntityIntoActiveTool(currentEntity);
                      }}
                      className="px-2 py-0.5 rounded-md text-[10px] font-extrabold bg-[#F3C454]/20 border border-[#F3C454]/60 text-[#8A5B00] dark:text-[#F3C454]"
                    >
                      Use on Tool
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleKeepToolAdjustments()}
                      className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold border ${
                        keepToolAdjustments
                          ? 'bg-[#F3C454] border-[#2F503B] text-[#171C18]'
                          : 'bg-[#E6F0E4] dark:bg-[#1B2F23] border-[#365B43] text-[#3C5C47] dark:text-[#9CB0A3]'
                      }`}
                    >
                      Keep: {keepToolAdjustments ? 'ON' : 'OFF'}
                    </button>
                  </div>
                </div>

                <select
                  value={bb.shape}
                  onChange={(e) => {
                    const nextShape = e.target.value as BuildingShapeId;
                    patchBb('change block shape', { shape: nextShape });
                  }}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-[#E6F0E4] dark:bg-[#1B2F23] border-2 border-[#365B43] text-slate-900 dark:text-[#EFE9DB] text-xs font-semibold"
                >
                  {BUILDING_SHAPES.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.label} — {s.blurb}
                    </option>
                  ))}
                </select>

                <div className="p-2 rounded-lg bg-[#E6F0E4] dark:bg-[#1B2F23] border border-[#365B43] space-y-1.5">
                  <div className="flex items-center justify-between text-[10px] font-bold">
                    <span>Dimensions</span>
                    <span className="tabular-nums text-[#8A5B00] dark:text-[#F3C454]">
                      {curW.toFixed(2)}×{curH.toFixed(2)}×{curD.toFixed(2)}m
                    </span>
                  </div>
                  {[
                    { label: 'Width (X)', val: curW, base: baseW, key: 'scaleX' },
                    { label: 'Height (Y)', val: curH, base: baseH, key: 'scaleY' },
                    { label: 'Length (Z)', val: curD, base: baseD, key: 'scaleZ' },
                  ].map((d) => (
                    <input
                      key={d.key}
                      type="range"
                      min={0.2}
                      max={6.0}
                      step={0.05}
                      value={d.val}
                      title={d.label}
                      onChange={(e) =>
                        patchBb(`resize ${d.label}`, { [d.key]: Number((Number(e.target.value) / d.base).toFixed(3)) }, false)
                      }
                      className="w-full accent-[#F3C454]"
                    />
                  ))}
                </div>

                <div className="grid grid-cols-3 gap-1">
                  {BUILDING_MATERIALS.map((mat) => (
                    <button
                      key={mat.id}
                      type="button"
                      onClick={() => patchBb('change block material', { material: mat.id })}
                      className={`flex items-center gap-1 px-1.5 py-1 rounded-lg text-[10px] font-bold border ${
                        bb.material === mat.id
                          ? 'border-[#2F503B] bg-[#F3C454] text-[#171C18]'
                          : 'border-[#365B43] bg-[#E6F0E4] dark:bg-[#1B2F23] text-slate-900 dark:text-[#EFE9DB]'
                      }`}
                    >
                      <span
                        className="w-2.5 h-2.5 rounded-sm border border-black/25 shrink-0"
                        style={{ backgroundColor: mat.swatch }}
                      />
                      <span className="truncate">{mat.label.split(' ')[0]}</span>
                    </button>
                  ))}
                </div>

                {(isWallLike || bb.material === 'sandstone') && (
                  <label className="block space-y-1">
                    <div className="flex justify-between text-[10px] font-bold">
                      <span>Bevel &amp; Edge Erosion</span>
                      <span className="tabular-nums">
                        {Math.round((bb.edgeWear ?? 0) * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.01}
                      value={bb.edgeWear ?? (bb.material === 'sandstone' ? 0.35 : 0)}
                      onChange={(e) => patchBb('edge wear', { edgeWear: Number(e.target.value) }, false)}
                      className="w-full accent-[#F3C454]"
                    />
                  </label>
                )}

                {bb.shape === 'archway' && (
                  <div className="grid grid-cols-2 gap-1">
                    {(['arched', 'rectangular'] as const).map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => patchBb('archway style', { archStyle: st })}
                        className={`py-1 rounded-lg text-[10px] font-bold capitalize border ${
                          (bb.archStyle ?? 'arched') === st
                            ? 'bg-[#F3C454] border-[#2F503B] text-[#171C18]'
                            : 'bg-[#E6F0E4] dark:bg-[#1B2F23] border-[#365B43] text-slate-900 dark:text-[#EFE9DB]'
                        }`}
                      >
                        {st}
                      </button>
                    ))}
                  </div>
                )}

                {bb.shape === 'windowWall' && (
                  <div className="grid grid-cols-2 gap-1">
                    {(['open', 'barred', 'shuttered', 'paned'] as const).map((wId) => (
                      <button
                        key={wId}
                        type="button"
                        onClick={() => patchBb('window style', { windowStyle: wId })}
                        className={`py-1 rounded-lg text-[10px] font-bold capitalize border ${
                          (bb.windowStyle ?? 'barred') === wId
                            ? 'bg-[#F3C454] border-[#2F503B] text-[#171C18]'
                            : 'bg-[#E6F0E4] dark:bg-[#1B2F23] border-[#365B43] text-slate-900 dark:text-[#EFE9DB]'
                        }`}
                      >
                        {wId}
                      </button>
                    ))}
                  </div>
                )}

                {(bb.shape === 'roofAFrame' || bb.shape === 'roofSlope') && (
                  <div className="space-y-1.5">
                    <div className="grid grid-cols-2 gap-1">
                      {(
                        [
                          { id: 'thatched', label: 'Thatched' },
                          { id: 'tiled', label: 'Tiled' },
                          { id: 'shingled', label: 'Shingled' },
                          { id: 'woodSlats', label: 'Wood Slats' },
                        ] as { id: RoofStyleId; label: string }[]
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() =>
                            patchBb('roof style', {
                              roofStyle: opt.id,
                              material: roofStyleToMaterial(opt.id),
                            })
                          }
                          className={`py-1 rounded-lg text-[10px] font-bold border ${
                            (bb.roofStyle ?? inferRoofStyleFromMaterial(bb.material)) === opt.id
                              ? 'bg-[#F3C454] border-[#2F503B] text-[#171C18]'
                              : 'bg-[#E6F0E4] dark:bg-[#1B2F23] border-[#365B43] text-slate-900 dark:text-[#EFE9DB]'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                    <label className="flex items-center justify-between text-[11px] font-semibold cursor-pointer">
                      <span>Medieval Timber Truss</span>
                      <input
                        type="checkbox"
                        checked={bb.roofMedievalTruss !== false}
                        onChange={(e) => patchBb('roof truss', { roofMedievalTruss: e.target.checked })}
                        className="accent-[#2BB673]"
                      />
                    </label>
                  </div>
                )}

                {bb.shape === 'fence' && (
                  <div className="grid grid-cols-3 gap-1">
                    {(
                      [
                        { id: 'rail', label: 'Split Rail' },
                        { id: 'picket', label: 'Picket' },
                        { id: 'medieval', label: 'X-Brace' },
                      ] as { id: FenceStyleId; label: string }[]
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => patchBb('fence style', { fenceStyle: opt.id })}
                        className={`py-1 rounded-lg text-[10px] font-bold border ${
                          (bb.fenceStyle ?? 'rail') === opt.id
                            ? 'bg-[#F3C454] border-[#2F503B] text-[#171C18]'
                            : 'bg-[#E6F0E4] dark:bg-[#1B2F23] border-[#365B43] text-slate-900 dark:text-[#EFE9DB]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                )}

                {(bb.shape === 'beamLarge' || bb.shape === 'beamSmall' || bb.shape === 'plankTrim') && (
                  <div className="grid grid-cols-2 gap-1">
                    {(
                      [
                        { id: 'horizontal', label: 'Flat (0°)' },
                        { id: 'vertical', label: 'Upright (90°)' },
                        { id: 'diag45', label: 'Brace (+45°)' },
                        { id: 'diagNeg45', label: 'Brace (-45°)' },
                      ] as { id: BeamOrientation; label: string }[]
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => patchBb('beam pose', { beamOrientation: opt.id })}
                        className={`py-1 rounded-lg text-[10px] font-bold border ${
                          (bb.beamOrientation ?? 'horizontal') === opt.id
                            ? 'bg-[#F3C454] border-[#2F503B] text-[#171C18]'
                            : 'bg-[#E6F0E4] dark:bg-[#1B2F23] border-[#365B43] text-slate-900 dark:text-[#EFE9DB]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })()}

          {/* Door Customizer */}
          {currentEntity.kind === 'door' && (() => {
            const dc = currentEntity.doorConfig;
            const patchDoor = (label: string, patch: Partial<DoorConfig>) => {
              store.updateEntity(currentEntity.id, label, (ent) => ({
                ...ent,
                doorConfig: { ...(ent.doorConfig ?? DEFAULT_DOOR_CONFIG), ...patch },
              }));
            };
            return (
              <div className="p-2.5 rounded-xl bg-[#D1E2CE] dark:bg-[#0F1C14] border-2 border-[#365B43] space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#3C5C47] dark:text-[#9CB0A3]">
                    Door Customizer
                  </span>
                  {!dc && (
                    <button
                      type="button"
                      onClick={() => patchDoor('enable modular door', {})}
                      className="px-2 py-0.5 rounded-lg bg-[#F3C454] border border-[#2F503B] text-[#171C18] text-[10px] font-extrabold"
                    >
                      Customize
                    </button>
                  )}
                </div>
                {dc && (
                  <div className="grid grid-cols-2 gap-1.5">
                    <select
                      value={dc.frameShape}
                      onChange={(e) => patchDoor('door frame', { frameShape: e.target.value as DoorFrameShape })}
                      className="px-2 py-1 rounded-lg bg-[#E6F0E4] dark:bg-[#1B2F23] border border-[#365B43] text-slate-900 dark:text-[#EFE9DB] text-[11px] font-semibold"
                    >
                      <option value="arched">Arched Frame</option>
                      <option value="rectangular">Rect Frame</option>
                    </select>
                    <select
                      value={dc.openMode}
                      onChange={(e) => patchDoor('door mode', { openMode: e.target.value as DoorOpenMode })}
                      className="px-2 py-1 rounded-lg bg-[#E6F0E4] dark:bg-[#1B2F23] border border-[#365B43] text-slate-900 dark:text-[#EFE9DB] text-[11px] font-semibold"
                    >
                      <option value="hingedSide">Side Swing</option>
                      <option value="doubleSplit">Middle Split</option>
                      <option value="sliding">Sliding Up</option>
                    </select>
                    <select
                      value={dc.leafStyle}
                      onChange={(e) => patchDoor('door leaf', { leafStyle: e.target.value as DoorLeafStyle })}
                      className="px-2 py-1 rounded-lg bg-[#E6F0E4] dark:bg-[#1B2F23] border border-[#365B43] text-slate-900 dark:text-[#EFE9DB] text-[11px] font-semibold"
                    >
                      <option value="rusticWood">Rustic Wood</option>
                      <option value="woodPlank">Wooden Plank</option>
                      <option value="solidMetal">Solid Iron</option>
                      <option value="ironBars">Metal Bars</option>
                      <option value="jailCage">Jail Cage</option>
                    </select>
                    <select
                      value={dc.slotStyle}
                      onChange={(e) => patchDoor('door slot', { slotStyle: e.target.value as DoorSlotStyle })}
                      className="px-2 py-1 rounded-lg bg-[#E6F0E4] dark:bg-[#1B2F23] border border-[#365B43] text-slate-900 dark:text-[#EFE9DB] text-[11px] font-semibold"
                    >
                      <option value="none">Solid Leaf</option>
                      <option value="peepSlot">Peep Slot</option>
                      <option value="barredWindow">Barred Window</option>
                    </select>
                  </div>
                )}
              </div>
            );
          })()}

          {(currentEntity.kind === 'prop' || currentEntity.kind === 'checkpoint') && (
            <div className="p-2.5 rounded-xl bg-[#D1E2CE] dark:bg-[#0F1C14] border-2 border-[#365B43] space-y-2">
              <select
                value={currentEntity.propPreset ?? ''}
                onChange={(e) =>
                  store.updateEntity(currentEntity.id, 'change prop structure', (ent) => ({
                    ...ent,
                    propPreset: (e.target.value || undefined) as PropPresetId | undefined,
                  }))
                }
                className="w-full px-2.5 py-1.5 rounded-lg bg-[#E6F0E4] dark:bg-[#1B2F23] border-2 border-[#365B43] text-slate-900 dark:text-[#EFE9DB] text-xs font-semibold"
              >
                <option value="">Standard Prop</option>
                <option value="savePlinth">Save / Spawn Plinth (Blue Glow)</option>
                <option value="tavern">Woodland Tavern</option>
                <option value="cottage">Burrow Cottage</option>
                <option value="dock">Lakeside Dock</option>
                <option value="campfire">Campfire Ring</option>
                <option value="craftingBench">Crafting Bench</option>
                <option value="signpost">Trail Signpost</option>
                <option value="choppingLog">Chopping Log (Axe Splits)</option>
                <option value="pullLever">Pull Lever (Switch)</option>
                <option value="pullRope">Pull Rope (Bell / Gate)</option>
                <option value="bed">Cozy Bed (Sleep &amp; Heal)</option>
                <option value="earthMound">Earth Mound (Shovel Dig)</option>
                <option value="gardenPatch">Garden Patch (Water / Hoe / Rake)</option>
                <option value="leafPile">Autumn Leaf Pile (Sweep / Rake)</option>
                <option value="ramp">Timber Stunt Ramp</option>
                <option value="flightCube">Flight Bonus Cube</option>
                <option value="boostPad">Turbo Boost Pad</option>
                <option value="roadBarrier">Road Hazard Barrier</option>
                <option value="checkpointArch">Rally Checkpoint Arch</option>
              </select>

              {isSavePlinthEntity(currentEntity) && (
                <div className="p-2.5 rounded-xl bg-[#0EA5E9]/10 border border-[#38BDF8]/30 space-y-2">
                  <div className="text-[11px] font-extrabold text-[#0284C7] dark:text-[#38BDF8]">
                    Save / Spawn Plinth
                  </div>
                  <p className="text-[10px] text-slate-600 dark:text-[#949BB0] leading-snug">
                    Touching this plinth in Play mode saves progress and opens the World Map to fast-travel to any discovered plinth.
                  </p>
                  <button
                    type="button"
                    onClick={async () => {
                      const existingId =
                        currentEntity.customAssetId ?? store.currentProject?.savePlinthAssetId;
                      const existingMeta = existingId
                        ? store.customAssets.find(
                            (a) => a.id === existingId && Boolean(a.objectRecipe)
                          )
                        : undefined;
                      if (existingMeta) {
                        if (!currentEntity.customAssetId) {
                          store.updateEntity(
                            currentEntity.id,
                            'link custom save plinth',
                            (ent) => ({
                              ...ent,
                              propPreset: 'savePlinth',
                              customAssetId: existingMeta.id,
                            }),
                            false
                          );
                        }
                        store.openObjectMaker(existingMeta.id);
                        return;
                      }
                      const doc = createSavePlinthObjectDoc();
                      const { buffer, root } = await buildAndExportObjectDocToGlb(doc);
                      disposeObject3D(root);
                      const saved = await store.saveGeneratedAsset({
                        name: 'Save / Spawn Plinth',
                        category: 'prop',
                        buffer,
                        objectRecipe: doc,
                        keepMetricScale: true,
                      });
                      store.updateProject(
                        'link project save plinth asset',
                        (proj) => ({ ...proj, savePlinthAssetId: saved.id }),
                        false
                      );
                      store.updateEntity(
                        currentEntity.id,
                        'link entity save plinth asset',
                        (ent) => ({
                          ...ent,
                          propPreset: 'savePlinth',
                          customAssetId: saved.id,
                        }),
                        false
                      );
                      store.openObjectMaker(saved.id);
                    }}
                    className="w-full inline-flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg bg-[#0EA5E9] hover:bg-[#0284C7] text-white text-[11px] font-extrabold transition-colors"
                  >
                    <Shapes size={13} />
                    <span>Modify Plinth in Object Editor</span>
                  </button>
                </div>
              )}
            </div>
          )}

          {currentEntity.kind === 'fxEmitter' && (
            <FxEmitterInspector
              entity={currentEntity}
              store={store}
              onTriggerBurst={onTriggerFxBurst}
              onSaveToLibrary={onSaveEntityToFxLibrary}
            />
          )}

          {currentEntity.canopyTree && (
            <CanopyTreeInspector
              entity={currentEntity}
              store={store}
              onOpenStudio={() => store.openTreeMaker()}
              onOpenVertexPainter={() => store.setVertexPaintTarget(currentEntity.id)}
            />
          )}

          {currentEntity.platformerAddon && (
            <PlatformerModuleInspector store={store} entity={currentEntity} />
          )}

          {/* Roles & Logic (for characters) OR Material & Weathering (for props & buildings) */}
          {isChar ? (
            <div className="p-2.5 rounded-xl bg-[#D1E2CE] dark:bg-[#0F1C14] space-y-2.5 border-2 border-[#365B43]">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#3C5C47] dark:text-[#9CB0A3]">
                  Roles &amp; Logic
                </span>
                <span className="text-[10px] font-semibold text-[#3C5C47] dark:text-[#9CB0A3] tabular-nums">
                  {currentEntity.cards.length} {currentEntity.cards.length === 1 ? 'rule' : 'rules'}
                </span>
              </div>

              {/* Quick Character Role */}
              <div className="grid grid-cols-2 gap-1">
                {(
                  [
                    { id: 'buddy', label: 'Buddy', accent: '#2BB673', Icon: Shield },
                    { id: 'enemy', label: 'Enemy', accent: '#F2545B', Icon: Skull },
                    { id: 'neutralSpeaker', label: 'Speaker', accent: '#F3C454', Icon: Users, darkText: true },
                    { id: 'neutralSilent', label: 'Silent', accent: '#64748B', Icon: UserX },
                  ] as const
                ).map((role) => {
                  const active = activeRole === role.id;
                  const RIcon = role.Icon;
                  const darkText = 'darkText' in role && role.darkText;
                  return (
                    <button
                      key={role.id}
                      type="button"
                      onClick={() => applyCharacterRole(role.id)}
                      className={`flex items-center gap-1.5 px-2 py-1.5 rounded-lg text-[11px] font-bold border transition-colors ${
                        active
                          ? `${darkText ? 'text-[#171C18]' : 'text-white'} border-[#2F503B]`
                          : 'bg-[#E6F0E4] dark:bg-[#1B2F23] border-[#365B43] text-slate-900 dark:text-[#EFE9DB] hover:border-[#F3C454]'
                      }`}
                      style={active ? { backgroundColor: role.accent } : undefined}
                    >
                      <RIcon size={12} />
                      <span>{role.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Active Logic Rules List */}
              {currentEntity.cards.length === 0 ? (
                <div className="px-2.5 py-2 rounded-lg bg-[#E6F0E4] dark:bg-[#1B2F23] border border-[#365B43] text-[11px] text-[#3C5C47] dark:text-[#9CB0A3]">
                  No logic rules yet. Add a rule or open Logic Studio to customize behavior.
                </div>
              ) : (
                <div className="space-y-1 max-h-40 overflow-y-auto maker-scroll pr-0.5">
                  {currentEntity.cards.map((card, idx) => {
                    const enabled = card.isEnabled !== false;
                    return (
                      <div
                        key={card.id}
                        className={`flex items-start gap-1.5 px-2 py-1.5 rounded-lg border text-[11px] ${
                          enabled
                            ? 'bg-[#E6F0E4] dark:bg-[#1B2F23] border-[#365B43] text-slate-900 dark:text-[#EFE9DB]'
                            : 'bg-[#E6F0E4]/40 dark:bg-[#1B2F23]/40 border-[#365B43]/40 text-[#3C5C47] dark:text-[#9CB0A3] line-through opacity-70'
                        }`}
                      >
                        <span className="text-[10px] font-bold text-[#1D8A52] dark:text-[#F3C454] tabular-nums mt-0.5 shrink-0">
                          {idx + 1}.
                        </span>
                        <span className="flex-1 min-w-0 leading-snug break-words">
                          {ruleSentence(card)}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            store.updateEntity(currentEntity.id, 'toggle rule', (ent) => ({
                              ...ent,
                              cards: ent.cards.map((c) =>
                                c.id === card.id ? { ...c, isEnabled: !enabled } : c
                              ),
                            }))
                          }
                          title={enabled ? 'Pause rule' : 'Enable rule'}
                          className={`p-1 rounded shrink-0 ${
                            enabled
                              ? 'text-[#2BB673] hover:bg-[#2BB673]/15'
                              : 'text-[#3C5C47] dark:text-[#9CB0A3] hover:bg-black/10'
                          }`}
                        >
                          <Power size={11} />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            store.updateEntity(currentEntity.id, 'delete rule', (ent) => ({
                              ...ent,
                              cards: ent.cards.filter((c) => c.id !== card.id),
                            }))
                          }
                          title="Delete rule"
                          className="p-1 rounded text-[#3C5C47] dark:text-[#9CB0A3] hover:text-[#F2545B] hover:bg-[#F2545B]/10 shrink-0"
                        >
                          <Trash2 size={11} />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => store.addEmptyCard(currentEntity.id)}
                  className="py-1.5 px-2 rounded-lg bg-[#2BB673]/20 hover:bg-[#2BB673]/30 border border-[#2BB673]/60 text-[#146C43] dark:text-[#6EE7B7] text-[11px] font-bold inline-flex items-center justify-center gap-1"
                >
                  <Plus size={12} />
                  <span>Add Rule</span>
                </button>
                <button
                  type="button"
                  onClick={() => store.setSelectedTab('logic')}
                  className="py-1.5 px-2 rounded-lg bg-[#F3C454] hover:bg-[#F7D174] border border-[#2F503B] text-[#171C18] text-[11px] font-extrabold inline-flex items-center justify-center gap-1"
                >
                  <SlidersHorizontal size={11} />
                  <span>Logic Studio</span>
                </button>
              </div>
            </div>
          ) : (
            currentEntity.kind !== 'fxEmitter' && currentEntity.kind !== 'light' && (
              <div className="p-2.5 rounded-xl bg-[#D1E2CE] dark:bg-[#0F1C14] border-2 border-[#365B43] space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#3C5C47] dark:text-[#9CB0A3]">
                    Material &amp; Weathering
                  </span>
                  {currentEntity.materialVariant && (
                    <button
                      type="button"
                      onClick={() =>
                        store.updateEntity(currentEntity.id, 'reset material', (ent) => ({
                          ...ent,
                          materialVariant: undefined,
                        }))
                      }
                      className="text-[10px] font-bold text-[#1D8A52] dark:text-[#F3C454] hover:underline"
                    >
                      Reset
                    </button>
                  )}
                </div>
                <div className="flex items-center justify-between text-[11px] font-semibold">
                  <span>Tint Color</span>
                  <input
                    type="color"
                    value={currentEntity.materialVariant?.colorHex ?? '#ffffff'}
                    onChange={(e) =>
                      store.updateEntity(
                        currentEntity.id,
                        'tint material',
                        (ent) => ({
                          ...ent,
                          materialVariant: { ...ent.materialVariant, colorHex: e.target.value },
                        }),
                        false
                      )
                    }
                    className="w-7 h-6 rounded border border-[#365B43] bg-transparent cursor-pointer"
                  />
                </div>
                <label className="block space-y-0.5">
                  <div className="flex justify-between text-[10px] font-semibold">
                    <span>Wear Intensity</span>
                    <span className="tabular-nums">
                      {Math.round((currentEntity.materialVariant?.wearFactor ?? 0) * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.01}
                    value={currentEntity.materialVariant?.wearFactor ?? 0}
                    onChange={(e) =>
                      store.updateEntity(
                        currentEntity.id,
                        'adjust wear factor',
                        (ent) => ({
                          ...ent,
                          materialVariant: { ...ent.materialVariant, wearFactor: Number(e.target.value) },
                        }),
                        false
                      )
                    }
                    className="w-full accent-[#F3C454]"
                  />
                </label>
                <div className="grid grid-cols-5 gap-1">
                  {WEATHERING_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() =>
                        store.updateEntity(currentEntity.id, 'weathering preset', (ent) => ({
                          ...ent,
                          materialVariant: {
                            ...ent.materialVariant,
                            weathering: preset.id,
                            weatheringIntensity: ent.materialVariant?.weatheringIntensity ?? 0.65,
                          },
                        }))
                      }
                      className={`py-1 px-1 rounded-lg text-[9px] font-bold truncate border ${
                        (currentEntity.materialVariant?.weathering ?? 'none') === preset.id
                          ? 'bg-[#F3C454] border-[#2F503B] text-[#171C18]'
                          : 'bg-[#E6F0E4] dark:bg-[#1B2F23] border-[#365B43] text-[#3C5C47] dark:text-[#9CB0A3]'
                      }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>
            )
          )}

          {/* Contextual Actions */}
          <div className="pt-2 border-t border-[#365B43]/60 space-y-1.5">
            {(currentEntity.kind === 'npc' || currentEntity.kind === 'baddie' || currentEntity.kind === 'sign') && (
              <button
                type="button"
                onClick={() => onOpenChatBubbleForEntity(currentEntity.id)}
                className="w-full py-2 rounded-xl bg-[#38BDF8]/15 border border-[#38BDF8]/40 text-xs font-bold text-[#0EA5E9] dark:text-[#38BDF8] hover:bg-[#38BDF8]/25 inline-flex items-center justify-center gap-1.5"
              >
                <MessageCircle size={13} />
                <span>Customize Chat Bubble</span>
              </button>
            )}

            {currentEntity.kind !== 'fxEmitter' && (
              <button
                type="button"
                onClick={() => store.setVertexPaintTarget(currentEntity.id)}
                className="w-full py-2 rounded-xl bg-[#EC4899]/15 border border-[#EC4899]/40 text-xs font-bold text-[#EC4899] hover:bg-[#EC4899]/25 inline-flex items-center justify-center gap-1.5"
              >
                <Paintbrush size={13} />
                <span>Vertex Paint &amp; Degrade</span>
              </button>
            )}

            {currentEntity.buildingBlock && (
              <button
                type="button"
                disabled={savingBuildingAsset}
                onClick={async () => {
                  if (savingBuildingAsset || !currentEntity.buildingBlock) return;
                  setSavingBuildingAsset(true);
                  let rawGrp: ReturnType<typeof buildBuildingBlockMesh> | null = null;
                  let thumbGrp: ReturnType<typeof buildBuildingBlockMesh> | null = null;
                  try {
                    rawGrp = buildBuildingBlockMesh(currentEntity.buildingBlock, 1, 0);
                    const buffer = await exportObjectGroupToGlbBuffer(rawGrp);
                    thumbGrp = buildBuildingBlockMesh(currentEntity.buildingBlock, 1, 0);
                    if (currentEntity.vertexPaintStrokes?.length) {
                      applyVertexPaintStrokesToObject(thumbGrp, currentEntity.vertexPaintStrokes);
                    }
                    const thumbnailOverride = await renderObject3DThumbnail(thumbGrp);
                    await store.saveGeneratedAsset({
                      name: currentEntity.name,
                      category: 'building',
                      buffer,
                      buildingBlock: JSON.parse(JSON.stringify(currentEntity.buildingBlock)),
                      vertexPaintStrokes: currentEntity.vertexPaintStrokes,
                      thumbnailOverride,
                      keepMetricScale: true,
                    });
                    setSavedBuildingAssetNote(`Saved "${currentEntity.name}"`);
                    window.setTimeout(() => setSavedBuildingAssetNote(null), 2400);
                  } finally {
                    if (rawGrp) disposeObject3D(rawGrp);
                    if (thumbGrp) disposeObject3D(thumbGrp);
                    setSavingBuildingAsset(false);
                  }
                }}
                className="w-full py-2 rounded-xl bg-[#F3C454]/20 border border-[#F3C454]/60 text-xs font-extrabold text-[#8A5B00] dark:text-[#F3C454] hover:bg-[#F3C454]/30 inline-flex items-center justify-center gap-1.5"
              >
                <Save size={13} />
                <span>
                  {savingBuildingAsset ? 'Saving Block…' : savedBuildingAssetNote ?? 'Save Block to Buildings'}
                </span>
              </button>
            )}

            {selectedEntityCustom && (
              <button
                type="button"
                onClick={() => {
                  if (selectedEntityCustom.category === 'plant') store.openPlantMaker(selectedEntityCustom.id);
                  else if (selectedEntityCustom.category === 'character') store.openCharacterMaker(selectedEntityCustom.id);
                  else if (selectedEntityCustom.category === 'tree') store.openTreeMaker(selectedEntityCustom.id);
                  else store.openObjectMaker(selectedEntityCustom.id);
                }}
                className="w-full py-2 rounded-xl bg-[#F3C454] hover:bg-[#F7D174] border-2 border-[#2F503B] text-[#171C18] text-xs font-extrabold inline-flex items-center justify-center gap-1.5"
              >
                {selectedEntityCustom.category === 'character' ? <User size={13} /> : <Shapes size={13} />}
                <span>Edit Source in Maker</span>
              </button>
            )}

            {(currentEntity.monsterConfig ||
              (!selectedEntityCustom && (currentEntity.kind === 'baddie' || currentEntity.kind === 'npc'))) && (
              <button
                type="button"
                onClick={() =>
                  store.openMonsterMaker({
                    entityId: currentEntity.id,
                    blueprint: currentEntity.monsterConfig ?? undefined,
                  })
                }
                className="w-full py-2 rounded-xl bg-[#EC4899]/15 border border-[#EC4899]/40 text-[#EC4899] hover:bg-[#EC4899]/25 text-xs font-extrabold inline-flex items-center justify-center gap-1.5"
              >
                <Sparkles size={13} />
                <span>
                  {currentEntity.monsterConfig
                    ? 'Edit in Creature Maker'
                    : 'Make Creature (4/6/8 Legs)'}
                </span>
              </button>
            )}

            {currentEntity.kind !== 'fxEmitter' && (envType === 'openWorld' || envType === 'castle') && (
              <button
                type="button"
                onClick={() => {
                  if (currentEntity.customAssetId) {
                    onAddVistaItem('custom', currentEntity.customAssetId, currentEntity.name);
                    return;
                  }
                  const lower = currentEntity.name.toLowerCase();
                  const mappedKind: VistaPropKind = lower.includes('pine')
                    ? 'pineCluster'
                    : lower.includes('birch')
                    ? 'birchCluster'
                    : lower.includes('tree') || lower.includes('oak')
                    ? 'oakCluster'
                    : lower.includes('tower') || lower.includes('castle') || lower.includes('ruin')
                    ? 'castleRuins'
                    : lower.includes('mountain') || lower.includes('peak')
                    ? 'mountain'
                    : 'boulderRidge';
                  onAddVistaItem(mappedKind, undefined, currentEntity.name);
                }}
                className="w-full py-2 rounded-xl bg-[#2BB673]/20 border border-[#2BB673]/50 text-xs font-bold text-[#146C43] dark:text-[#6EE7B7] hover:bg-[#2BB673]/30 inline-flex items-center justify-center gap-1.5"
              >
                <Mountain size={13} />
                <span>Place Copy on Distant Horizon</span>
              </button>
            )}

            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => store.setSelectedTab('logic')}
                className="py-2 rounded-xl bg-[#E6F0E4] dark:bg-[#1B2F23] border-2 border-[#365B43] hover:border-[#F3C454] text-[11px] font-bold text-slate-900 dark:text-[#EFE9DB]"
              >
                Rules ({currentEntity.cards.length})
              </button>
              <button
                type="button"
                onClick={() => store.deleteEntity(currentEntity.id)}
                className="py-2 rounded-xl bg-[#F2545B]/15 border border-[#F2545B]/40 text-[11px] font-bold text-[#F2545B] hover:bg-[#F2545B]/25 inline-flex items-center justify-center gap-1"
              >
                <Trash2 size={12} />
                <span>Delete</span>
              </button>
            </div>
          </div>
        </>
        );
      })() : showBuildingPlacementInspector ? (
        (() => {
          const isDoorTool = activeBuildShape === 'door' || activeBuildShape === 'rusticDoor';
          const [baseW, baseH, baseD] = isDoorTool
            ? [2.0, 2.4, 0.7]
            : getBuildingShapeBaseSize(activeBuildShape);
          const curW = Number((baseW * activeBlockAdjustments.scaleX).toFixed(2));
          const curH = Number((baseH * activeBlockAdjustments.scaleY).toFixed(2));
          const curD = Number((baseD * activeBlockAdjustments.scaleZ).toFixed(2));
          return (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Box size={15} className="text-[#F3C454]" />
                  <h2 className="text-sm font-extrabold">Building Placement</h2>
                </div>
                <button
                  type="button"
                  onClick={() => toggleKeepToolAdjustments()}
                  className={`px-2 py-0.5 rounded-lg text-[10px] font-extrabold border ${
                    keepToolAdjustments
                      ? 'bg-[#F3C454] border-[#2F503B] text-[#171C18]'
                      : 'bg-[#E6F0E4] dark:bg-[#1B2F23] border-[#365B43] text-[#3C5C47] dark:text-[#9CB0A3]'
                  }`}
                >
                  Keep: {keepToolAdjustments ? 'ON' : 'OFF'}
                </button>
              </div>
              <div className="p-3 rounded-2xl bg-[#D1E2CE] dark:bg-[#0F1C14] border-2 border-[#365B43] space-y-2">
                <div className="text-[11px] font-bold text-[#8A5B00] dark:text-[#F3C454] tabular-nums">
                  Preview: {curW.toFixed(2)}×{curH.toFixed(2)}×{curD.toFixed(2)}m @{' '}
                  {Math.round(activeBlockAdjustments.rotation)}°
                </div>
                {[
                  { label: 'Width (X)', val: curW, base: baseW, key: 'scaleX' },
                  { label: 'Height (Y)', val: curH, base: baseH, key: 'scaleY' },
                  { label: 'Length (Z)', val: curD, base: baseD, key: 'scaleZ' },
                ].map((d) => (
                  <label key={d.key} className="block space-y-0.5">
                    <div className="flex justify-between text-[10px] font-semibold">
                      <span>{d.label}</span>
                      <span className="tabular-nums">{d.val.toFixed(2)}m</span>
                    </div>
                    <input
                      type="range"
                      min={0.2}
                      max={6.0}
                      step={0.05}
                      value={d.val}
                      onChange={(e) => {
                        if (!keepToolAdjustments) toggleKeepToolAdjustments();
                        setActiveBlockAdjustments((prev) => ({
                          ...prev,
                          [d.key]: Number((Number(e.target.value) / d.base).toFixed(3)),
                        }));
                      }}
                      className="w-full accent-[#F3C454]"
                    />
                  </label>
                ))}
                <div className="grid grid-cols-4 gap-1 pt-1">
                  {[-90, -45, 45, 90].map((delta) => (
                    <button
                      key={delta}
                      type="button"
                      onClick={() => {
                        if (!keepToolAdjustments) toggleKeepToolAdjustments();
                        setActiveBlockAdjustments((prev) => ({
                          ...prev,
                          rotation: (Math.round((prev.rotation + delta) / 45) * 45 + 360) % 360,
                        }));
                      }}
                      className="py-1 rounded-lg bg-[#E6F0E4] dark:bg-[#1B2F23] border border-[#365B43] hover:border-[#F3C454] text-[10px] font-bold"
                    >
                      {delta > 0 ? `+${delta}°` : `${delta}°`}
                    </button>
                  ))}
                </div>
              </div>

              <div className="p-3 rounded-2xl bg-[#D1E2CE] dark:bg-[#0F1C14] border-2 border-[#365B43] space-y-2">
                <div className="flex items-center justify-between">
                  <FieldLabel text="Curve Placement" />
                  <button
                    type="button"
                    onClick={() => setCurveGuideEnabled((v) => !v)}
                    className={`px-2 py-0.5 rounded-lg text-[10px] font-extrabold border ${
                      curveGuideEnabled
                        ? 'bg-[#2BB673] border-[#2F503B] text-[#0D1A12]'
                        : 'bg-[#E6F0E4] dark:bg-[#1B2F23] border-[#365B43] text-slate-900 dark:text-[#EFE9DB]'
                    }`}
                  >
                    {curveGuideEnabled ? 'Active' : 'Enable'}
                  </button>
                </div>
                {curveGuideEnabled && (
                  <div className="space-y-2">
                    <div className="grid grid-cols-3 gap-1">
                      {(['arc', 'sCurve', 'semiCircle', 'circle', 'free'] as CurveGuidePresetId[]).map(
                        (p) => (
                          <button
                            key={p}
                            type="button"
                            onClick={() => applyBuildingCurvePreset(p)}
                            className={`py-1 rounded-lg text-[10px] font-bold border ${
                              buildingCurve.preset === p
                                ? 'bg-[#F3C454] border-[#2F503B] text-[#171C18]'
                                : 'bg-[#E6F0E4] dark:bg-[#1B2F23] border-[#365B43] text-slate-900 dark:text-[#EFE9DB]'
                            }`}
                          >
                            {p}
                          </button>
                        )
                      )}
                    </div>
                    {buildingCurve.preset !== 'free' ? (
                      <>
                        <label className="block space-y-0.5 text-[10px] font-semibold">
                          <span>Span ({curveSpan}m)</span>
                          <input
                            type="range"
                            min={4}
                            max={28}
                            value={curveSpan}
                            onChange={(e) => {
                              const v = Number(e.target.value);
                              setCurveSpan(v);
                              applyBuildingCurvePreset(buildingCurve.preset, v, curveBend);
                            }}
                            className="w-full accent-[#2BB673]"
                          />
                        </label>
                        <label className="block space-y-0.5 text-[10px] font-semibold">
                          <span>Bend ({curveBend.toFixed(1)}m)</span>
                          <input
                            type="range"
                            min={-10}
                            max={10}
                            step={0.5}
                            value={curveBend}
                            onChange={(e) => {
                              const v = Number(e.target.value);
                              setCurveBend(v);
                              applyBuildingCurvePreset(buildingCurve.preset, curveSpan, v);
                            }}
                            className="w-full accent-[#2BB673]"
                          />
                        </label>
                      </>
                    ) : (
                      <div className="flex gap-1">
                        <button
                          type="button"
                          onClick={() => setCurvePickMode((v) => !v)}
                          className={`flex-1 py-1 rounded-lg text-[10px] font-extrabold border ${
                            curvePickMode
                              ? 'bg-[#F3C454] border-[#2F503B] text-[#171C18]'
                              : 'bg-[#E6F0E4] dark:bg-[#1B2F23] border-[#365B43] text-slate-900 dark:text-[#EFE9DB]'
                          }`}
                        >
                          {curvePickMode ? 'Clicking Terrain…' : 'Pick Points'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setBuildingCurve((p) => ({ ...p, points: [] }))}
                          className="px-2 py-1 rounded-lg bg-[#E6F0E4] dark:bg-[#1B2F23] border border-[#365B43] text-[10px] font-bold"
                        >
                          Clear
                        </button>
                      </div>
                    )}
                    <div className="flex items-center gap-1.5">
                      <input
                        type="number"
                        min={2}
                        max={36}
                        value={curveBlockCount}
                        onChange={(e) =>
                          setCurveBlockCount(Math.max(2, Math.min(36, Number(e.target.value) || 2)))
                        }
                        className="w-14 px-2 py-1 rounded-lg bg-[#E6F0E4] dark:bg-[#1B2F23] border border-[#365B43] text-xs font-bold tabular-nums"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (buildingCurve.points.length < 2) return;
                          const len = computeCurveLength(buildingCurve);
                          setCurveBlockCount(
                            Math.max(2, Math.min(36, Math.round(len / Math.max(0.4, placementGhostSize[0]))))
                          );
                        }}
                        className="px-2 py-1 rounded-lg bg-[#E6F0E4] dark:bg-[#1B2F23] border border-[#365B43] text-[10px] font-bold"
                      >
                        Auto-Fit
                      </button>
                      <button
                        type="button"
                        disabled={buildingCurve.points.length < 2}
                        onClick={handleStampBuildingCurveBlocks}
                        className="flex-1 py-1 rounded-lg bg-[#2BB673] border border-[#2F503B] disabled:opacity-40 text-[#0D1A12] text-[10px] font-extrabold"
                      >
                        Stamp {curveBlockCount}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          );
        })()
      ) : domain === 'platformerKit' ? (
        <div className="space-y-3">
          <SideScrollerStyleInspector store={store} level={currentLevel} />
          <PlatformerMovementInspector store={store} level={currentLevel} />
        </div>
      ) : domain === 'particleFx' ? (
        (() => {
          const customCount = allFxTemplates.filter((t) => t.isCustom).length;
          const catTabs: FxLibraryCategory[] = [
            'all',
            'fireHeat',
            'weather',
            'magic',
            'nature',
            'critters',
            ...(customCount > 0 ? (['custom'] as FxLibraryCategory[]) : []),
          ];
          const filteredFx = allFxTemplates.filter(
            (t) => fxCategoryFilter === 'all' || t.category === fxCategoryFilter
          );
          return (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Sparkles size={16} className="text-[#F3C454]" />
                  <h2 className="text-sm font-extrabold">Particle FX</h2>
                </div>
                <button
                  type="button"
                  onClick={() => store.setShowingFxLibrary(!store.showingFxLibrary)}
                  className={`px-2 py-1 rounded-lg text-[10px] font-extrabold border ${
                    store.showingFxLibrary
                      ? 'bg-[#F3C454] border-[#2F503B] text-[#171C18]'
                      : 'bg-[#E6F0E4] dark:bg-[#1B2F23] border-[#365B43] text-slate-900 dark:text-[#EFE9DB]'
                  }`}
                >
                  {store.showingFxLibrary ? 'Hide Bottom Dock' : 'Open Dock'}
                </button>
              </div>

              <div className="flex flex-wrap gap-1">
                {catTabs.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setFxCategoryFilter(cat)}
                    className={`px-2 py-1 rounded-lg text-[10px] font-bold border transition-colors ${
                      fxCategoryFilter === cat
                        ? 'bg-[#F3C454] border-[#2F503B] text-[#171C18]'
                        : 'bg-[#E6F0E4] dark:bg-[#1B2F23] border-[#365B43] text-[#3C5C47] dark:text-[#9CB0A3]'
                    }`}
                  >
                    {FX_LIBRARY_CATEGORY_LABELS[cat]}
                  </button>
                ))}
              </div>

              <div className="space-y-1.5">
                {filteredFx.map((tpl) => {
                  const armed = placeFxTemplateId === tpl.id;
                  return (
                    <div
                      key={tpl.id}
                      draggable
                      onDragStart={(e) => {
                        e.dataTransfer.setData(FX_DRAG_MIME, tpl.id);
                        e.dataTransfer.setData('text/plain', tpl.id);
                        e.dataTransfer.effectAllowed = 'copy';
                        onDragStartFxTemplate?.(tpl);
                      }}
                      onDragEnd={() => onDragEndFxTemplate?.()}
                      className={`p-2 rounded-xl border-2 transition-all cursor-grab active:cursor-grabbing ${
                        armed
                          ? 'bg-[#F3C454]/15 border-[#F3C454]'
                          : 'bg-[#D1E2CE] dark:bg-[#0F1C14] border-[#365B43] hover:border-[#F3C454]/70'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => onSelectPlaceFxTemplate?.(armed ? null : tpl)}
                          className="flex-1 min-w-0 flex items-center gap-2 text-left"
                        >
                          <span
                            className="w-6 h-6 rounded-lg shrink-0 flex items-center justify-center text-white"
                            style={{
                              background: `linear-gradient(135deg, ${tpl.accentHex}, ${tpl.secondaryHex})`,
                            }}
                          >
                            <Sparkles size={12} />
                          </span>
                          <div className="min-w-0">
                            <div className="text-xs font-extrabold truncate">{tpl.name}</div>
                            <div className="text-[10px] text-[#3C5C47] dark:text-[#9CB0A3] truncate">
                              {armed ? 'Click ground in 3D to drop' : tpl.summary}
                            </div>
                          </div>
                        </button>
                        <button
                          type="button"
                          onClick={() => onQuickPlaceFxCenter?.(tpl)}
                          title={`Drop ${tpl.name} into center of scene`}
                          className="px-2 py-1 rounded-lg bg-[#E6F0E4] dark:bg-[#1B2F23] border border-[#365B43] hover:bg-[#F3C454] hover:border-[#2F503B] hover:text-[#171C18] text-[10px] font-extrabold shrink-0"
                        >
                          + Add
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })()
      ) : (
        <MakerCard padding="p-4" className="!bg-[#D1E2CE] dark:!bg-[#0F1C14] !border-2 !border-[#365B43] space-y-2.5">
          <div className="flex items-center gap-2">
            <Sparkles size={15} className="text-[#F3C454]" />
            <h3 className="text-sm font-extrabold">World Job Inspector</h3>
          </div>
          <p className="text-xs text-[#3C5C47] dark:text-[#9CB0A3] leading-relaxed">
            Click any character, chest, door, lake, cave, or trail in the scene (or pick a job from the left panel) to inspect its contextual tools here.
          </p>
          <div className="text-[11px] font-semibold text-[#3C5C47] dark:text-[#9CB0A3] pt-1 tabular-nums">
            <span className="text-[#1D8A52] dark:text-[#F3C454]">{currentLevel.entities.length} objects</span>
            <span> · </span>
            <span className="text-[#2BB673]">{(terrain.waterBodies ?? []).length} water</span>
            <span> · </span>
            <span className="text-[#F3C454]">{(terrain.caves ?? []).length} caves</span>
          </div>
        </MakerCard>
      )}
    </aside>
  );
};
