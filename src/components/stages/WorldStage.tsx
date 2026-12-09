import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Box,
  Check,
  ChevronDown,
  ChevronRight,
  Compass,
  Crosshair,
  Eraser,
  Gamepad2,
  Globe,
  Lock,
  Map as MapIcon,
  MapPin,
  Mountain,
  Move,
  Music,
  PanelLeftOpen,
  Plus,
  RotateCcw,
  RotateCw,
  Route,
  Scaling,
  Search,
  SlidersHorizontal,
  Spline,
  Trash2,
  Unlock,
} from 'lucide-react';
import {
  BUILTIN_FX_EFFECT_LIBRARY,
  createCustomFxTemplate,
  FX_LIBRARY_UPDATED_EVENT,
  loadCustomFxTemplates,
  saveCustomFxTemplates,
  type FxLibraryTemplate,
} from '../../data/fxEffectLibrary';
import { createDefaultFxEmitterConfig } from '../../data/fxEmitterPresets';
import {
  CameraModes,
  CompleteConditions,
  EntityKindMeta,
  EnvironmentTypes,
  MusicMoodOptions,
  StorybookThemeCatalog,
  VistaPropKinds,
  createEntity,
  defaultStorybookConfig,
} from '../../data/registries';
import { BUILDING_STYLE_PACKS } from '../../data/cottageBuildingCatalog';
import { defaultPlayerBuildingConfig, type BuildingStylePackId, type PlayerBuildingEconomyMode } from '../../types/maker';
import { DEFAULT_ROGUELIKE_CONFIG } from '../../data/roguelikeEngine';
import {
  DUNGEON_FLOOR_STYLE_META,
  DUNGEON_PROP_STYLE_META,
  DUNGEON_THEME_PRESETS,
  DUNGEON_TRAP_STYLE_META,
  DUNGEON_WALL_STYLE_META,
  DungeonGenerator,
  applyDungeonStyleToLevel,
  resolveDungeonStyle,
} from '../../services/DungeonGenerator';
import type { MakerStore } from '../../store/useMakerStore';
import {
  setContextualAiPanelOpen,
  useContextualAiPanelState,
} from '../../ai/studioBridge';
import { ContextualAiPanel } from '../ai/ContextualAiModal';
import type {
  BuildingBlockConfig,
  BuildingMaterialId,
  BuildingShapeId,
  CameraMode,
  CarPresetId,
  CurveGuideConfig,
  CurveGuidePresetId,
  DoorConfig,
  DriverTypeId,
  DrivingCameraView,
  DrivingPhysicsId,
  DungeonFloorStyle,
  DungeonPropStyle,
  DungeonTrapStyle,
  DungeonWallStyle,
  EntityKind,
  EnvironmentType,
  GameplayMode,
  LevelEntity,
  PlatformerModuleId,
  PropPresetId,
  RpgLootMode,
  RpgPathStyle,
  RpgScenarioId,
  SideScrollerLayoutStyle,
  SideScrollerThemeId,
  StorybookThemeId,
  TerrainBrush,
  VehicleCustomSpec,
  VehicleRoofStyle,
  VehicleWheelStyle,
  VehicleWingStyle,
  ViewportTool,
  VistaPropItem,
  VistaPropKind,
  WorldDomainId,
} from '../../types/maker';
import { HERO_START_ENTITY_ID } from '../../types/maker';
import {
  CAR_PRESETS,
  DRIVING_CAMERA_VIEWS,
  DRIVING_PHYSICS_PRESETS,
  DRIVER_TYPES,
} from '../../three/gameplay/vehicleModels';
import {
  BUILDING_MATERIALS,
  BUILDING_SHAPES,
  DEFAULT_DOOR_CONFIG,
  getBuildingShapeBaseSize,
} from '../../three/architecture/buildingBlocks';
import {
  getActiveFlowerVariantKeys,
  getActivePlantVariantKeys,
  resolveFloraScatterSettings,
} from '../../three/world/rockBuilder';
import {
  computeCurveLength,
  createCurvePresetPoints,
  createDefaultCurveGuide,
  sampleCurveTransforms,
} from '../../three/rendering/curveGuide';
import {
  createDefaultWaterBodies,
  createInitialTerrain,
  createSideScrollerPresetConfig,
  getEnvironmentType,
  getSideScrollerConfig,
  getSideScrollerThemeLayers,
  levelBoardToWorld,
  levelWorldToBoard,
  sampleTerrainHeight,
  uid,
} from '../../utils/terrain';
import { WORLD_TERRAIN_YELLOW } from '../../utils/world/worldMap';
import {
  type AtmosphereSectionId,
  publishGuidanceHint,
  useHintsEnabled,
} from '../../utils/storage/editorPrefs';
import { AssetThumbnail } from '../ui/AssetThumbnail';
import { ChatBubbleStudioModal } from '../character/ChatBubbleStudioModal';
import { DialogueVoiceEditor } from '../character/DialogueVoiceEditor';
import { FieldLabel } from '../ui/MakerUI';
import { FxLibraryPanel } from '../world/FxLibraryPanel';
import { LevelMapModal } from '../world/LevelMapModal';
import { Overview2DPainter, type Painter2DTool } from '../world/Overview2DPainter';
import { PlatformerKitPanel } from '../world/PlatformerKitPanel';
import { PLATFORMER_MODULE_MAP, createPlatformerModuleEntity } from '../../data/platformerCatalog';
import {
  type ActiveBlockToolAdjustments,
  WorldDomainInspector,
} from '../world/WorldDomainInspector';
import { WorldGuidanceBanner } from '../world/WorldGuidanceBanner';
import { MAKER_ASSET_DRAG_MIME } from '../world/LeftAssetsPanel';
import {
  AtmosphereButtonGraphic,
  BuildingHouseIcon,
  CharacterShapeIcon,
  MAKER_HERO_DRAG_MIME,
  PropChairIcon,
  getEntityMarkerKey,
  isBuildingEntity,
  isCharacterEntityKind,
} from '../world/castSymbolUtils';
import {
  WorldLeftCreationPanel,
  type LeftCreationTab,
  type LeftPropsSubTab,
} from '../world/WorldLeftCreationPanel';
import {
  DrawnAddIslandIcon,
  DrawnClearTintIcon,
  DrawnCube3DIcon,
  DrawnFlagLandIcon,
  DrawnLightbulbIcon,
  DrawnMap2DIcon,
  DrawnOceanEraseIcon,
  DrawnPaintLandIcon,
  DrawnPickHandIcon,
  DrawnWorldIcon,
  EMBOSSED_PANEL_CLASS,
  EMBOSSED_TAB_BASE,
  EMBOSSED_TAB_DARK,
  EMBOSSED_TAB_DARKER,
  EMBOSSED_TAB_YELLOW,
} from '../world/DrawnWorldIcons';
import { WorldViewport3D } from '../world/WorldViewport3D';

const DropKinds: EntityKind[] = [
  'pickup',
  'baddie',
  'npc',
  'treasure',
  'key',
  'door',
  'trap',
  'puzzle',
  'platform',
  'prop',
  'scenery',
  'light',
  'fxEmitter',
  'checkpoint',
];

export const WorldStage: React.FC<{ store: MakerStore }> = ({ store }) => {
  const { currentProject, currentLevel, currentEntity } = store;
  const tool = store.worldTool;
  const setTool = store.setWorldTool;
  const brush = store.terrainBrush;
  const setBrush = store.setTerrainBrush;
  const isWorldMapDockActive =
    (currentLevel ? getEnvironmentType(currentLevel) : 'openWorld') === 'openWorld' &&
    store.worldEditorScope === 'worldMap';
  const brushRadius = isWorldMapDockActive
    ? store.worldMapBrushRadius
    : store.terrainBrushRadius;
  const setBrushRadius = isWorldMapDockActive
    ? store.setWorldMapBrushRadius
    : store.setTerrainBrushRadius;
  const scatterAssetId = store.terrainScatterAssetId;
  const setScatterAssetId = store.setTerrainScatterAssetId;

  const [dropKind, setDropKind] = useState<EntityKind>('treasure');
  const [dropCustomAssetId, setDropCustomAssetId] = useState<string>('');
  const [addPaletteMode, setAddPaletteMode] = useState<'blocks' | 'entities'>('blocks');
  const [activeBuildShape, setActiveBuildShape] = useState<BuildingShapeId | 'door' | 'rusticDoor'>(
    'wallCube'
  );
  const [activeBuildMaterial, setActiveBuildMaterial] = useState<BuildingMaterialId>('hewnStone');
  const [keepToolAdjustments, setKeepToolAdjustments] = useState(false);
  const [activeBlockAdjustments, setActiveBlockAdjustments] = useState<ActiveBlockToolAdjustments>({
    rotation: 0,
    scale: 1,
    scaleX: 1,
    scaleY: 1,
    scaleZ: 1,
    edgeWear: 0,
  });

  const [showingMap, setShowingMap] = useState(false);
  const [landMenuOpen, setLandMenuOpen] = useState(false);
  const [scratchMenuOpen, setScratchMenuOpen] = useState(false);
  const [quickLandName, setQuickLandName] = useState('');
  const [newObjective, setNewObjective] = useState('');
  const [contentsSearch, setContentsSearch] = useState('');
  const [showLevelSettings, setShowLevelSettings] = useState(false);
  const [fxBurstSignal, setFxBurstSignal] = useState<{ entityId: string; nonce: number } | null>(
    null
  );
  const [cameraPresetRequest, setCameraPresetRequest] = useState<{
    preset: 'iso' | 'top' | 'north' | 'east';
    nonce: number;
  } | null>(null);

  const [hintsEnabled, setHintsEnabled] = useHintsEnabled();
  const [worldMapSelectMode, setWorldMapSelectMode] = useState(false);
  const [leftPanelVisible, setLeftPanelVisible] = useState<boolean>(() => {
    try {
      return localStorage.getItem('maker.world.showLeftPanel.v1') !== 'false';
    } catch {
      return true;
    }
  });
  const [leftActiveTab, setLeftActiveTab] = useState<LeftCreationTab>('build');
  const [leftPropsSubTab, setLeftPropsSubTab] = useState<LeftPropsSubTab>('assets');
  const [atmosphereSection, setAtmosphereSection] = useState<AtmosphereSectionId>('skyTime');
  const setLeftPanelOpen = (visible: boolean) => {
    setLeftPanelVisible(visible);
    try {
      localStorage.setItem('maker.world.showLeftPanel.v1', String(visible));
    } catch {
      // ignore storage failures
    }
  };
  const aiPanelState = useContextualAiPanelState();
  const showLeftPanel = aiPanelState.isOpen || leftPanelVisible;

  const wmForHints = store.resolvedWorldMap;
  const hasWorldTerrain = useMemo(() => {
    const mask = wmForHints?.landMask;
    if (!mask || mask.length === 0) return false;
    for (let i = 0; i < mask.length; i += 4) {
      if (mask[i] === 1) return true;
    }
    for (let i = 0; i < mask.length; i++) {
      if (mask[i] === 1) return true;
    }
    return false;
  }, [wmForHints?.revision, wmForHints?.landMask]);

  const syncedLandTool: Painter2DTool = useMemo(() => {
    if (store.activeWorldDomain === 'mountains') {
      return brush === 'paintRock' || brush === 'weatherCracks' || brush === 'weatherErode'
        ? 'rocks'
        : 'hills';
    }
    if (store.activeWorldDomain === 'water') {
      return brush === 'carveRiver' ? 'rivers' : 'lakes';
    }
    if (store.activeWorldDomain === 'caves') return 'caves';
    if (store.activeWorldDomain === 'grass') return 'terrain';
    if (store.activeWorldDomain === 'dirtRoads') return 'roads';
    if (store.activeWorldDomain === 'flora') {
      if (brush === 'scatterRock') return 'rocks';
      if (brush === 'scatterFlower') return 'wildflowers';
      if (brush === 'scatterPlant') return 'plants';
      return 'deciduousWoods';
    }
    if (store.activeWorldDomain === 'select') return 'inspect';
    return 'terrain';
  }, [store.activeWorldDomain, brush]);

  const [activePlacementAssetId, setActivePlacementAssetId] = useState<string | null>(null);
  const [dropPreset, setDropPreset] = useState<'savePlinth' | 'heroStart' | null>(null);
  const [curveGuideEnabled, setCurveGuideEnabled] = useState(false);
  const [curveSpan, setCurveSpan] = useState(10);
  const [curveBend, setCurveBend] = useState(3.2);
  const [curveBlockCount, setCurveBlockCount] = useState(7);
  const [curvePickMode, setCurvePickMode] = useState(false);
  const [buildingCurve, setBuildingCurve] = useState<CurveGuideConfig>(() => ({
    ...createDefaultCurveGuide('arc'),
    points: createCurvePresetPoints('arc', { span: 10, bend: 3.2, baseY: 0.2 }),
  }));
  const [chatBubbleTargetId, setChatBubbleTargetId] = useState<string | null>(null);
  const [customFxTemplates, setCustomFxTemplates] = useState<FxLibraryTemplate[]>(
    loadCustomFxTemplates
  );
  useEffect(() => {
    const syncCustomFx = () => setCustomFxTemplates(loadCustomFxTemplates());
    window.addEventListener(FX_LIBRARY_UPDATED_EVENT, syncCustomFx);
    return () => window.removeEventListener(FX_LIBRARY_UPDATED_EVENT, syncCustomFx);
  }, []);
  const [draggingFxTemplate, setDraggingFxTemplate] = useState<FxLibraryTemplate | null>(null);
  const [placeFxTemplateId, setPlaceFxTemplateId] = useState<string | null>(null);
  const [placePlatformerModuleId, setPlacePlatformerModuleId] = useState<PlatformerModuleId | null>(null);

  const allFxTemplates = useMemo(
    () => [...BUILTIN_FX_EFFECT_LIBRARY, ...customFxTemplates],
    [customFxTemplates]
  );

  const activePlaceFxTemplate = useMemo(
    () => allFxTemplates.find((t) => t.id === placeFxTemplateId) ?? null,
    [allFxTemplates, placeFxTemplateId]
  );

  const activeScatterAssetId = useMemo(
    () => scatterAssetId || store.customAssets[0]?.id || '',
    [scatterAssetId, store.customAssets]
  );

  // Hotkey 'L' toggles camera angle lock (ignored when typing in inputs/textareas/selects)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'l' || e.key === 'L') {
        store.setCameraAngleLocked(!store.cameraAngleLocked);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [store]);

  const prevSelectedEntityIdRef = useRef<string | null>(store.selectedEntityID);
  useEffect(() => {
    if (store.selectedEntityID === prevSelectedEntityIdRef.current) return;
    prevSelectedEntityIdRef.current = store.selectedEntityID;
    if (!keepToolAdjustments || !currentEntity) return;
    if (currentEntity.buildingBlock || currentEntity.kind === 'door') {
      captureEntityIntoActiveTool(currentEntity);
    }
  }, [store.selectedEntityID, keepToolAdjustments, currentEntity]);

  useEffect(() => {
    publishGuidanceHint(null);
  }, [currentLevel?.id, store.worldEditorScope]);

  const placementGhostSize: [number, number, number] = useMemo(() => {
    if (tool === 'add' && addPaletteMode === 'entities' && dropPreset === 'heroStart') {
      return [0.9, 1.8, 0.9];
    }
    const base: [number, number, number] =
      activeBuildShape === 'door' || activeBuildShape === 'rusticDoor'
        ? [2.0, 2.4, 0.7]
        : getBuildingShapeBaseSize(activeBuildShape);
    if (!keepToolAdjustments) return base;
    const sc = activeBlockAdjustments.scale || 1;
    return [
      base[0] * sc * (activeBlockAdjustments.scaleX || 1),
      base[1] * sc * (activeBlockAdjustments.scaleY || 1),
      base[2] * sc * (activeBlockAdjustments.scaleZ || 1),
    ];
  }, [tool, addPaletteMode, dropPreset, activeBuildShape, keepToolAdjustments, activeBlockAdjustments]);

  const placementGhostRotation = keepToolAdjustments ? activeBlockAdjustments.rotation : 0;

  const fallbackTerrain = useMemo(() => createInitialTerrain(), []);
  const defaultWaterBodies = useMemo(() => createDefaultWaterBodies(), []);
  const terrain = currentLevel?.terrain ?? fallbackTerrain;
  const searchQ = contentsSearch.trim().toLowerCase();

  const heroCustomAsset = useMemo(
    () =>
      currentProject?.heroCustomAssetId
        ? store.customAssets.find((a) => a.id === currentProject.heroCustomAssetId) ?? null
        : null,
    [currentProject?.heroCustomAssetId, store.customAssets]
  );

  const actorsInLevel = useMemo(
    () =>
      (currentLevel?.entities ?? []).filter(
        (e) =>
          isCharacterEntityKind(e.kind) &&
          (!searchQ || e.name.toLowerCase().includes(searchQ))
      ),
    [currentLevel?.entities, searchQ]
  );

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

  const placedCharacterAssetIds = useMemo(() => {
    const set = new Set<string>();
    for (const ent of currentLevel?.entities ?? []) {
      if (ent.customAssetId) set.add(ent.customAssetId);
    }
    return set;
  }, [currentLevel?.entities]);

  const unplacedCharacterAssets = useMemo(
    () =>
      store.customAssets.filter(
        (a) =>
          a.category === 'character' &&
          !placedCharacterAssetIds.has(a.id) &&
          (!searchQ || a.name.toLowerCase().includes(searchQ))
      ),
    [store.customAssets, placedCharacterAssetIds, searchQ]
  );

  const objectsInLevel = useMemo(
    () =>
      (currentLevel?.entities ?? []).filter(
        (e) =>
          !isCharacterEntityKind(e.kind) &&
          (!searchQ || e.name.toLowerCase().includes(searchQ))
      ),
    [currentLevel?.entities, searchQ]
  );

  const { propsInLevel, buildingsInLevel } = useMemo(() => {
    const propsList: LevelEntity[] = [];
    const buildingsList: LevelEntity[] = [];
    for (const ent of objectsInLevel) {
      const custom = ent.customAssetId
        ? store.customAssets.find((a) => a.id === ent.customAssetId) ?? undefined
        : undefined;
      if (isBuildingEntity(ent, custom)) {
        buildingsList.push(ent);
      } else {
        propsList.push(ent);
      }
    }
    return { propsInLevel: propsList, buildingsInLevel: buildingsList };
  }, [objectsInLevel, store.customAssets]);

  const waterBodiesInLevel = useMemo(
    () =>
      (terrain.waterBodies ?? defaultWaterBodies).filter(
        (wb) => !searchQ || wb.name.toLowerCase().includes(searchQ)
      ),
    [terrain.waterBodies, defaultWaterBodies, searchQ]
  );

  const cavesInLevel = useMemo(
    () =>
      (terrain.caves ?? []).filter(
        (c, idx) => !searchQ || (c.name || `Cave ${idx + 1}`).toLowerCase().includes(searchQ)
      ),
    [terrain.caves, searchQ]
  );

  const roadsInLevel = useMemo(
    () =>
      (terrain.roads ?? []).filter(
        (r) => !searchQ || r.name.toLowerCase().includes(searchQ)
      ),
    [terrain.roads, searchQ]
  );

  const extraNonRegionLevels = useMemo(() => {
    const regions = store.resolvedWorldMap?.regions ?? [];
    return (currentProject?.levels ?? []).filter((lvl) => {
      if (regions.some((r) => r.levelId === lvl.id)) return false;
      const lvlEnv = getEnvironmentType(lvl);
      // Keep custom non-openWorld levels visible, and hide empty scratch placeholder until named
      if (
        regions.length === 0 &&
        lvlEnv === 'openWorld' &&
        lvl.entities.length === 0 &&
        (lvl.terrain?.scatter.length ?? 0) === 0
      ) {
        return false;
      }
      return true;
    });
  }, [currentProject?.levels, store.resolvedWorldMap?.regions]);

  if (!currentProject || !currentLevel) return null;

  const envType = getEnvironmentType(currentLevel);
  const isOrganicSideScroller = envType === 'sideScroller' && currentLevel?.sideScrollerConfig?.platformerStyle === 'organic';
  const cameraMode: CameraMode =
    currentLevel.cameraMode ?? (envType === 'sideScroller' ? 'sideScroll' : 'front');
  const activeTool: ViewportTool = envType !== 'openWorld' && !isOrganicSideScroller && tool === 'terrain' ? 'move' : tool;

  const triggerFxBurst = (entityId: string) =>
    setFxBurstSignal((prev) => ({ entityId, nonce: (prev?.nonce ?? 0) + 1 }));

  const handleDropFxTemplate = (templateId: string, pos: { x: number; y: number }) => {
    const tpl = allFxTemplates.find((t) => t.id === templateId);
    setDraggingFxTemplate(null);
    if (!tpl) return;
    store.addFxTemplateAtPoint(tpl, pos);
    setPlaceFxTemplateId(null);
    setTool('move');
  };

  const handleSaveEntityToFxLibrary = (ent: LevelEntity) => {
    if (ent.kind !== 'fxEmitter') return;
    const cfg = ent.fxEmitter ?? createDefaultFxEmitterConfig('fire');
    const customTpl = createCustomFxTemplate(ent.name, cfg, ent.scale);
    setCustomFxTemplates((prev) => {
      const next = [customTpl, ...prev];
      saveCustomFxTemplates(next);
      return next;
    });
    store.setShowingFxLibrary(true);
  };

  const handleDeleteCustomFxTemplate = (templateId: string) => {
    setCustomFxTemplates((prev) => {
      const next = prev.filter((t) => t.id !== templateId);
      saveCustomFxTemplates(next);
      return next;
    });
    if (placeFxTemplateId === templateId) {
      setPlaceFxTemplateId(null);
    }
  };

  const handleAddObjective = () => {
    const clean = newObjective.trim();
    if (!clean) return;
    store.updateLevel('add goal', (lvl) => ({
      ...lvl,
      objectives: [...lvl.objectives, { id: uid(), text: clean, isOptional: false }],
    }));
    setNewObjective('');
  };

  const resetActiveAdjustments = () => {
    setActiveBlockAdjustments({
      rotation: 0,
      scale: 1,
      scaleX: 1,
      scaleY: 1,
      scaleZ: 1,
      edgeWear: activeBuildMaterial === 'sandstone' ? 0.35 : 0,
    });
  };

  function captureEntityIntoActiveTool(ent: LevelEntity) {
    if (ent.buildingBlock) {
      const bb = ent.buildingBlock;
      setActiveBuildShape(bb.shape);
      setActiveBuildMaterial(bb.material);
      setActiveBlockAdjustments({
        rotation: ent.rotation ?? 0,
        scale: ent.scale ?? 1,
        scaleX: bb.scaleX ?? 1,
        scaleY: bb.scaleY ?? 1,
        scaleZ: bb.scaleZ ?? 1,
        edgeWear: bb.edgeWear ?? (bb.material === 'sandstone' ? 0.35 : 0),
        archStyle: bb.archStyle,
        windowStyle: bb.windowStyle,
        roofStyle: bb.roofStyle,
        roofMedievalTruss: bb.roofMedievalTruss,
        beamOrientation: bb.beamOrientation,
        fenceStyle: bb.fenceStyle,
        materialVariant: ent.materialVariant ? { ...ent.materialVariant } : undefined,
      });
    } else if (ent.kind === 'door') {
      const dc: DoorConfig = { ...DEFAULT_DOOR_CONFIG, ...(ent.doorConfig ?? {}) };
      setActiveBuildShape(dc.leafStyle === 'rusticWood' ? 'rusticDoor' : 'door');
      if (dc.frameMaterial) setActiveBuildMaterial(dc.frameMaterial);
      setActiveBlockAdjustments({
        rotation: ent.rotation ?? 0,
        scale: ent.scale ?? 1,
        scaleX: 1,
        scaleY: 1,
        scaleZ: 1,
        edgeWear: 0,
        doorConfig: dc,
        materialVariant: ent.materialVariant ? { ...ent.materialVariant } : undefined,
      });
    }
  }

  const toggleKeepToolAdjustments = (forced?: boolean) => {
    const next = forced !== undefined ? forced : !keepToolAdjustments;
    setKeepToolAdjustments(next);
    if (next) {
      if (currentEntity && (currentEntity.buildingBlock || currentEntity.kind === 'door')) {
        captureEntityIntoActiveTool(currentEntity);
      }
    } else {
      resetActiveAdjustments();
    }
  };

  const placeCustomAssetAtPoint = (
    assetId: string,
    pos: { x: number; y: number },
    elevationY?: number
  ) => {
    const asset = store.customAssets.find((a) => a.id === assetId);
    if (!asset) return;
    const baseKind: EntityKind =
      asset.category === 'character'
        ? 'npc'
        : asset.category === 'scenery' || asset.category === 'plant' || asset.category === 'tree'
        ? 'scenery'
        : 'prop';
    const created = store.addEntity(baseKind, asset.name, pos, asset.id);
    store.updateEntity(
      created.id,
      `configure ${asset.name}`,
      (ent) => ({
        ...ent,
        ...(elevationY !== undefined ? { elevationY } : {}),
        ...(asset.treeRecipe ? { canopyTree: JSON.parse(JSON.stringify(asset.treeRecipe)) } : {}),
        ...(asset.buildingBlock
          ? { buildingBlock: JSON.parse(JSON.stringify(asset.buildingBlock)) }
          : {}),
        ...(asset.vertexPaintStrokes?.length
          ? { vertexPaintStrokes: JSON.parse(JSON.stringify(asset.vertexPaintStrokes)) }
          : {}),
        ...(asset.mechanisms?.length
          ? {
              mechanisms: asset.mechanisms.map((m) => ({
                ...m,
                pivot: [...m.pivot] as [number, number, number],
              })),
            }
          : {}),
      }),
      false
    );
    setActivePlacementAssetId(null);
    setPlacePlatformerModuleId(null);
    setTool('move');
    store.setActiveWorldDomain('select');
  };

  const placePlatformerModuleAtPoint = (
    moduleId: PlatformerModuleId,
    pos: { x: number; y: number },
    elevationY?: number
  ) => {
    const spec = PLATFORMER_MODULE_MAP[moduleId];
    if (!spec) return;
    const ent = createPlatformerModuleEntity(moduleId, pos, { elevationY });
    store.updateLevel(`add ${spec.label}`, (lvl) => ({
      ...lvl,
      entities: [...lvl.entities, ent],
    }));
    store.setSelectedEntityID(ent.id);
    setPlacePlatformerModuleId(null);
    setTool('move');
    store.setActiveWorldDomain('select');
  };

  const applyBuildingCurvePreset = (
    preset: CurveGuidePresetId,
    nextSpan = curveSpan,
    nextBend = curveBend
  ) => {
    setCurvePickMode(preset === 'free');
    setBuildingCurve((prev) => ({
      ...prev,
      preset,
      closed: preset === 'circle',
      points: createCurvePresetPoints(preset, {
        span: nextSpan,
        bend: nextBend,
        baseY: 0.2,
      }),
    }));
  };

  const handlePickBuildingCurvePoint = ([wx, wz]: [number, number]) => {
    setBuildingCurve((prev) => ({
      ...prev,
      preset: 'free',
      closed: false,
      points: [...prev.points, [Number(wx.toFixed(2)), 0.2, Number(wz.toFixed(2))]],
    }));
  };

  const handleStampBuildingCurveBlocks = () => {
    if (buildingCurve.points.length < 2) return;
    const samples = sampleCurveTransforms(buildingCurve, Math.max(2, curveBlockCount), true);
    const isDoor = activeBuildShape === 'door' || activeBuildShape === 'rusticDoor';
    const resolvedShape: BuildingShapeId =
      activeBuildMaterial === 'sandstone'
        ? activeBuildShape === 'wallCubeHalf'
          ? 'wallCubeHalf'
          : 'wallCube'
        : isDoor
        ? 'wallCube'
        : (activeBuildShape as BuildingShapeId);
    const shapeMeta =
      BUILDING_SHAPES.find((s) => s.id === resolvedShape) ?? BUILDING_SHAPES[0];
    const rotOffset = keepToolAdjustments ? activeBlockAdjustments.rotation : 0;
    const created: LevelEntity[] = samples.map((s) => {
      const bp = levelWorldToBoard(currentLevel, s.position.x, s.position.z);
      const rot = (Math.round(s.yawDeg + rotOffset) + 360) % 360;
      if (isDoor) {
        const isRustic = activeBuildShape === 'rusticDoor';
        const doorCfg: DoorConfig = {
          ...DEFAULT_DOOR_CONFIG,
          ...(isRustic
            ? {
                frameShape: 'rectangular',
                leafStyle: 'rusticWood',
                openMode: 'hingedSide',
                frameMaterial:
                  activeBuildMaterial === 'timberPlank' ||
                  activeBuildMaterial === 'roundLogs' ||
                  activeBuildMaterial === 'weatheredSlats'
                    ? activeBuildMaterial
                    : 'timberPlank',
              }
            : { frameMaterial: activeBuildMaterial }),
          ...(keepToolAdjustments && activeBlockAdjustments.doorConfig
            ? activeBlockAdjustments.doorConfig
            : {}),
        };
        return {
          ...store.addBuildingBlockEntity(activeBuildShape, activeBuildMaterial, bp, {
            rotation: rot,
            scale: keepToolAdjustments ? activeBlockAdjustments.scale : 1,
            doorConfig: doorCfg,
          }),
        };
      }
      const isRoof = resolvedShape === 'roofAFrame' || resolvedShape === 'roofSlope';
      const isBeam =
        resolvedShape === 'beamLarge' ||
        resolvedShape === 'beamSmall' ||
        resolvedShape === 'plankTrim';
      const bbPatch: Partial<BuildingBlockConfig> = keepToolAdjustments
        ? {
            ...(activeBlockAdjustments.scaleX !== 1 ? { scaleX: activeBlockAdjustments.scaleX } : {}),
            ...(activeBlockAdjustments.scaleY !== 1 ? { scaleY: activeBlockAdjustments.scaleY } : {}),
            ...(activeBlockAdjustments.scaleZ !== 1 ? { scaleZ: activeBlockAdjustments.scaleZ } : {}),
            ...(activeBlockAdjustments.edgeWear > 0 || activeBuildMaterial === 'sandstone'
              ? { edgeWear: activeBlockAdjustments.edgeWear }
              : {}),
            ...(resolvedShape === 'archway' && activeBlockAdjustments.archStyle
              ? { archStyle: activeBlockAdjustments.archStyle }
              : {}),
            ...(resolvedShape === 'windowWall' && activeBlockAdjustments.windowStyle
              ? { windowStyle: activeBlockAdjustments.windowStyle }
              : {}),
            ...(isRoof
              ? {
                  ...(activeBlockAdjustments.roofStyle ? { roofStyle: activeBlockAdjustments.roofStyle } : {}),
                  ...(activeBlockAdjustments.roofMedievalTruss !== undefined
                    ? { roofMedievalTruss: activeBlockAdjustments.roofMedievalTruss }
                    : {}),
                }
              : {}),
            ...(resolvedShape === 'roofGable' && activeBlockAdjustments.roofMedievalTruss !== undefined
              ? { roofMedievalTruss: activeBlockAdjustments.roofMedievalTruss }
              : {}),
            ...(resolvedShape === 'fence' && activeBlockAdjustments.fenceStyle
              ? { fenceStyle: activeBlockAdjustments.fenceStyle }
              : {}),
            ...(isBeam && activeBlockAdjustments.beamOrientation
              ? { beamOrientation: activeBlockAdjustments.beamOrientation }
              : {}),
          }
        : {};
      return store.addBuildingBlockEntity(resolvedShape, activeBuildMaterial, bp, {
        rotation: rot,
        scale: keepToolAdjustments ? activeBlockAdjustments.scale : 1,
        buildingBlockPatch: bbPatch,
      });
    });
    if (created.length > 0) {
      store.setSelectedEntityID(created[0].id);
    }
    void shapeMeta;
  };

  const handleAddVistaItem = (kind: VistaPropKind, customAssetId?: string, label?: string) => {
    const defaultName =
      label ??
      (customAssetId
        ? store.customAssets.find((a) => a.id === customAssetId)?.name ?? 'Custom Landmark'
        : VistaPropKinds.find((k) => k.id === kind)?.title ?? 'Landmark');
    store.updateLevel('add vista landmark', (lvl) => {
      const existing = lvl.vistaItems ?? [];
      const nextItem: VistaPropItem = {
        id: uid(),
        kind,
        name: defaultName,
        angle: (existing.length * 53 + 28) % 360,
        distance: envType === 'castle' ? 148 : 238,
        scale: customAssetId ? 1.4 : kind === 'mountain' ? 1.15 : 1.35,
        ...(customAssetId ? { customAssetId } : {}),
      };
      return {
        ...lvl,
        vistaItems: [...existing, nextItem],
      };
    });
  };

  const selectWorldDomain = (domainId: WorldDomainId) => {
    store.setActiveWorldDomain(domainId);
    if (domainId === 'atmosphere') {
      setPlaceFxTemplateId(null);
      setPlacePlatformerModuleId(null);
      store.setSelectedEntityID(null);
      if (tool === 'terrain' || tool === 'add') setTool('move');
      setLeftPanelOpen(true);
      return;
    }
    publishGuidanceHint(null);
    if (domainId === 'select') {
      if (tool === 'terrain') setTool('move');
      setPlaceFxTemplateId(null);
      setPlacePlatformerModuleId(null);
      return;
    }
    if (domainId === 'buildings') {
      setPlaceFxTemplateId(null);
      setActivePlacementAssetId(null);
      setPlacePlatformerModuleId(null);
      setAddPaletteMode('blocks');
      setTool('add');
      store.setSelectedEntityID(null);
      return;
    }
    if (domainId === 'platformerKit') {
      setPlaceFxTemplateId(null);
      setActivePlacementAssetId(null);
      setDropPreset(null);
      setAddPaletteMode('entities');
      setTool('add');
      store.setSelectedEntityID(null);
      setPlacePlatformerModuleId((prev) => prev ?? 'shuttlePlatform');
      return;
    }
    if (domainId === 'particleFx') {
      setActivePlacementAssetId(null);
      setDropPreset(null);
      setPlacePlatformerModuleId(null);
      store.setSelectedEntityID(null);
      setTool(placeFxTemplateId ? 'add' : 'move');
      return;
    }
    setPlacePlatformerModuleId(null);
    if (envType !== 'openWorld' && !isOrganicSideScroller) {
      setTool('move');
      return;
    }
    setTool('terrain');
    if (domainId === 'mountains') {
      const mountainSet = new Set<TerrainBrush>([
        'raiseGround',
        'lowerGround',
        'smoothGround',
        'flattenGround',
        'plateauCliff',
        'weatherCracks',
        'weatherErode',
        'paintRock',
        'paintSnow',
      ]);
      if (!mountainSet.has(brush)) setBrush('raiseGround');
    } else if (domainId === 'water') {
      if (brush !== 'paintWaterLake' && brush !== 'carveRiver') setBrush('paintWaterLake');
    } else if (domainId === 'caves') {
      setBrush('carveCave');
    } else if (domainId === 'grass') {
      if (brush !== 'paintGrass' && brush !== 'paintGrassErase' && brush !== 'paintTallGrass') {
        setBrush('paintGrass');
      }
    } else if (domainId === 'dirtRoads') {
      if (
        brush !== 'paintRoad' &&
        brush !== 'paintDirt' &&
        brush !== 'paintClumpyDirt' &&
        brush !== 'paintLeaves' &&
        brush !== 'paintCobble'
      ) {
        setBrush('paintRoad');
      }
    } else if (domainId === 'flora') {
      const floraSet = new Set<TerrainBrush>([
        'scatterTree',
        'scatterRock',
        'scatterFlower',
        'scatterPlant',
        'scatterCustom',
      ]);
      if (!floraSet.has(brush)) setBrush('scatterTree');
    }
  };

  const focusEntity = (ent: LevelEntity) => {
    if (envType === 'openWorld' && store.worldEditorScope === 'worldMap') {
      store.enterWorldEditorScope(currentLevel.id);
    }
    store.setSelectedEntityID(ent.id);
    store.setActiveWorldDomain('select');
    if (tool === 'terrain' || tool === 'add') setTool('move');
    const [wx, wz] = levelBoardToWorld(currentLevel, ent.position);
    const wy = sampleTerrainHeight(terrain, wx, wz) + (ent.elevationY ?? 0);
    store.focusCameraOnWorldPoint({
      id: ent.id,
      x: wx,
      y: wy + 1.1,
      z: wz,
      distance: isCharacterEntityKind(ent.kind) ? 10 : 15,
    });
  };

  const focusHeroStart = (activatePlaceMode = false) => {
    if (envType === 'openWorld' && store.worldEditorScope === 'worldMap') {
      store.enterWorldEditorScope(currentLevel.id);
    }
    store.setSelectedEntityID(HERO_START_ENTITY_ID);
    store.setActiveWorldDomain('select');
    if (activatePlaceMode) {
      setPlaceFxTemplateId(null);
      setActivePlacementAssetId(null);
      setAddPaletteMode('entities');
      setDropCustomAssetId('');
      setDropPreset('heroStart');
      setTool('add');
      return;
    }
    setDropPreset(null);
    if (tool === 'terrain' || tool === 'add') setTool('move');
    const heroBp =
      store.playFromPoint ??
      currentLevel.startPoint ??
      (envType === 'sideScroller' ? { x: 0.1, y: 0.5 } : { x: 0.14, y: 0.8 });
    const [wx, wz] = levelBoardToWorld(currentLevel, heroBp);
    const wy = sampleTerrainHeight(terrain, wx, wz);
    store.focusCameraOnWorldPoint({
      id: HERO_START_ENTITY_ID,
      x: wx,
      y: wy + 1.1,
      z: wz,
      distance: 10,
    });
  };

  const showHeroInContents =
    !searchQ ||
    currentProject.heroName.toLowerCase().includes(searchQ) ||
    'hero'.includes(searchQ) ||
    'player'.includes(searchQ) ||
    'start'.includes(searchQ);

  const isWorldMapScope = envType === 'openWorld' && store.worldEditorScope === 'worldMap';
  const wm = store.resolvedWorldMap;
  const wmRegions = wm?.regions ?? [];
  const activeRegion = wmRegions.find((r) => r.levelId === currentLevel.id) ?? null;

  return (
    <div className="h-full min-h-0 flex flex-col lg:flex-row overflow-y-auto lg:overflow-hidden maker-scroll">
      {/* Left sidebar: Contextual AI Creator OR Focused Creation & Land Elements Panel */}
      {aiPanelState.isOpen ? (
        <aside className={`w-full lg:w-[296px] xl:w-[320px] shrink-0 lg:h-full lg:min-h-0 lg:my-2.5 lg:ml-2.5 lg:h-[calc(100%-1.25rem)] rounded-2xl overflow-hidden flex flex-col ${EMBOSSED_PANEL_CLASS}`}>
          <ContextualAiPanel
            store={store}
            initialContext={aiPanelState.preferredContext}
            embedded
            onClose={() => setContextualAiPanelOpen(false)}
          />
        </aside>
      ) : (
        leftPanelVisible && (
          <WorldLeftCreationPanel
            store={store}
            envType={envType}
            isWorldMapScope={isWorldMapScope}
            worldMapSelectMode={worldMapSelectMode}
            onWorldMapSelectModeChange={setWorldMapSelectMode}
            activeTool={activeTool}
            setTool={setTool}
            brushRadius={brushRadius}
            setBrushRadius={setBrushRadius}
            activeTab={leftActiveTab}
            setActiveTab={setLeftActiveTab}
            propsSubTab={leftPropsSubTab}
            setPropsSubTab={setLeftPropsSubTab}
            onSelectDomain={(domainId) => selectWorldDomain(domainId)}
            atmosphereSection={atmosphereSection}
            onSelectAtmosphereSection={setAtmosphereSection}
            onOpenLandSettings={() => {
              setLeftActiveTab('props');
              setLeftPropsSubTab('scene');
              setShowLevelSettings(true);
            }}
            onCollapsePanel={() => setLeftPanelOpen(false)}
            activePlacementAssetId={activePlacementAssetId}
            onFocusPlacedEntity={focusEntity}
            onSelectPlacementAsset={(assetId) => {
              if (isWorldMapScope) {
                const targetRegion = wmRegions[0] ?? store.addWorldLandRegion('Land 1');
                if (targetRegion) {
                  store.enterWorldEditorScope(targetRegion.levelId);
                }
              }
              setActivePlacementAssetId(assetId);
              setPlaceFxTemplateId(null);
              setPlacePlatformerModuleId(null);
              setAddPaletteMode('entities');
              setDropCustomAssetId(assetId);
              setTool('add');
              store.setActiveWorldDomain('select');
            }}
            placePlatformerModuleId={placePlatformerModuleId}
            onSelectPlacePlatformerModule={(spec) => {
              if (spec) {
                setPlaceFxTemplateId(null);
                setActivePlacementAssetId(null);
                setDropPreset(null);
                setAddPaletteMode('entities');
                setPlacePlatformerModuleId(spec.id);
                setTool('add');
              } else {
                setPlacePlatformerModuleId(null);
                setTool('move');
              }
            }}
            onQuickPlacePlatformerModule={(spec) => {
              const bx =
                envType === 'sideScroller'
                  ? 0.35 + Math.random() * 0.3
                  : 0.44 + Math.random() * 0.12;
              const bz = envType === 'sideScroller' ? 0.5 : 0.44 + Math.random() * 0.12;
              placePlatformerModuleAtPoint(spec.id, { x: bx, y: bz });
            }}
            renderSceneContents={() => (
              <>
                {/* Search Contents */}
                <div className="relative">
                  <Search
                    size={13}
                    className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#3C5C47] dark:text-[#9CB0A3] pointer-events-none"
                  />
            <input
              type="text"
              value={contentsSearch}
              onChange={(e) => setContentsSearch(e.target.value)}
              placeholder="Search characters, objects, buildings…"
              className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-[#D1E2CE] dark:bg-[#0F1C14] text-xs font-medium text-[#17281E] dark:text-[#EFE9DB] placeholder:text-[#557761] dark:placeholder:text-[#789681] border-2 border-[#365B43] focus:outline-none focus:border-[#F3C454]"
            />
          </div>

          {/* Grouped Scene Contents */}
          <div className="space-y-3">
            {(showHeroInContents || actorsInLevel.length > 0 || unplacedCharacterAssets.length > 0) && (
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[10px] font-extrabold uppercase tracking-wider text-[#3C5C47] dark:text-[#9CB0A3] px-1">
                  <span>Cast &amp; NPCs</span>
                  <span className="tabular-nums">
                    {(currentLevel.hasStart && showHeroInContents ? 1 : 0) + actorsInLevel.length} placed
                  </span>
                </div>
                <div className="space-y-1">
                  {showHeroInContents && (() => {
                    const heroSelected = store.selectedEntityID === HERO_START_ENTITY_ID;
                    const placingHeroNow = activeTool === 'add' && dropPreset === 'heroStart';
                    const heroPlaced = currentLevel.hasStart;
                    return (
                      <div
                        draggable
                        onDragStart={(e) => {
                          e.dataTransfer.setData(MAKER_HERO_DRAG_MIME, HERO_START_ENTITY_ID);
                          e.dataTransfer.setData('text/plain', currentProject.heroName);
                          e.dataTransfer.effectAllowed = 'copy';
                        }}
                        className={`w-full flex items-center gap-1.5 px-2 py-1.5 rounded-xl text-xs font-semibold border-2 transition-colors cursor-grab active:cursor-grabbing ${
                          heroSelected || placingHeroNow
                            ? 'bg-[#F3C454]/20 border-[#F3C454] text-[#8B5E00] dark:text-[#F3C454]'
                            : heroPlaced
                            ? 'bg-[#2BB673]/12 border-[#2BB673]/40 text-[#17281E] dark:text-[#EFE9DB] hover:bg-[#2BB673]/20'
                            : 'bg-[#D1E2CE] dark:bg-[#1B2F23] border-[#365B43] text-[#3C5C47] dark:text-[#A4BFA9] hover:border-[#F3C454]/60'
                        }`}
                        title={
                          heroPlaced
                            ? `Click to magnify map to ${currentProject.heroName}, or drag to reposition`
                            : `Drag ${currentProject.heroName} onto the map to place`
                        }
                      >
                        <button
                          type="button"
                          onClick={() => focusHeroStart(!heroPlaced)}
                          className="flex items-center gap-2 flex-1 min-w-0 text-left"
                        >
                          <CharacterShapeIcon isHero size={22} />
                          <span className="truncate flex-1">{currentProject.heroName}</span>
                          <span
                            className={`text-[10px] font-bold shrink-0 ${
                              heroPlaced ? 'text-[#2BB673] dark:text-[#6EE7B7]' : 'text-[#557761] dark:text-[#789681]'
                            }`}
                          >
                            {heroPlaced ? 'On map' : 'Unplaced'}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => focusHeroStart(!placingHeroNow)}
                          title="Click on the 3D/2D map to place Hero"
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10px] font-extrabold transition-colors shrink-0 border ${
                            placingHeroNow
                              ? 'bg-[#F3C454] border-[#2F503B] text-[#171C18]'
                              : 'bg-[#F3C454]/20 border-[#F3C454]/50 text-[#8B5E00] dark:text-[#F3C454] hover:bg-[#F3C454] hover:text-[#171C18]'
                          }`}
                        >
                          <MapPin size={10} />
                          <span>{placingHeroNow ? 'Placing…' : 'Place'}</span>
                        </button>
                      </div>
                    );
                  })()}
                  {actorsInLevel.map((ent) => {
                    const active = ent.id === store.selectedEntityID;
                    const markerKey = getEntityMarkerKey(ent);
                    return (
                      <button
                        key={ent.id}
                        type="button"
                        draggable={Boolean(ent.customAssetId)}
                        onDragStart={(e) => {
                          if (!ent.customAssetId) return;
                          e.dataTransfer.setData(MAKER_ASSET_DRAG_MIME, ent.customAssetId);
                          e.dataTransfer.setData('text/plain', ent.name);
                          e.dataTransfer.effectAllowed = 'copy';
                        }}
                        onClick={() => focusEntity(ent)}
                        title={`Click to magnify map to ${ent.name}`}
                        className={`w-full flex items-center gap-2 px-2 py-1.5 rounded-xl text-left text-xs font-semibold border-2 transition-colors ${
                          active
                            ? 'bg-[#F3C454]/20 border-[#F3C454] text-[#8B5E00] dark:text-[#F3C454]'
                            : 'bg-[#2BB673]/12 border-[#2BB673]/40 text-[#17281E] dark:text-[#EFE9DB] hover:bg-[#2BB673]/20'
                        }`}
                      >
                        <CharacterShapeIcon
                          seedId={markerKey}
                          orderedIds={orderedCharacterIds}
                          size={22}
                        />
                        <span className="truncate flex-1">{ent.name}</span>
                        <span className="text-[10px] text-[#15803D] dark:text-[#6EE7B7] font-bold shrink-0">
                          {ent.isBuddy ? 'Buddy · On map' : `${EntityKindMeta[ent.kind].title} · On map`}
                        </span>
                      </button>
                    );
                  })}
                  {unplacedCharacterAssets.map((asset) => {
                    const armed = activePlacementAssetId === asset.id;
                    return (
                      <button
                        key={asset.id}
                        type="button"
                        draggable
                        onDragStart={(e) => {
                          e.dataTransfer.setData(MAKER_ASSET_DRAG_MIME, asset.id);
                          e.dataTransfer.setData('text/plain', asset.name);
                          e.dataTransfer.effectAllowed = 'copy';
                        }}
                        onClick={() => {
                          if (isWorldMapScope) {
                            const targetRegion = wmRegions[0] ?? store.addWorldLandRegion('Land 1');
                            if (targetRegion) {
                              store.enterWorldEditorScope(targetRegion.levelId);
                            }
                          }
                          setActivePlacementAssetId(asset.id);
                          setPlaceFxTemplateId(null);
                          setPlacePlatformerModuleId(null);
                          setAddPaletteMode('entities');
                          setDropCustomAssetId(asset.id);
                          setTool('add');
                          store.setActiveWorldDomain('select');
                        }}
                        title={`Drag ${asset.name} onto the map, or click to arm placement`}
                        className={`w-full flex items-center gap-2 px-2 py-1.5 rounded-xl text-left text-xs font-semibold border-2 transition-colors cursor-grab active:cursor-grabbing ${
                          armed
                            ? 'bg-[#2BB673]/20 border-[#2BB673] text-[#17281E] dark:text-[#EFE9DB]'
                            : 'bg-[#D1E2CE] dark:bg-[#1B2F23] border-[#365B43] text-[#3C5C47] dark:text-[#A4BFA9] hover:border-[#F3C454]/60'
                        }`}
                      >
                        <CharacterShapeIcon
                          seedId={asset.id}
                          orderedIds={orderedCharacterIds}
                          size={22}
                        />
                        <span className="truncate flex-1">{asset.name}</span>
                        <span className="text-[10px] text-[#557761] dark:text-[#789681] shrink-0">
                          {armed ? 'Click map' : 'Unplaced'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {propsInLevel.length > 0 && (
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[10px] font-extrabold uppercase tracking-wider text-[#3C5C47] dark:text-[#9CB0A3] px-1">
                  <span>Objects &amp; Props</span>
                  <span className="tabular-nums">{propsInLevel.length}</span>
                </div>
                <div className="space-y-1 max-h-44 overflow-y-auto maker-scroll">
                  {propsInLevel.map((ent) => {
                    const active = ent.id === store.selectedEntityID;
                    return (
                      <button
                        key={ent.id}
                        type="button"
                        onClick={() => focusEntity(ent)}
                        className={`w-full flex items-center gap-2 px-2 py-1.5 rounded-xl text-left text-xs font-semibold border-2 transition-colors ${
                          active
                            ? 'bg-[#F3C454]/20 border-[#F3C454] text-[#8B5E00] dark:text-[#F3C454]'
                            : 'bg-[#F3C454]/10 border-[#365B43] text-[#17281E] dark:text-[#EFE9DB] hover:bg-[#F3C454]/18'
                        }`}
                      >
                        <PropChairIcon size={22} />
                        <span className="truncate flex-1">{ent.name}</span>
                        <span className="text-[10px] text-[#8B5E00] dark:text-[#F3C454] font-bold shrink-0">
                          On map
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {buildingsInLevel.length > 0 && (
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[10px] font-extrabold uppercase tracking-wider text-[#3C5C47] dark:text-[#9CB0A3] px-1">
                  <span>Buildings</span>
                  <span className="tabular-nums">{buildingsInLevel.length}</span>
                </div>
                <div className="space-y-1 max-h-44 overflow-y-auto maker-scroll">
                  {buildingsInLevel.map((ent) => {
                    const active = ent.id === store.selectedEntityID;
                    return (
                      <button
                        key={ent.id}
                        type="button"
                        onClick={() => focusEntity(ent)}
                        className={`w-full flex items-center gap-2 px-2 py-1.5 rounded-xl text-left text-xs font-semibold border-2 transition-colors ${
                          active
                            ? 'bg-[#F3C454]/20 border-[#F3C454] text-[#8B5E00] dark:text-[#F3C454]'
                            : 'bg-[#D1E2CE] dark:bg-[#1B2F23] border-[#365B43] text-[#17281E] dark:text-[#EFE9DB] hover:bg-[#E4EFE2] dark:hover:bg-[#243C2E]'
                        }`}
                      >
                        <BuildingHouseIcon size={22} />
                        <span className="truncate flex-1">{ent.name}</span>
                        <span className="text-[10px] text-[#3C5C47] dark:text-[#A4BFA9] font-bold shrink-0">
                          On map
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Collapsible Level Essentials & Rules */}
          <div className="rounded-2xl border-2 border-[#365B43] bg-[#D1E2CE] dark:bg-[#0F1C14] overflow-hidden">
            <button
              type="button"
              onClick={() => setShowLevelSettings((v) => !v)}
              className="w-full px-3 py-2.5 flex items-center justify-between text-xs font-extrabold text-[#17281E] dark:text-[#EFE9DB] hover:bg-[#E4EFE2] dark:hover:bg-[#1B2F23]"
            >
              <span className="flex items-center gap-1.5">
                <SlidersHorizontal size={13} className="text-[#D97706] dark:text-[#F3C454]" />
                <span>Level Settings &amp; Rules</span>
              </span>
              {showLevelSettings ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
            </button>

            {showLevelSettings && (
              <div className="p-3 pt-1.5 space-y-3.5 border-t border-[#365B43]/60">
                {/* Level name */}
                <div className="space-y-1">
                  <FieldLabel text="Level name" />
                  <input
                    type="text"
                    value={currentLevel.name}
                    onChange={(e) =>
                      store.updateLevel(
                        'rename level',
                        (lvl) => ({ ...lvl, name: e.target.value }),
                        false
                      )
                    }
                    className="w-full px-2.5 py-1.5 rounded-xl bg-[#E6F0E4] dark:bg-[#1B2F23] border-2 border-[#365B43] text-[#17281E] dark:text-[#EFE9DB] text-xs font-semibold focus:outline-none focus:border-[#F3C454]"
                  />
                </div>

                {/* Scene Environment */}
                <div className="space-y-1">
                  <FieldLabel text="Scene environment" />
                  <div className="grid grid-cols-2 gap-1">
                    {EnvironmentTypes.map((et) => {
                      const active = envType === et.id;
                      return (
                        <button
                          key={et.id}
                          type="button"
                          title={et.blurb}
                          onClick={() => {
                            const nextEnv = et.id as EnvironmentType;
                            if (nextEnv !== 'openWorld' && tool === 'terrain') {
                              setTool('move');
                              store.setActiveWorldDomain('select');
                            }
                            store.updateLevel('change scene environment', (lvl) => {
                              const nextCam: CameraMode =
                                nextEnv === 'sideScroller'
                                  ? 'sideScroll'
                                  : lvl.cameraMode === 'sideScroll' || !lvl.cameraMode
                                  ? 'front'
                                  : lvl.cameraMode;
                              const nextSky =
                                nextEnv === 'dungeon'
                                  ? 'cave'
                                  : nextEnv === 'scifi'
                                  ? 'night'
                                  : lvl.sky === 'cave'
                                  ? 'sunny'
                                  : lvl.sky;
                              return {
                                ...lvl,
                                environmentType: nextEnv,
                                cameraMode: nextCam,
                                sky: nextSky,
                                sideScrollerConfig:
                                  nextEnv === 'sideScroller' && !lvl.sideScrollerConfig
                                    ? createSideScrollerPresetConfig('flat2D', 'sunnyCliffs')
                                    : lvl.sideScrollerConfig,
                              };
                            });
                          }}
                          className={`px-2 py-1.5 rounded-xl text-[10px] font-bold border-2 text-left transition-colors ${
                            active
                              ? 'border-[#2F503B] bg-[#F3C454] text-[#171C18]'
                              : 'border-[#365B43] bg-[#E6F0E4] dark:bg-[#1B2F23] text-[#3C5C47] dark:text-[#A4BFA9]'
                          }`}
                        >
                          {et.title}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Water Behavior */}
                {envType === 'openWorld' && (
                  <div className="space-y-1">
                    <FieldLabel text="Water behavior" />
                    <div className="grid grid-cols-2 gap-1">
                      <button
                        type="button"
                        onClick={() =>
                          store.updateLevel('enable auto swim', (lvl) => ({ ...lvl, canSwim: true }))
                        }
                        className={`px-2 py-1.5 rounded-xl text-[10px] font-bold border-2 ${
                          currentLevel.canSwim !== false
                            ? 'border-[#38BDF8] bg-[#38BDF8]/15 text-[#0284C7] dark:text-[#38BDF8]'
                            : 'border-[#365B43] bg-[#E6F0E4] dark:bg-[#1B2F23] text-[#3C5C47] dark:text-[#A4BFA9]'
                        }`}
                      >
                        Auto-swim
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          store.updateLevel('disable auto swim', (lvl) => ({ ...lvl, canSwim: false }))
                        }
                        className={`px-2 py-1.5 rounded-xl text-[10px] font-bold border-2 ${
                          currentLevel.canSwim === false
                            ? 'border-[#F3C454] bg-[#F3C454]/20 text-[#8B5E00] dark:text-[#F3C454]'
                            : 'border-[#365B43] bg-[#E6F0E4] dark:bg-[#1B2F23] text-[#3C5C47] dark:text-[#A4BFA9]'
                        }`}
                      >
                        Splash respawn
                      </button>
                    </div>
                  </div>
                )}

                {/* Platformer Style & Multi-Layer Controls */}
                {envType === 'sideScroller' && (() => {
                  const sCfg = getSideScrollerConfig(currentLevel);
                  const updateSideCfg = (
                    label: string,
                    updater: (prevCfg: typeof sCfg) => typeof sCfg
                  ) => {
                    store.updateLevel(label, (lvl) => ({
                      ...lvl,
                      sideScrollerConfig: updater(getSideScrollerConfig(lvl)),
                    }));
                  };
                  return (
                    <div className="p-2.5 rounded-xl bg-[#E6F0E4] dark:bg-[#1B2F23] space-y-2.5 border-2 border-[#2BB673]/50">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-extrabold text-[#15803D] dark:text-[#6EE7B7]">
                          Platformer Layers &amp; Style
                        </span>
                        <span className="text-[10px] font-bold text-[#3C5C47] dark:text-[#A4BFA9]">
                          {sCfg.segments.length} plats · {sCfg.vines.length} climbs · {sCfg.secretRooms.length} rooms
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-1.5">
                        <div className="space-y-0.5">
                          <FieldLabel text="Layout Style" />
                          <select
                            value={sCfg.layoutStyle}
                            onChange={(e) => {
                              const nextLayout = e.target.value as SideScrollerLayoutStyle;
                              const nextPreset = createSideScrollerPresetConfig(nextLayout, sCfg.theme);
                              updateSideCfg('apply platformer layout', () => nextPreset);
                            }}
                            className="w-full px-2 py-1 rounded-lg bg-[#D1E2CE] dark:bg-[#0F1C14] border border-[#365B43] text-[#17281E] dark:text-[#EFE9DB] text-[10px] font-bold"
                          >
                            <option value="flat2D" className="bg-white dark:bg-[#15251B]">Flat 2D Run</option>
                            <option value="verticalClimber" className="bg-white dark:bg-[#15251B]">Vertical Tower (DK)</option>
                            <option value="layeredJungle" className="bg-white dark:bg-[#15251B]">Layered Jungle (DKC)</option>
                            <option value="underwater" className="bg-white dark:bg-[#15251B]">Underwater Coral</option>
                            <option value="skyTemple" className="bg-white dark:bg-[#15251B]">Sky Temple</option>
                            <option value="cavern" className="bg-white dark:bg-[#15251B]">Crystal Cavern</option>
                          </select>
                        </div>
                        <div className="space-y-0.5">
                          <FieldLabel text="World Theme" />
                          <select
                            value={sCfg.theme}
                            onChange={(e) => {
                              const nextTheme = e.target.value as SideScrollerThemeId;
                              const nextLayers = getSideScrollerThemeLayers(nextTheme);
                              updateSideCfg('change platformer theme', (prevCfg) => ({
                                ...prevCfg,
                                theme: nextTheme,
                                swimPhysics: nextTheme === 'underwaterCoral' || prevCfg.layoutStyle === 'underwater',
                                gravityScale: nextTheme === 'underwaterCoral' ? 0.48 : prevCfg.gravityScale ?? 1,
                                layers: nextLayers,
                              }));
                            }}
                            className="w-full px-2 py-1 rounded-lg bg-[#D1E2CE] dark:bg-[#0F1C14] border border-[#365B43] text-[#17281E] dark:text-[#EFE9DB] text-[10px] font-bold"
                          >
                            <option value="sunnyCliffs" className="bg-white dark:bg-[#15251B]">Sunny Cliffs</option>
                            <option value="jungleCanopy" className="bg-white dark:bg-[#15251B]">Jungle Canopy</option>
                            <option value="underwaterCoral" className="bg-white dark:bg-[#15251B]">Coral Reef</option>
                            <option value="volcanicForge" className="bg-white dark:bg-[#15251B]">Volcanic Forge</option>
                            <option value="crystalCavern" className="bg-white dark:bg-[#15251B]">Crystal Cavern</option>
                            <option value="skyTemple" className="bg-white dark:bg-[#15251B]">Sky Temple</option>
                          </select>
                        </div>
                      </div>

                      {/* Layer Colors */}
                      <div className="space-y-1">
                        <FieldLabel text="Parallax &amp; Lane Colors" />
                        <div className="grid grid-cols-5 gap-1">
                          {(
                            [
                              ['Hero', 'heroLaneColor'],
                              ['Trim', 'heroTrimColor'],
                              ['Front', 'foregroundColor'],
                              ['Mid', 'midgroundColor'],
                              ['Far', 'farColor'],
                            ] as const
                          ).map(([label, key]) => (
                            <label
                              key={key}
                              className="flex flex-col items-center gap-0.5 text-[9px] font-bold text-[#3C5C47] dark:text-[#A4BFA9]"
                            >
                              <span>{label}</span>
                              <input
                                type="color"
                                value={sCfg.layers[key]}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  updateSideCfg(`tint ${label} layer`, (prevCfg) => ({
                                    ...prevCfg,
                                    layers: { ...prevCfg.layers, [key]: val },
                                  }));
                                }}
                                className="w-full h-5 rounded cursor-pointer border-0 bg-transparent p-0"
                              />
                            </label>
                          ))}
                        </div>
                      </div>

                      {/* Liquid & Physics */}
                      <div className="grid grid-cols-3 gap-1.5 items-end">
                        <div className="space-y-0.5">
                          <FieldLabel text="Hazard Liquid" />
                          <select
                            value={sCfg.layers.liquidType}
                            onChange={(e) => {
                              const nextLiq = e.target.value as 'water' | 'lava' | 'mist' | 'none';
                              updateSideCfg('change liquid layer', (prevCfg) => ({
                                ...prevCfg,
                                layers: {
                                  ...prevCfg.layers,
                                  liquidType: nextLiq,
                                  liquidColor:
                                    nextLiq === 'lava'
                                      ? '#EF4444'
                                      : nextLiq === 'water'
                                      ? '#0EA5E9'
                                      : prevCfg.layers.liquidColor,
                                },
                              }));
                            }}
                            className="w-full px-1.5 py-1 rounded-lg bg-[#D1E2CE] dark:bg-[#0F1C14] border border-[#365B43] text-[#17281E] dark:text-[#EFE9DB] text-[10px] font-bold"
                          >
                            <option value="water" className="bg-white dark:bg-[#15251B]">Water</option>
                            <option value="lava" className="bg-white dark:bg-[#15251B]">Lava</option>
                            <option value="mist" className="bg-white dark:bg-[#15251B]">Mist</option>
                            <option value="none" className="bg-white dark:bg-[#15251B]">None</option>
                          </select>
                        </div>
                        <label className="flex flex-col gap-0.5 text-[10px] font-bold text-[#3C5C47] dark:text-[#A4BFA9]">
                          <span>Liquid Tint</span>
                          <input
                            type="color"
                            value={sCfg.layers.liquidColor}
                            onChange={(e) => {
                              const val = e.target.value;
                              updateSideCfg('tint liquid', (prevCfg) => ({
                                ...prevCfg,
                                layers: { ...prevCfg.layers, liquidColor: val },
                              }));
                            }}
                            className="w-full h-6 rounded cursor-pointer border-0 bg-transparent p-0"
                          />
                        </label>
                        <button
                          type="button"
                          onClick={() =>
                            updateSideCfg('toggle swim physics', (prevCfg) => ({
                              ...prevCfg,
                              swimPhysics: !prevCfg.swimPhysics,
                              gravityScale: !prevCfg.swimPhysics ? 0.48 : 1.0,
                            }))
                          }
                          className={`px-2 py-1 rounded-lg text-[10px] font-extrabold border-2 ${
                            sCfg.swimPhysics
                              ? 'border-[#38BDF8] bg-[#38BDF8]/15 text-[#0284C7] dark:text-[#38BDF8]'
                              : 'border-[#365B43] bg-[#D1E2CE] dark:bg-[#0F1C14] text-[#3C5C47] dark:text-[#A4BFA9]'
                          }`}
                        >
                          {sCfg.swimPhysics ? 'Swim ON' : 'Land Grav'}
                        </button>
                      </div>

                      {/* Quick Layer Builders */}
                      <div className="grid grid-cols-2 gap-1.5 pt-0.5">
                        <button
                          type="button"
                          onClick={() =>
                            updateSideCfg('add climbable vine or ladder', (prevCfg) => ({
                              ...prevCfg,
                              vines: [
                                ...prevCfg.vines,
                                {
                                  id: uid(),
                                  kind:
                                    prevCfg.layoutStyle === 'verticalClimber'
                                      ? 'ladder'
                                      : prevCfg.swimPhysics
                                      ? 'bubbleStream'
                                      : 'vine',
                                  x: Math.round((prevCfg.vines.length * 9 - 14) * 10) / 10,
                                  bottomY: 0,
                                  topY: 7,
                                },
                              ],
                            }))
                          }
                          className="px-2 py-1 rounded-lg bg-[#2BB673]/20 hover:bg-[#2BB673]/30 border border-[#2BB673]/40 text-[#15803D] dark:text-[#6EE7B7] text-[10px] font-extrabold inline-flex items-center justify-center gap-1"
                        >
                          <Plus size={11} />
                          <span>Add Vine / Ladder</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            updateSideCfg('add secret bonus room', (prevCfg) => ({
                              ...prevCfg,
                              secretRooms: [
                                ...prevCfg.secretRooms,
                                {
                                  id: uid(),
                                  name: `Bonus Vault ${prevCfg.secretRooms.length + 1}`,
                                  entranceX: 12 + prevCfg.secretRooms.length * 8,
                                  entranceY: 0,
                                  roomCenterX: -12 + prevCfg.secretRooms.length * 16,
                                  roomCenterY: -16,
                                  width: 14,
                                  height: 6.5,
                                  floorColor: prevCfg.layers.heroLaneColor,
                                  wallColor: prevCfg.layers.midgroundColor,
                                  accentColor: prevCfg.layers.heroTrimColor,
                                },
                              ],
                            }))
                          }
                          className="px-2 py-1 rounded-lg bg-[#F3C454]/20 hover:bg-[#F3C454]/30 border border-[#F3C454]/50 text-[#8B5E00] dark:text-[#F3C454] text-[10px] font-extrabold inline-flex items-center justify-center gap-1"
                        >
                          <Plus size={11} />
                          <span>Add Secret Room</span>
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => selectWorldDomain('platformerKit')}
                        className="w-full px-2.5 py-1.5 rounded-lg bg-[#20B46A] hover:bg-[#199958] text-white text-[10px] font-extrabold inline-flex items-center justify-center gap-1.5 transition-colors"
                      >
                        <Gamepad2 size={12} />
                        <span>Open Modular Platformer Kit &amp; Movement Tuning</span>
                      </button>
                    </div>
                  );
                })()}

                {/* Camera & Music */}
                <div className="grid grid-cols-2 gap-1.5">
                  <div className="space-y-1">
                    <FieldLabel text="Camera feel" />
                    <select
                      value={cameraMode}
                      onChange={(e) =>
                        store.updateLevel('change camera mode', (lvl) => ({
                          ...lvl,
                          cameraMode: e.target.value as CameraMode,
                        }))
                      }
                      className="w-full px-2 py-1.5 rounded-xl bg-[#E6F0E4] dark:bg-[#1B2F23] border-2 border-[#365B43] text-[#17281E] dark:text-[#EFE9DB] text-[11px] font-semibold"
                    >
                      {CameraModes.map((cm) => (
                        <option key={cm.id} value={cm.id} className="bg-white dark:bg-[#15251B]">
                          {cm.title}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-1">
                      <FieldLabel text="Music & Audio" />
                      <button
                        type="button"
                        onClick={() => store.setSelectedTab('audio')}
                        className="inline-flex items-center gap-1 text-[10px] font-extrabold text-[#D97706] dark:text-[#F3C454] hover:underline whitespace-nowrap"
                      >
                        <Music size={10} />
                        <span>Studio</span>
                      </button>
                    </div>
                    <select
                      value={currentLevel.audio.mood}
                      onChange={(e) =>
                        store.updateLevel('change music', (lvl) => ({
                          ...lvl,
                          audio: { ...lvl.audio, mood: e.target.value as typeof lvl.audio.mood },
                        }))
                      }
                      className="w-full px-2 py-1.5 rounded-xl bg-[#E6F0E4] dark:bg-[#1B2F23] border-2 border-[#365B43] text-[#17281E] dark:text-[#EFE9DB] text-[11px] font-semibold"
                    >
                      {MusicMoodOptions.map((m) => (
                        <option key={m.id} value={m.id} className="bg-white dark:bg-[#15251B]">
                          {currentLevel.audio.musicTrackId ? `Fallback: ${m.title}` : m.title}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Win Condition */}
                <div className="space-y-1">
                  <FieldLabel text="How to beat this level" />
                  <select
                    value={currentLevel.completeCondition}
                    onChange={(e) =>
                      store.updateLevel('change win condition', (lvl) => ({
                        ...lvl,
                        completeCondition: e.target.value as typeof lvl.completeCondition,
                      }))
                    }
                    className="w-full px-2.5 py-1.5 rounded-xl bg-[#E6F0E4] dark:bg-[#1B2F23] border-2 border-[#365B43] text-[#17281E] dark:text-[#EFE9DB] text-[11px] font-semibold"
                  >
                    {CompleteConditions.map((c) => (
                      <option key={c.id} value={c.id} className="bg-white dark:bg-[#15251B]">
                        {c.title}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Gameplay Mode + Driving + Roguelike + Dungeon + Duckling + Storybook */}
                <div className="p-2.5 rounded-xl bg-[#E6F0E4] dark:bg-[#1B2F23] border-2 border-[#365B43] space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <FieldLabel text="Gameplay Mode" />
                    <select
                      value={currentLevel.gameplayMode ?? 'adventure'}
                      onChange={(e) => {
                        const mode = e.target.value as GameplayMode;
                        store.updateLevel('change gameplay mode', (lvl) => ({
                          ...lvl,
                          gameplayMode: mode,
                          drivingConfig:
                            mode === 'driving'
                              ? lvl.drivingConfig ?? {
                                  carId: 'trailBuggy',
                                  physicsId: 'arcadeDrift',
                                  driverId: 'stunt',
                                  cameraView: 'closeChase',
                                }
                              : lvl.drivingConfig,
                          roguelikeConfig:
                            mode === 'roguelike'
                              ? lvl.roguelikeConfig ?? { ...DEFAULT_ROGUELIKE_CONFIG }
                              : lvl.roguelikeConfig,
                          rpgConfig:
                            mode === 'rpg'
                              ? lvl.rpgConfig ?? {
                                  scenario: 'medievalVillage',
                                  lootMode: 'both',
                                  pathStyle: 'weatheredStone',
                                  isInterior: false,
                                  volumetricLanterns: true,
                                  cameraZoom: 25,
                                }
                              : lvl.rpgConfig,
                          cameraMode:
                            mode === 'roguelike' || mode === 'rpg'
                              ? 'isometric'
                              : lvl.cameraMode,
                        }));
                      }}
                      className="px-2 py-1 rounded-lg bg-[#D1E2CE] dark:bg-[#0F1C14] border border-[#365B43] text-[#17281E] dark:text-[#EFE9DB] text-[11px] font-bold"
                    >
                      <option value="adventure" className="bg-white dark:bg-[#15251B]">Adventure</option>
                      <option value="rpg" className="bg-white dark:bg-[#15251B]">Isometric RPG</option>
                      <option value="buddies" className="bg-white dark:bg-[#15251B]">Buddies Quest</option>
                      <option value="driving" className="bg-white dark:bg-[#15251B]">Forest Driving</option>
                      <option value="roguelike" className="bg-white dark:bg-[#15251B]">Roguelike Run</option>
                    </select>
                  </div>

                  {currentLevel.gameplayMode === 'rpg' && (
                    <div className="space-y-2 pt-2 border-t border-[#365B43]/50">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-extrabold text-[#D97706] dark:text-[#F3C454]">
                          Isometric RPG Diorama & Loot
                        </span>
                        <span className="text-[10px] font-bold text-[#3C5C47] dark:text-[#A4BFA9]">
                          Sword · Bow · Magic
                        </span>
                      </div>
                      <div className="grid grid-cols-2 gap-1.5">
                        <select
                          value={currentLevel.rpgConfig?.scenario ?? 'medievalVillage'}
                          onChange={(e) => {
                            const scenario = e.target.value as RpgScenarioId;
                            const isInterior = scenario.startsWith('interior');
                            store.updateLevel('change RPG scenario', (lvl) => ({
                              ...lvl,
                              cameraMode: 'isometric',
                              biome:
                                scenario === 'jungleRuins'
                                  ? 'swamp'
                                  : scenario === 'stoneTemple' || scenario === 'interiorCave'
                                    ? 'cave'
                                    : scenario === 'coastalVillage'
                                      ? 'island'
                                      : 'forest',
                              rpgConfig: {
                                scenario,
                                lootMode: lvl.rpgConfig?.lootMode ?? 'both',
                                pathStyle: lvl.rpgConfig?.pathStyle ?? 'weatheredStone',
                                isInterior,
                                volumetricLanterns: true,
                                cameraZoom: isInterior ? 20 : 25,
                              },
                            }));
                          }}
                          className="px-2 py-1 rounded-lg bg-[#D1E2CE] dark:bg-[#0F1C14] border border-[#365B43] text-[#17281E] dark:text-[#EFE9DB] text-[10px] font-bold"
                        >
                          <option value="medievalVillage" className="bg-white dark:bg-[#15251B]">Medieval Village</option>
                          <option value="jungleRuins" className="bg-white dark:bg-[#15251B]">Lush Jungle Ruins</option>
                          <option value="deepWoodedForest" className="bg-white dark:bg-[#15251B]">Deep Wooded Forest</option>
                          <option value="stoneTemple" className="bg-white dark:bg-[#15251B]">Stone Temple Sanctuary</option>
                          <option value="coastalVillage" className="bg-white dark:bg-[#15251B]">Coastal Harbor Village</option>
                          <option value="interiorCottage" className="bg-white dark:bg-[#15251B]">Interior: Forest Cottage</option>
                          <option value="interiorTavern" className="bg-white dark:bg-[#15251B]">Interior: Timber Tavern</option>
                          <option value="interiorCave" className="bg-white dark:bg-[#15251B]">Interior: Volumetric Cave</option>
                        </select>

                        <select
                          value={currentLevel.rpgConfig?.lootMode ?? 'both'}
                          onChange={(e) => {
                            const lootMode = e.target.value as RpgLootMode;
                            store.updateLevel('change RPG loot mode', (lvl) => ({
                              ...lvl,
                              rpgConfig: {
                                scenario: lvl.rpgConfig?.scenario ?? 'medievalVillage',
                                lootMode,
                                pathStyle: lvl.rpgConfig?.pathStyle ?? 'weatheredStone',
                                isInterior: lvl.rpgConfig?.isInterior ?? false,
                                volumetricLanterns: lvl.rpgConfig?.volumetricLanterns ?? true,
                                cameraZoom: lvl.rpgConfig?.cameraZoom ?? 25,
                              },
                            }));
                          }}
                          className="px-2 py-1 rounded-lg bg-[#D1E2CE] dark:bg-[#0F1C14] border border-[#365B43] text-[#17281E] dark:text-[#EFE9DB] text-[10px] font-bold"
                        >
                          <option value="both" className="bg-white dark:bg-[#15251B]">Chests + Fanned Cards</option>
                          <option value="fannedCards" className="bg-white dark:bg-[#15251B]">Fanned Reward Cards</option>
                          <option value="traditional" className="bg-white dark:bg-[#15251B]">Traditional Chests</option>
                        </select>
                      </div>

                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-bold text-[#3C5C47] dark:text-[#A4BFA9]">Path & Bridge Style</span>
                        <select
                          value={currentLevel.rpgConfig?.pathStyle ?? 'weatheredStone'}
                          onChange={(e) => {
                            const pathStyle = e.target.value as RpgPathStyle;
                            store.updateLevel('change RPG path style', (lvl) => ({
                              ...lvl,
                              rpgConfig: {
                                scenario: lvl.rpgConfig?.scenario ?? 'medievalVillage',
                                lootMode: lvl.rpgConfig?.lootMode ?? 'both',
                                pathStyle,
                                isInterior: lvl.rpgConfig?.isInterior ?? false,
                                volumetricLanterns: lvl.rpgConfig?.volumetricLanterns ?? true,
                                cameraZoom: lvl.rpgConfig?.cameraZoom ?? 25,
                              },
                            }));
                          }}
                          className="px-2 py-1 rounded-lg bg-[#D1E2CE] dark:bg-[#0F1C14] border border-[#365B43] text-[#17281E] dark:text-[#EFE9DB] text-[10px] font-bold"
                        >
                          <option value="weatheredStone" className="bg-white dark:bg-[#15251B]">Weathered Broken Stone</option>
                          <option value="ropeBridgeSlats" className="bg-white dark:bg-[#15251B]">Rope Bridge (Broken Slat)</option>
                          <option value="mossyCobble" className="bg-white dark:bg-[#15251B]">Mossy Cobblestone</option>
                          <option value="woodPlankWalkway" className="bg-white dark:bg-[#15251B]">Distressed Wood Slats</option>
                        </select>
                      </div>
                    </div>
                  )}

                  {currentLevel.gameplayMode === 'roguelike' && (
                    <div className="space-y-2 pt-2 border-t border-[#365B43]/50">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-extrabold text-[#F2545B]">
                          Roguelike Rules
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            const nextSeed = Math.floor(10000 + Math.random() * 899999);
                            store.updateLevel('roll procedural dungeon floor', (lvl) =>
                              DungeonGenerator.generateFloor(lvl, nextSeed, 1, {
                                ...(lvl.roguelikeConfig ?? DEFAULT_ROGUELIKE_CONFIG),
                                fixedSeed: nextSeed,
                                dungeonStyle: resolveDungeonStyle(
                                  lvl.dungeonStyle ?? lvl.roguelikeConfig?.dungeonStyle
                                ),
                              })
                            );
                          }}
                          className="px-2 py-0.5 rounded-lg bg-[#F2545B]/15 border border-[#F2545B]/40 text-[#F2545B] text-[10px] font-extrabold"
                        >
                          Roll Floor
                        </button>
                      </div>
                      <div className="grid grid-cols-2 gap-1.5">
                        <select
                          value={currentLevel.roguelikeConfig?.bossInterval ?? 3}
                          onChange={(e) => {
                            const val = Number(e.target.value);
                            store.updateLevel('change boss interval', (lvl) => ({
                              ...lvl,
                              roguelikeConfig: {
                                ...DEFAULT_ROGUELIKE_CONFIG,
                                ...(lvl.roguelikeConfig ?? {}),
                                bossInterval: val,
                              },
                            }));
                          }}
                          className="px-2 py-1 rounded-lg bg-[#D1E2CE] dark:bg-[#0F1C14] border border-[#365B43] text-[#17281E] dark:text-[#EFE9DB] text-[10px] font-semibold"
                        >
                          {[2, 3, 4, 5].map((n) => (
                            <option key={n} value={n} className="bg-white dark:bg-[#15251B]">
                              Boss / {n}f
                            </option>
                          ))}
                        </select>
                        <select
                          value={currentLevel.roguelikeConfig?.startingMaxHealth ?? 6}
                          onChange={(e) => {
                            const val = Number(e.target.value);
                            store.updateLevel('change starting HP', (lvl) => ({
                              ...lvl,
                              roguelikeConfig: {
                                ...DEFAULT_ROGUELIKE_CONFIG,
                                ...(lvl.roguelikeConfig ?? {}),
                                startingMaxHealth: val,
                              },
                            }));
                          }}
                          className="px-2 py-1 rounded-lg bg-[#D1E2CE] dark:bg-[#0F1C14] border border-[#365B43] text-[#17281E] dark:text-[#EFE9DB] text-[10px] font-semibold"
                        >
                          {[4, 6, 8, 10].map((hp) => (
                            <option key={hp} value={hp} className="bg-white dark:bg-[#15251B]">
                              Start {hp} HP
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  )}

                  {(currentLevel.gameplayMode === 'roguelike' || envType === 'dungeon') &&
                    (() => {
                      const activeStyle = resolveDungeonStyle(
                        currentLevel.dungeonStyle ?? currentLevel.roguelikeConfig?.dungeonStyle
                      );
                      const updateDungeonStyle = (
                        label: string,
                        patch: Partial<typeof activeStyle>
                      ) => {
                        const merged = resolveDungeonStyle({ ...activeStyle, ...patch });
                        store.updateLevel(label, (lvl) => applyDungeonStyleToLevel(lvl, merged));
                      };
                      return (
                        <div className="space-y-2 pt-2 border-t border-[#365B43]/50">
                          <span className="text-[11px] font-extrabold text-[#D97706] dark:text-[#F3C454] block">
                            Dungeon Theme
                          </span>
                          <div className="grid grid-cols-2 gap-1">
                            {DUNGEON_THEME_PRESETS.map((preset) => (
                              <button
                                key={preset.id}
                                type="button"
                                onClick={() =>
                                  store.updateLevel(`apply ${preset.name} theme`, (lvl) =>
                                    applyDungeonStyleToLevel(lvl, preset.style)
                                  )
                                }
                                className="px-2 py-1 rounded-lg bg-[#D1E2CE] dark:bg-[#0F1C14] border border-[#365B43] text-[#17281E] dark:text-[#EFE9DB] text-[10px] font-bold truncate text-left"
                              >
                                {preset.name}
                              </button>
                            ))}
                          </div>
                          <div className="grid grid-cols-2 gap-1.5">
                            <select
                              value={activeStyle.wallStyle}
                              onChange={(e) =>
                                updateDungeonStyle('change wall style', {
                                  wallStyle: e.target.value as DungeonWallStyle,
                                })
                              }
                              className="px-2 py-1 rounded-lg bg-[#D1E2CE] dark:bg-[#0F1C14] border border-[#365B43] text-[#17281E] dark:text-[#EFE9DB] text-[10px] font-semibold"
                            >
                              {(Object.keys(DUNGEON_WALL_STYLE_META) as DungeonWallStyle[]).map((k) => (
                                <option key={k} value={k} className="bg-white dark:bg-[#15251B]">
                                  {DUNGEON_WALL_STYLE_META[k].label}
                                </option>
                              ))}
                            </select>
                            <select
                              value={activeStyle.floorStyle}
                              onChange={(e) =>
                                updateDungeonStyle('change floor style', {
                                  floorStyle: e.target.value as DungeonFloorStyle,
                                })
                              }
                              className="px-2 py-1 rounded-lg bg-[#D1E2CE] dark:bg-[#0F1C14] border border-[#365B43] text-[#17281E] dark:text-[#EFE9DB] text-[10px] font-semibold"
                            >
                              {(Object.keys(DUNGEON_FLOOR_STYLE_META) as DungeonFloorStyle[]).map(
                                (k) => (
                                  <option key={k} value={k} className="bg-white dark:bg-[#15251B]">
                                    {DUNGEON_FLOOR_STYLE_META[k].label}
                                  </option>
                                )
                              )}
                            </select>
                            <select
                              value={activeStyle.propStyle}
                              onChange={(e) =>
                                updateDungeonStyle('change prop style', {
                                  propStyle: e.target.value as DungeonPropStyle,
                                })
                              }
                              className="px-2 py-1 rounded-lg bg-[#D1E2CE] dark:bg-[#0F1C14] border border-[#365B43] text-[#17281E] dark:text-[#EFE9DB] text-[10px] font-semibold"
                            >
                              {(Object.keys(DUNGEON_PROP_STYLE_META) as DungeonPropStyle[]).map((k) => (
                                <option key={k} value={k} className="bg-white dark:bg-[#15251B]">
                                  {DUNGEON_PROP_STYLE_META[k].label}
                                </option>
                              ))}
                            </select>
                            <select
                              value={activeStyle.trapStyle}
                              onChange={(e) =>
                                updateDungeonStyle('change trap style', {
                                  trapStyle: e.target.value as DungeonTrapStyle,
                                })
                              }
                              className="px-2 py-1 rounded-lg bg-[#D1E2CE] dark:bg-[#0F1C14] border border-[#365B43] text-[#17281E] dark:text-[#EFE9DB] text-[10px] font-semibold"
                            >
                              {(Object.keys(DUNGEON_TRAP_STYLE_META) as DungeonTrapStyle[]).map((k) => (
                                <option key={k} value={k} className="bg-white dark:bg-[#15251B]">
                                  {DUNGEON_TRAP_STYLE_META[k].label}
                                </option>
                              ))}
                            </select>
                          </div>
                          <div className="space-y-1 pt-1.5 border-t border-[#365B43]/40">
                            <div className="flex items-center justify-between">
                              <span className="text-[10px] font-bold text-[#3C5C47] dark:text-[#A4BFA9]">
                                Place Scenario Trap Hazard
                              </span>
                            </div>
                            <div className="grid grid-cols-2 gap-1">
                              {(
                                [
                                  'laserTripwires',
                                  'poisonDartPillars',
                                  'fireGeysers',
                                  'frostSpikes',
                                  'acidPuddles',
                                  'whirlpoolVortex',
                                ] as DungeonTrapStyle[]
                              ).map((tStyle) => {
                                const meta = DUNGEON_TRAP_STYLE_META[tStyle];
                                return (
                                  <button
                                    key={tStyle}
                                    type="button"
                                    onClick={() => {
                                      const sp = currentLevel.startPoint ?? { x: 0.5, y: 0.5 };
                                      const jitter = (Math.random() - 0.5) * 0.16;
                                      const bx = Math.min(0.9, Math.max(0.1, sp.x + jitter));
                                      const by = Math.min(0.9, Math.max(0.1, sp.y + 0.1 + jitter));
                                      const newTrap = createEntity('trap', meta.label, bx, by, {
                                        trapStyle: tStyle,
                                        styleTint: meta.emissiveHex ?? meta.hazardHex,
                                      });
                                      store.updateLevel(`add ${meta.label}`, (lvl) => ({
                                        ...lvl,
                                        entities: [...lvl.entities, newTrap],
                                      }));
                                    }}
                                    className="px-2 py-1 rounded-lg bg-[#D1E2CE] dark:bg-[#0F1C14] border border-[#365B43] hover:bg-[#E4EFE2] dark:hover:bg-[#243C2E] text-[#17281E] dark:text-[#EFE9DB] text-[10px] font-semibold flex items-center justify-between text-left truncate transition-colors"
                                  >
                                    <span className="truncate">{meta.label}</span>
                                    <span
                                      className="w-2 h-2 rounded-full shrink-0 ml-1"
                                      style={{ backgroundColor: meta.hazardHex }}
                                    />
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        </div>
                      );
                    })()}

                  {currentLevel.gameplayMode === 'driving' && (() => {
                    const drivingCfg = currentLevel.drivingConfig ?? {
                      carId: 'trailBuggy' as CarPresetId,
                      physicsId: 'arcadeDrift' as DrivingPhysicsId,
                      driverId: 'stunt' as DriverTypeId,
                      cameraView: 'closeChase' as DrivingCameraView,
                    };
                    const custom = drivingCfg.customVehicle ?? {};

                    const updateCustomVehicle = (patch: Partial<VehicleCustomSpec>) => {
                      store.updateLevel('customize vehicle', (lvl) => ({
                        ...lvl,
                        drivingConfig: {
                          carId: lvl.drivingConfig?.carId ?? 'trailBuggy',
                          physicsId: lvl.drivingConfig?.physicsId ?? 'arcadeDrift',
                          driverId: lvl.drivingConfig?.driverId ?? 'stunt',
                          cameraView: lvl.drivingConfig?.cameraView ?? 'closeChase',
                          ...lvl.drivingConfig,
                          customVehicle: {
                            ...(lvl.drivingConfig?.customVehicle ?? {}),
                            ...patch,
                          },
                        },
                      }));
                    };

                    const spawnDriveProp = (preset: PropPresetId, name: string) => {
                      const spawn = currentLevel.startPoint ?? { x: 8, y: 8 };
                      const count = currentLevel.entities.filter((e) => e.propPreset === preset).length;
                      const offset = (count + 1) * 2;
                      const pos = {
                        x: spawn.x + (count % 2 === 0 ? offset : -offset),
                        y: spawn.y + offset,
                      };
                      const created = store.addEntity('prop', name, pos);
                      if (created) {
                        store.updateEntity(created.id, `spawn ${name}`, (ent) => ({
                          ...ent,
                          propPreset: preset,
                        }));
                      }
                    };

                    return (
                      <div className="space-y-2 pt-2 border-t border-[#365B43]/50">
                        <div className="text-[11px] font-extrabold text-sky-600 dark:text-sky-400 flex items-center justify-between">
                          <span>Vehicle &amp; Driving Setup</span>
                          <span className="text-[9px] font-normal text-[#557761] dark:text-[#789681]">Phase 2 Engine</span>
                        </div>

                        {/* Car Chassis Preset */}
                        <div className="space-y-1">
                          <label className="text-[10px] font-bold text-[#3C5C47] dark:text-[#A4BFA9]">Chassis Archetype</label>
                          <select
                            value={drivingCfg.carId}
                            onChange={(e) =>
                              store.updateLevel('change car preset', (lvl) => ({
                                ...lvl,
                                drivingConfig: {
                                  carId: e.target.value as CarPresetId,
                                  physicsId: lvl.drivingConfig?.physicsId ?? 'arcadeDrift',
                                  driverId: lvl.drivingConfig?.driverId ?? 'stunt',
                                  cameraView: lvl.drivingConfig?.cameraView ?? 'closeChase',
                                  customVehicle: lvl.drivingConfig?.customVehicle,
                                },
                              }))
                            }
                            className="w-full px-2 py-1 rounded-lg bg-[#D1E2CE] dark:bg-[#0F1C14] border border-[#365B43] text-[#17281E] dark:text-[#EFE9DB] text-[11px] font-semibold"
                          >
                            {CAR_PRESETS.map((car) => (
                              <option key={car.id} value={car.id} className="bg-white dark:bg-[#15251B]">
                                {car.name}
                              </option>
                            ))}
                          </select>
                        </div>

                        {/* Physics & Driver */}
                        <div className="grid grid-cols-2 gap-1.5">
                          <div className="space-y-1">
                            <label className="text-[10px] font-bold text-[#3C5C47] dark:text-[#A4BFA9]">Physics</label>
                            <select
                              value={drivingCfg.physicsId}
                              onChange={(e) =>
                                store.updateLevel('change driving physics', (lvl) => ({
                                  ...lvl,
                                  drivingConfig: {
                                    carId: lvl.drivingConfig?.carId ?? 'trailBuggy',
                                    physicsId: e.target.value as DrivingPhysicsId,
                                    driverId: lvl.drivingConfig?.driverId ?? 'stunt',
                                    cameraView: lvl.drivingConfig?.cameraView ?? 'closeChase',
                                    customVehicle: lvl.drivingConfig?.customVehicle,
                                  },
                                }))
                              }
                              className="w-full px-2 py-1 rounded-lg bg-[#D1E2CE] dark:bg-[#0F1C14] border border-[#365B43] text-[#17281E] dark:text-[#EFE9DB] text-[10px] font-semibold"
                            >
                              {DRIVING_PHYSICS_PRESETS.map((p) => (
                                <option key={p.id} value={p.id} className="bg-white dark:bg-[#15251B]">
                                  {p.name}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div className="space-y-1">
                            <label className="text-[10px] font-bold text-[#3C5C47] dark:text-[#A4BFA9]">Pilot</label>
                            <select
                              value={drivingCfg.driverId}
                              onChange={(e) =>
                                store.updateLevel('change driver type', (lvl) => ({
                                  ...lvl,
                                  drivingConfig: {
                                    carId: lvl.drivingConfig?.carId ?? 'trailBuggy',
                                    physicsId: lvl.drivingConfig?.physicsId ?? 'arcadeDrift',
                                    driverId: e.target.value as DriverTypeId,
                                    cameraView: lvl.drivingConfig?.cameraView ?? 'closeChase',
                                    customVehicle: lvl.drivingConfig?.customVehicle,
                                  },
                                }))
                              }
                              className="w-full px-2 py-1 rounded-lg bg-[#D1E2CE] dark:bg-[#0F1C14] border border-[#365B43] text-[#17281E] dark:text-[#EFE9DB] text-[10px] font-semibold"
                            >
                              {DRIVER_TYPES.map((d) => (
                                <option key={d.id} value={d.id} className="bg-white dark:bg-[#15251B]">
                                  {d.name}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>

                        {/* Camera View */}
                        <div className="space-y-1">
                          <label className="text-[10px] font-bold text-[#3C5C47] dark:text-[#A4BFA9]">Camera View</label>
                          <select
                            value={drivingCfg.cameraView ?? 'closeChase'}
                            onChange={(e) =>
                              store.updateLevel('change driving cam', (lvl) => ({
                                ...lvl,
                                drivingConfig: {
                                  carId: lvl.drivingConfig?.carId ?? 'trailBuggy',
                                  physicsId: lvl.drivingConfig?.physicsId ?? 'arcadeDrift',
                                  driverId: lvl.drivingConfig?.driverId ?? 'stunt',
                                  cameraView: e.target.value as DrivingCameraView,
                                  customVehicle: lvl.drivingConfig?.customVehicle,
                                },
                              }))
                            }
                            className="w-full px-2 py-1 rounded-lg bg-[#D1E2CE] dark:bg-[#0F1C14] border border-[#365B43] text-[#17281E] dark:text-[#EFE9DB] text-[10px] font-semibold"
                          >
                            {DRIVING_CAMERA_VIEWS.map((cam) => (
                              <option key={cam.id} value={cam.id} className="bg-white dark:bg-[#15251B]">
                                {cam.name}
                              </option>
                            ))}
                          </select>
                        </div>

                        {/* Vehicle Customizer (Wheels, Roof, Wings, Colors) */}
                        <div className="p-2 rounded-xl bg-[#D1E2CE] dark:bg-[#0F1C14] border border-[#365B43] space-y-2">
                          <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#3C5C47] dark:text-sky-300">
                            Custom Modifications
                          </div>

                          <div className="grid grid-cols-2 gap-1.5">
                            {/* Wheel Style */}
                            <div className="space-y-0.5">
                              <label className="text-[9px] font-bold text-[#3C5C47] dark:text-[#A4BFA9]">Wheels</label>
                              <select
                                value={custom.wheelStyle ?? 'standard'}
                                onChange={(e) => updateCustomVehicle({ wheelStyle: e.target.value as VehicleWheelStyle })}
                                className="w-full px-1.5 py-1 rounded bg-[#E6F0E4] dark:bg-[#1B2F23] border border-[#365B43] text-[#17281E] dark:text-[#EFE9DB] text-[10px] font-semibold"
                              >
                                <option value="standard" className="bg-white dark:bg-[#15251B]">Stock</option>
                                <option value="thickMag" className="bg-white dark:bg-[#15251B]">Thick Mag Wheels</option>
                                <option value="offroadKnobby" className="bg-white dark:bg-[#15251B]">Off-Road Knobby</option>
                                <option value="stoneRoller" className="bg-white dark:bg-[#15251B]">Stone Rollers</option>
                                <option value="slick" className="bg-white dark:bg-[#15251B]">F1 Slicks</option>
                              </select>
                            </div>

                            {/* Roof Style */}
                            <div className="space-y-0.5">
                              <label className="text-[9px] font-bold text-[#3C5C47] dark:text-[#A4BFA9]">Roof / Canopy</label>
                              <select
                                value={custom.roofStyle ?? 'standard'}
                                onChange={(e) => updateCustomVehicle({ roofStyle: e.target.value as VehicleRoofStyle })}
                                className="w-full px-1.5 py-1 rounded bg-[#E6F0E4] dark:bg-[#1B2F23] border border-[#365B43] text-[#17281E] dark:text-[#EFE9DB] text-[10px] font-semibold"
                              >
                                <option value="standard" className="bg-white dark:bg-[#15251B]">Standard</option>
                                <option value="sunroof" className="bg-white dark:bg-[#15251B]">Tinted Sunroof</option>
                                <option value="openTop" className="bg-white dark:bg-[#15251B]">Open Roadster</option>
                                <option value="rollCage" className="bg-white dark:bg-[#15251B]">Roll Cage</option>
                              </select>
                            </div>
                          </div>

                          {/* Wings for Chasm Flight */}
                          <div className="space-y-0.5">
                            <label className="text-[9px] font-bold text-[#3C5C47] dark:text-[#A4BFA9]">Aerodynamic Wings (Chasm Leaps)</label>
                            <select
                              value={custom.wingStyle ?? 'none'}
                              onChange={(e) => updateCustomVehicle({ wingStyle: e.target.value as VehicleWingStyle })}
                              className="w-full px-1.5 py-1 rounded bg-[#E6F0E4] dark:bg-[#1B2F23] border border-[#365B43] text-[#17281E] dark:text-[#EFE9DB] text-[10px] font-semibold"
                            >
                              <option value="none" className="bg-white dark:bg-[#15251B]">No Permanent Wings</option>
                              <option value="gliderWings" className="bg-white dark:bg-[#15251B]">🪽 Chasm Glider Wings (Hold Space)</option>
                              <option value="aeroFins" className="bg-white dark:bg-[#15251B]">📐 Downforce Aero Fins</option>
                              <option value="jetWing" className="bg-white dark:bg-[#15251B]">🚀 Turbo Jet Wings</option>
                            </select>
                          </div>

                          {/* Accessories Toggles */}
                          <div className="flex flex-wrap items-center gap-2 pt-1 text-[10px] font-semibold text-[#17281E] dark:text-[#DCE8DC]">
                            <label className="flex items-center gap-1 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={Boolean(custom.hasSpoiler)}
                                onChange={(e) => updateCustomVehicle({ hasSpoiler: e.target.checked })}
                                className="accent-[#F3C454]"
                              />
                              <span>Spoiler</span>
                            </label>
                            <label className="flex items-center gap-1 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={Boolean(custom.hasBullbar)}
                                onChange={(e) => updateCustomVehicle({ hasBullbar: e.target.checked })}
                                className="accent-[#F3C454]"
                              />
                              <span>Bullbar</span>
                            </label>
                            <label className="flex items-center gap-1 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={Boolean(custom.hasTwinExhaust)}
                                onChange={(e) => updateCustomVehicle({ hasTwinExhaust: e.target.checked })}
                                className="accent-[#F3C454]"
                              />
                              <span>Twin Exhaust</span>
                            </label>
                          </div>

                          {/* Color Palette */}
                          <div className="grid grid-cols-3 gap-1 pt-1">
                            <label className="flex flex-col gap-0.5 text-[9px] font-bold text-[#3C5C47] dark:text-[#A4BFA9]">
                              <span>Body Color</span>
                              <input
                                type="color"
                                value={custom.bodyColor ?? '#D946EF'}
                                onChange={(e) => updateCustomVehicle({ bodyColor: e.target.value })}
                                className="w-full h-6 rounded cursor-pointer border border-[#365B43] bg-transparent"
                              />
                            </label>
                            <label className="flex flex-col gap-0.5 text-[9px] font-bold text-[#3C5C47] dark:text-[#A4BFA9]">
                              <span>Accent Color</span>
                              <input
                                type="color"
                                value={custom.accentColor ?? '#38BDF8'}
                                onChange={(e) => updateCustomVehicle({ accentColor: e.target.value })}
                                className="w-full h-6 rounded cursor-pointer border border-[#365B43] bg-transparent"
                              />
                            </label>
                            <label className="flex flex-col gap-0.5 text-[9px] font-bold text-[#3C5C47] dark:text-[#A4BFA9]">
                              <span>Rim Color</span>
                              <input
                                type="color"
                                value={custom.rimColor ?? '#F8FAFC'}
                                onChange={(e) => updateCustomVehicle({ rimColor: e.target.value })}
                                className="w-full h-6 rounded cursor-pointer border border-[#365B43] bg-transparent"
                              />
                            </label>
                          </div>
                        </div>

                        {/* Quick Driving Props Placement */}
                        <div className="space-y-1 pt-1">
                          <label className="text-[10px] font-bold text-[#3C5C47] dark:text-[#A4BFA9]">Quick Add Driving Props</label>
                          <div className="grid grid-cols-2 gap-1 text-[10px] font-semibold">
                            <button
                              type="button"
                              onClick={() => spawnDriveProp('flightCube', 'Flight Bonus Cube')}
                              className="px-2 py-1 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/30 text-sky-600 dark:text-sky-300 transition-colors text-left"
                            >
                              + 🪽 Flight Cube
                            </button>
                            <button
                              type="button"
                              onClick={() => spawnDriveProp('boostPad', 'Turbo Boost Pad')}
                              className="px-2 py-1 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/30 text-cyan-600 dark:text-cyan-300 transition-colors text-left"
                            >
                              + ⚡ Boost Pad
                            </button>
                            <button
                              type="button"
                              onClick={() => spawnDriveProp('ramp', 'Timber Stunt Ramp')}
                              className="px-2 py-1 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 text-amber-700 dark:text-amber-300 transition-colors text-left"
                            >
                              + 📐 Stunt Ramp
                            </button>
                            <button
                              type="button"
                              onClick={() => spawnDriveProp('roadBarrier', 'Hazard Barrier')}
                              className="px-2 py-1 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-rose-600 dark:text-rose-300 transition-colors text-left"
                            >
                              + 🚧 Barrier
                            </button>
                            <button
                              type="button"
                              onClick={() => spawnDriveProp('checkpointArch', 'Rally Arch')}
                              className="col-span-2 px-2 py-1 rounded-lg bg-[#2BB673]/20 hover:bg-[#2BB673]/30 border border-[#2BB673]/40 text-[#15803D] dark:text-[#6EE7B7] transition-colors text-center"
                            >
                              + 🏁 Rally Checkpoint Arch
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })()}

                  {currentLevel.gameplayMode !== 'driving' && (
                    <div className="space-y-2 pt-2 border-t border-[#365B43]/50">
                      <label className="flex items-center justify-between text-[11px] font-bold cursor-pointer text-[#17281E] dark:text-[#EFE9DB]">
                        <span>Escort Baby Duckling</span>
                        <input
                          type="checkbox"
                          checked={Boolean(currentLevel.startWithDuckling)}
                          onChange={(e) =>
                            store.updateLevel('toggle baby duckling companion', (lvl) => ({
                              ...lvl,
                              startWithDuckling: e.target.checked,
                            }))
                          }
                          className="accent-[#F3C454] w-4 h-4"
                        />
                      </label>
                      <textarea
                        rows={2}
                        value={currentLevel.heroIntroSpeech ?? ''}
                        onChange={(e) =>
                          store.updateLevel(
                            'edit hero intro speech',
                            (lvl) => ({ ...lvl, heroIntroSpeech: e.target.value || undefined }),
                            false
                          )
                        }
                        placeholder="Opening hero dialogue…"
                        className="w-full px-2 py-1 rounded-lg bg-[#D1E2CE] dark:bg-[#0F1C14] border border-[#365B43] text-[#17281E] dark:text-[#EFE9DB] text-[11px] resize-none"
                      />
                      <DialogueVoiceEditor
                        dialogueText={currentLevel.heroIntroSpeech ?? ''}
                        voiceConfig={currentLevel.heroIntroVoice}
                        projectChatSettings={currentProject.chatSettings}
                        singleLineOnly
                        compact
                        labelPrefix="Intro"
                        onChange={(nextVoice) =>
                          store.updateLevel(
                            'update hero intro voice-over',
                            (lvl) => ({ ...lvl, heroIntroVoice: nextVoice }),
                            true
                          )
                        }
                      />
                    </div>
                  )}

                  {/* Storybook Framing */}
                  <div className="space-y-2 pt-2 border-t border-[#365B43]/50">
                    <label className="flex items-center justify-between text-[11px] font-bold cursor-pointer text-[#17281E] dark:text-[#EFE9DB]">
                      <span>Storybook Framing</span>
                      <input
                        type="checkbox"
                        checked={Boolean(currentProject.storybook?.enabled)}
                        onChange={(e) => {
                          const nextEnabled = e.target.checked;
                          store.updateProject('toggle storybook framing', (proj) => ({
                            ...proj,
                            storybook: {
                              ...(proj.storybook ?? defaultStorybookConfig()),
                              enabled: nextEnabled,
                            },
                          }));
                        }}
                        className="accent-[#F3C454] w-4 h-4"
                      />
                    </label>
                    {currentProject.storybook?.enabled && (() => {
                      const sb = currentProject.storybook ?? defaultStorybookConfig();
                      return (
                        <div className="space-y-1.5">
                          <select
                            value={sb.theme}
                            onChange={(e) =>
                              store.updateProject('change storybook theme', (proj) => ({
                                ...proj,
                                storybook: {
                                  ...(proj.storybook ?? defaultStorybookConfig()),
                                  theme: e.target.value as StorybookThemeId,
                                },
                              }))
                            }
                            className="w-full px-2 py-1 rounded-lg bg-[#D1E2CE] dark:bg-[#0F1C14] border border-[#365B43] text-[#17281E] dark:text-[#EFE9DB] text-[11px] font-semibold"
                          >
                            {StorybookThemeCatalog.map((t) => (
                              <option key={t.id} value={t.id} className="bg-white dark:bg-[#15251B]">
                                {t.title}
                              </option>
                            ))}
                          </select>
                          <input
                            type="text"
                            value={currentLevel.chapterTitle ?? ''}
                            onChange={(e) =>
                              store.updateLevel(
                                'edit chapter title',
                                (lvl) => ({ ...lvl, chapterTitle: e.target.value }),
                                false
                              )
                            }
                            placeholder="Chapter Title…"
                            className="w-full px-2 py-1 rounded-lg bg-[#D1E2CE] dark:bg-[#0F1C14] border border-[#365B43] text-[#17281E] dark:text-[#EFE9DB] text-[11px]"
                          />
                          <textarea
                            rows={2}
                            value={sb.prologueText ?? ''}
                            onChange={(e) =>
                              store.updateProject(
                                'edit prologue',
                                (proj) => ({
                                  ...proj,
                                  storybook: {
                                    ...(proj.storybook ?? defaultStorybookConfig()),
                                    prologueText: e.target.value,
                                  },
                                }),
                                false
                              )
                            }
                            placeholder="Prologue narration…"
                            className="w-full px-2 py-1 rounded-lg bg-[#D1E2CE] dark:bg-[#0F1C14] border border-[#365B43] text-[#17281E] dark:text-[#EFE9DB] text-[11px] resize-none"
                          />
                        </div>
                      );
                    })()}
                  </div>

                  {/* In-Game Cottage & Village Builder */}
                  {currentLevel.gameplayMode !== 'driving' && currentLevel.environmentType !== 'sideScroller' && (() => {
                    const pb = currentLevel.playerBuilding ?? defaultPlayerBuildingConfig();
                    const promotedCount = currentLevel.promotedVillagePieces?.length ?? 0;
                    const patchPb = (label: string, patch: Partial<typeof pb>) =>
                      store.updateLevel(label, (lvl) => ({
                        ...lvl,
                        playerBuilding: {
                          ...(lvl.playerBuilding ?? defaultPlayerBuildingConfig()),
                          ...patch,
                        },
                      }));
                    return (
                      <div className="space-y-2 pt-2 border-t border-[#365B43]/50">
                        <label className="flex items-center justify-between text-[11px] font-bold cursor-pointer text-[#17281E] dark:text-[#EFE9DB]">
                          <span>In-Game Cottage Builder</span>
                          <input
                            type="checkbox"
                            checked={pb.enabled}
                            onChange={(e) => patchPb('toggle player building', { enabled: e.target.checked })}
                            className="accent-[#F3C454] w-4 h-4"
                          />
                        </label>
                        {pb.enabled && (
                          <div className="space-y-2">
                            <div className="grid grid-cols-2 gap-1">
                              {(
                                [
                                  { id: 'freeBuild', label: 'Cozy Free-Build' },
                                  { id: 'gatherResources', label: 'Gather Resources' },
                                ] as { id: PlayerBuildingEconomyMode; label: string }[]
                              ).map((opt) => (
                                <button
                                  key={opt.id}
                                  type="button"
                                  onClick={() => patchPb('change building economy mode', { economyMode: opt.id })}
                                  className={`px-2 py-1 rounded-lg text-[10px] font-bold border transition-colors ${
                                    pb.economyMode === opt.id
                                      ? 'bg-[#F3C454] border-[#2F503B] text-[#171C18]'
                                      : 'bg-[#D1E2CE] dark:bg-[#0F1C14] border-[#365B43] text-[#3C5C47] dark:text-[#A4BFA9]'
                                  }`}
                                >
                                  {opt.label}
                                </button>
                              ))}
                            </div>

                            <select
                              value={pb.defaultStylePack}
                              onChange={(e) =>
                                patchPb('change default cottage style pack', {
                                  defaultStylePack: e.target.value as BuildingStylePackId,
                                })
                              }
                              className="w-full px-2 py-1 rounded-lg bg-[#D1E2CE] dark:bg-[#0F1C14] border border-[#365B43] text-[#17281E] dark:text-[#EFE9DB] text-[11px] font-semibold"
                            >
                              {BUILDING_STYLE_PACKS.map((pack) => (
                                <option key={pack.id} value={pack.id} className="bg-white dark:bg-[#15251B]">
                                  Style: {pack.name}
                                </option>
                              ))}
                            </select>

                            {pb.economyMode === 'gatherResources' && (
                              <label className="flex items-center justify-between text-[11px] cursor-pointer text-[#3C5C47] dark:text-[#A4BFA9]">
                                <span>Starter Builder Pouch</span>
                                <input
                                  type="checkbox"
                                  checked={pb.starterPouch}
                                  onChange={(e) =>
                                    patchPb('toggle starter builder pouch', { starterPouch: e.target.checked })
                                  }
                                  className="accent-[#F3C454] w-3.5 h-3.5"
                                />
                              </label>
                            )}

                            <label className="flex items-center justify-between text-[11px] cursor-pointer text-[#3C5C47] dark:text-[#A4BFA9]">
                              <span>Living Villagers Move In</span>
                              <input
                                type="checkbox"
                                checked={pb.livingVillagers}
                                onChange={(e) =>
                                  patchPb('toggle living villagers', { livingVillagers: e.target.checked })
                                }
                                className="accent-[#F3C454] w-3.5 h-3.5"
                              />
                            </label>

                            {promotedCount > 0 && (
                              <div className="flex items-center justify-between text-[10px] text-[#3C5C47] dark:text-[#A4BFA9] pt-1 border-t border-[#365B43]/40">
                                <span>Saved village: {promotedCount} pieces</span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    store.updateLevel('clear saved village pieces', (lvl) => ({
                                      ...lvl,
                                      promotedVillagePieces: undefined,
                                    }))
                                  }
                                  className="text-rose-500 hover:underline font-semibold"
                                >
                                  Clear
                                </button>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })()}
                </div>

                {/* Objectives */}
                <div className="space-y-1.5">
                  <FieldLabel text="Goals shown to player" />
                  {currentLevel.objectives.map((obj) => (
                    <div
                      key={obj.id}
                      className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-[#E6F0E4] dark:bg-[#1B2F23] border border-[#365B43] text-[#17281E] dark:text-[#EFE9DB] text-[11px]"
                    >
                      <span className="truncate">{obj.text}</span>
                      <button
                        type="button"
                        onClick={() =>
                          store.updateLevel('remove goal', (lvl) => ({
                            ...lvl,
                            objectives: lvl.objectives.filter((o) => o.id !== obj.id),
                          }))
                        }
                        className="text-[#557761] dark:text-[#9CB0A3] hover:text-[#F2545B]"
                      >
                        <Trash2 size={11} />
                      </button>
                    </div>
                  ))}
                  <div className="flex gap-1">
                    <input
                      type="text"
                      value={newObjective}
                      onChange={(e) => setNewObjective(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleAddObjective();
                      }}
                      placeholder="Add a goal…"
                      className="flex-1 px-2.5 py-1 rounded-xl bg-[#E6F0E4] dark:bg-[#1B2F23] border-2 border-[#365B43] text-[#17281E] dark:text-[#EFE9DB] text-xs focus:outline-none focus:border-[#F3C454]"
                    />
                    <button
                      type="button"
                      onClick={handleAddObjective}
                      className="px-2.5 py-1 rounded-xl bg-[#F3C454] border-2 border-[#2F503B] text-[#171C18] text-[11px] font-black"
                    >
                      Add
                    </button>
                  </div>
                </div>

                {/* Start / Portal / Reset */}
                <div className="space-y-1.5 pt-1 border-t border-[#365B43]/50">
                  <label className="flex items-center justify-between text-xs font-semibold cursor-pointer text-[#17281E] dark:text-[#EFE9DB]">
                    <span>Hero start spot</span>
                    <input
                      type="checkbox"
                      checked={currentLevel.hasStart}
                      onChange={(e) =>
                        store.updateLevel('toggle start', (lvl) => ({
                          ...lvl,
                          hasStart: e.target.checked,
                        }))
                      }
                      className="accent-[#F3C454] w-4 h-4"
                    />
                  </label>
                  <label className="flex items-center justify-between text-xs font-semibold cursor-pointer text-[#17281E] dark:text-[#EFE9DB]">
                    <span>Exit portal</span>
                    <input
                      type="checkbox"
                      checked={currentLevel.hasPortal}
                      onChange={(e) =>
                        store.updateLevel('toggle portal', (lvl) => ({
                          ...lvl,
                          hasPortal: e.target.checked,
                        }))
                      }
                      className="accent-[#F3C454] w-4 h-4"
                    />
                  </label>
                  <label className="flex items-center justify-between gap-2 text-xs font-semibold cursor-pointer text-[#17281E] dark:text-[#EFE9DB]">
                    <span>Fog of War (hide untravelled map)</span>
                    <input
                      type="checkbox"
                      checked={Boolean(currentProject.worldMapFogOfWar)}
                      onChange={(e) =>
                        store.updateProject('toggle map fog of war', (proj) => ({
                          ...proj,
                          worldMapFogOfWar: e.target.checked,
                        }))
                      }
                      className="accent-[#2BB673] w-4 h-4 shrink-0"
                    />
                  </label>
                  {envType === 'openWorld' && (
                    <button
                      type="button"
                      onClick={() => store.resetTerrain()}
                      className="w-full inline-flex items-center justify-center gap-1.5 py-1.5 rounded-xl bg-[#E6F0E4] dark:bg-[#1B2F23] border-2 border-[#365B43] text-xs font-semibold text-[#3C5C47] dark:text-[#A4BFA9] hover:text-[#F2545B]"
                    >
                      <RotateCcw size={12} />
                      <span>Reset world ground</span>
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
              </>
            )}
          />
        )
      )}

      {/* Center: Docked Viewport Header + Optional Guided Hint + Canvas + Lightweight Bottom Bar */}
      <main
        className={`shrink-0 lg:shrink lg:flex-1 lg:h-full lg:min-h-0 lg:min-w-0 flex flex-col lg:overflow-hidden ${
          showLeftPanel ? 'p-2.5 sm:p-3 gap-2.5' : 'p-2.5 gap-2.5'
        }`}
      >
        {/* Docked Top Viewport Control Bar (never overlaps the map or 3D scene) */}
        <div
          className={`shrink-0 flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-2xl ${EMBOSSED_PANEL_CLASS}`}
        >
          <div className="flex-1 min-w-0 flex items-center justify-between gap-2 overflow-x-auto maker-scroll">
            {/* Left cluster: Panel toggle + 3D/2D view switcher + Camera presets */}
            <div className="flex items-center gap-2 shrink-0">
              {!showLeftPanel && (
                <button
                  type="button"
                  onClick={() => setLeftPanelOpen(true)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs whitespace-nowrap ${EMBOSSED_TAB_BASE} ${EMBOSSED_TAB_YELLOW}`}
                >
                  <PanelLeftOpen size={14} />
                  <span>{isWorldMapScope ? 'World Tools' : 'Build Tools'}</span>
                </button>
              )}

              {envType === 'openWorld' && (
                <div className="inline-flex items-center gap-1.5 p-1 rounded-2xl bg-[#D1E2CE] dark:bg-[#0F1C14] border-2 border-[#365B43] shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      store.setWorldViewMode('3d');
                      publishGuidanceHint({
                        badge: 'Viewport',
                        title: '3D View Active',
                        detail: 'Right-drag or Alt-drag to orbit, scroll to zoom, and sculpt or drop items directly in 3D.',
                      });
                    }}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs whitespace-nowrap ${EMBOSSED_TAB_BASE} ${
                      store.worldViewMode === '3d' ? EMBOSSED_TAB_YELLOW : EMBOSSED_TAB_DARKER
                    }`}
                  >
                    <DrawnCube3DIcon size={16} />
                    <span>3D View</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      store.setWorldViewMode('2d');
                      if (store.activeWorldDomain === 'buildings') {
                        store.setActiveWorldDomain('select');
                      }
                      if (tool === 'add' && addPaletteMode === 'blocks') {
                        setTool('move');
                      }
                      publishGuidanceHint({
                        badge: 'Viewport',
                        title: '2D Top-Down Map View',
                        detail: isWorldMapScope
                          ? 'Paint continents and colored territories directly from above. Double-click any Land to open it.'
                          : 'Paint terrain, water, caves, and roads from above. Shift+Drag pans and Scroll zooms.',
                      });
                    }}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs whitespace-nowrap ${EMBOSSED_TAB_BASE} ${
                      store.worldViewMode === '2d' ? EMBOSSED_TAB_YELLOW : EMBOSSED_TAB_DARKER
                    }`}
                  >
                    <DrawnMap2DIcon size={16} />
                    <span>2D Map</span>
                  </button>
                </div>
              )}

              {store.worldViewMode === '3d' && (
                <>
                  <div className="inline-flex items-center gap-0.5 p-1 rounded-xl bg-[#D1E2CE] dark:bg-[#0F1C14] border-2 border-[#365B43] text-slate-700 dark:text-white shrink-0">
                    <Compass size={13} className="mx-1.5 text-slate-500 dark:text-[#9CB0A3]" />
                    {(
                      [
                        { id: 'iso', label: 'Iso' },
                        { id: 'top', label: 'Top' },
                        { id: 'north', label: 'N' },
                        { id: 'east', label: 'E' },
                      ] as const
                    ).map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => {
                          setCameraPresetRequest({ preset: p.id, nonce: Date.now() + Math.random() });
                          publishGuidanceHint({
                            badge: 'Camera',
                            title: `${p.label} Camera View`,
                            detail: 'Snapped camera framing. Right-drag to orbit freely or press Lock Angle (L) to keep it fixed.',
                          });
                        }}
                        className="px-2 py-1 rounded-lg text-[11px] font-extrabold hover:bg-[#E6F0E4] dark:hover:bg-[#1B2F23] transition-colors"
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      const nextLocked = !store.cameraAngleLocked;
                      store.setCameraAngleLocked(nextLocked);
                      publishGuidanceHint({
                        badge: 'Camera',
                        title: nextLocked ? 'Camera Angle Locked' : 'Camera Angle Unlocked',
                        detail: nextLocked
                          ? 'Orbit rotation is locked so brushing and dropping props never shifts your view (press L to unlock).'
                          : 'Free camera orbit restored. Right-drag or middle-drag to rotate around your land.',
                      });
                    }}
                    title="Lock camera orbit/pan while placing details (Shortcut: L)"
                    className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] whitespace-nowrap shrink-0 ${EMBOSSED_TAB_BASE} ${
                      store.cameraAngleLocked ? EMBOSSED_TAB_YELLOW : EMBOSSED_TAB_DARKER
                    }`}
                  >
                    {store.cameraAngleLocked ? <Lock size={12} /> : <Unlock size={12} />}
                    <span>{store.cameraAngleLocked ? 'Locked (L)' : 'Lock (L)'}</span>
                  </button>
                </>
              )}
            </div>

            {/* Right cluster: Hints, New, Map, Land selector */}
            <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setHintsEnabled(!hintsEnabled)}
              title={hintsEnabled ? 'Hide guided workflow hints' : 'Show guided workflow hints'}
              aria-pressed={hintsEnabled}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs whitespace-nowrap ${EMBOSSED_TAB_BASE} ${
                hintsEnabled ? EMBOSSED_TAB_YELLOW : EMBOSSED_TAB_DARKER
              }`}
            >
              <DrawnLightbulbIcon size={16} />
              <span>Hints</span>
            </button>

            {envType === 'openWorld' && (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setScratchMenuOpen((v) => !v);
                    setLandMenuOpen(false);
                  }}
                  title="Start from a blank ocean world or reset the active land"
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs ${EMBOSSED_TAB_BASE} ${EMBOSSED_TAB_DARKER}`}
                >
                  <RotateCcw size={13} className="text-[#D97706] dark:text-[#F3C454]" />
                  <span>New</span>
                </button>
                {scratchMenuOpen && (
                  <>
                    <div
                      className="fixed inset-0 z-20"
                      onClick={() => setScratchMenuOpen(false)}
                    />
                    <div className="absolute right-0 mt-1.5 w-60 rounded-2xl bg-[#E6F0E4] dark:bg-[#15251B] shadow-2xl border-[3px] border-[#365B43] p-2 space-y-1.5 z-30">
                      <div className="px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-[#9CB0A3]">
                        Start from Scratch
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          store.startWorldFromScratch('world');
                          setScratchMenuOpen(false);
                        }}
                        className="w-full flex items-start gap-2 px-2.5 py-2 rounded-xl text-left hover:bg-rose-500/10 text-slate-800 dark:text-slate-100 transition-colors"
                      >
                        <Globe size={14} className="text-[#F2545B] shrink-0 mt-0.5" />
                        <span>
                          <span className="block text-xs font-extrabold text-[#F2545B]">
                            Blank Ocean World
                          </span>
                          <span className="block text-[10px] text-slate-500 dark:text-[#9CB0A3]">
                            Clear everything and draw islands from zero
                          </span>
                        </span>
                      </button>
                      {!isWorldMapScope && (
                        <button
                          type="button"
                          onClick={() => {
                            store.startWorldFromScratch('currentLand');
                            setScratchMenuOpen(false);
                          }}
                          className="w-full flex items-start gap-2 px-2.5 py-2 rounded-xl text-left hover:bg-amber-500/10 text-slate-800 dark:text-slate-100 transition-colors"
                        >
                          <Eraser size={14} className="text-[#F59E0B] shrink-0 mt-0.5" />
                          <span>
                            <span className="block text-xs font-extrabold">
                              Reset Current Land
                            </span>
                            <span className="block text-[10px] text-slate-500 dark:text-[#9CB0A3]">
                              Flatten sculpting &amp; remove props in {currentLevel.name}
                            </span>
                          </span>
                        </button>
                      )}
                    </div>
                  </>
                )}
              </div>
            )}

            <button
              type="button"
              onClick={() => setShowingMap(true)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs ${EMBOSSED_TAB_BASE} ${EMBOSSED_TAB_DARKER}`}
            >
              <DrawnMap2DIcon size={15} className="text-[#2BB673]" />
              <span>Map</span>
            </button>

            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setLandMenuOpen((v) => !v);
                  setScratchMenuOpen(false);
                }}
                data-testid="world-scope-dropdown"
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs ${EMBOSSED_TAB_BASE} ${EMBOSSED_TAB_DARKER} ${
                  hintsEnabled && isWorldMapScope && hasWorldTerrain
                    ? 'ring-2 ring-[#F3C454]/60'
                    : ''
                }`}
                title="Switch, add, or manage Lands and Levels"
              >
                {isWorldMapScope ? (
                  <DrawnWorldIcon size={16} className="text-[#F3C454]" />
                ) : activeRegion ? (
                  <span
                    className="w-3 h-3 rounded-full border border-white/50 shrink-0"
                    style={{ backgroundColor: activeRegion.colorHex }}
                  />
                ) : (
                  <MapIcon size={14} className="text-[#F3C454]" />
                )}
                <span className="max-w-[130px] truncate">
                  {isWorldMapScope ? 'World Map' : currentLevel.name}
                </span>
                <ChevronDown size={13} className="opacity-85" />
              </button>

              {landMenuOpen && (
                <>
                  <div
                    className="fixed inset-0 z-20"
                    onClick={() => setLandMenuOpen(false)}
                  />
                  <div className="absolute right-0 mt-1.5 w-64 rounded-2xl bg-[#E6F0E4] dark:bg-[#15251B] shadow-2xl border-[3px] border-[#365B43] p-1.5 space-y-1 z-30">
                    {envType === 'openWorld' && (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            store.enterWorldEditorScope('worldMap');
                            setLandMenuOpen(false);
                          }}
                          className={`w-full flex items-center gap-2 px-2.5 py-2 rounded-xl text-left text-xs font-extrabold transition-colors ${
                            isWorldMapScope
                              ? 'bg-[#F3C454]/20 text-[#8B5E00] dark:text-[#F3C454]'
                              : 'hover:bg-[#D1E2CE] dark:hover:bg-[#1B2F23] text-[#17281E] dark:text-[#EFE9DB]'
                          }`}
                        >
                          <Globe size={13} style={{ color: WORLD_TERRAIN_YELLOW }} />
                          <span className="flex-1 truncate">World Map (Overview)</span>
                          {isWorldMapScope && <Check size={12} />}
                        </button>
                        <div className="my-1 border-t border-[#365B43]/60" />
                      </>
                    )}

                    <div className="px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#3C5C47] dark:text-[#9CB0A3]">
                      {envType === 'openWorld'
                        ? `Lands & Levels (${wmRegions.length + extraNonRegionLevels.length})`
                        : `Levels (${currentProject.levels.length})`}
                    </div>

                    {envType === 'openWorld' ? (
                      wmRegions.length === 0 && extraNonRegionLevels.length === 0 ? (
                        <div className="px-2.5 py-2 text-[11px] text-[#3C5C47] dark:text-[#A4BFA9]">
                          Paint yellow terrain, then name your first Land below.
                        </div>
                      ) : (
                        <div className="max-h-56 overflow-y-auto maker-scroll space-y-0.5">
                          {wmRegions.map((reg) => {
                            const active = !isWorldMapScope && currentLevel.id === reg.levelId;
                            return (
                              <button
                                key={reg.id}
                                type="button"
                                onClick={() => {
                                  store.enterWorldEditorScope(reg.levelId);
                                  setLandMenuOpen(false);
                                }}
                                className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-xl text-left text-xs font-bold transition-colors ${
                                  active
                                    ? 'bg-[#F3C454]/20 text-[#8B5E00] dark:text-[#F3C454]'
                                    : 'hover:bg-[#D1E2CE] dark:hover:bg-[#1B2F23] text-[#17281E] dark:text-[#EFE9DB]'
                                }`}
                              >
                                <span
                                  className="w-3 h-3 rounded-sm border border-black/20 shrink-0"
                                  style={{ backgroundColor: reg.colorHex }}
                                />
                                <span className="flex-1 truncate">{reg.name}</span>
                                {active && <Check size={12} />}
                              </button>
                            );
                          })}
                          {extraNonRegionLevels.map((lvl) => {
                            const active = !isWorldMapScope && currentLevel.id === lvl.id;
                            return (
                              <button
                                key={lvl.id}
                                type="button"
                                onClick={() => {
                                  store.enterWorldEditorScope(lvl.id);
                                  setLandMenuOpen(false);
                                }}
                                className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-xl text-left text-xs font-bold transition-colors ${
                                  active
                                    ? 'bg-[#F3C454]/20 text-[#8B5E00] dark:text-[#F3C454]'
                                    : 'hover:bg-[#D1E2CE] dark:hover:bg-[#1B2F23] text-[#17281E] dark:text-[#EFE9DB]'
                                }`}
                              >
                                <MapIcon size={12} className="text-[#557761] dark:text-[#9CB0A3] shrink-0" />
                                <span className="flex-1 truncate">{lvl.name}</span>
                                {active && <Check size={12} />}
                              </button>
                            );
                          })}
                        </div>
                      )
                    ) : (
                      <div className="max-h-56 overflow-y-auto maker-scroll space-y-0.5">
                        {currentProject.levels.map((lvl, idx) => {
                          const active = lvl.id === currentLevel.id;
                          return (
                            <button
                              key={lvl.id}
                              type="button"
                              onClick={() => {
                                store.enterWorldEditorScope(lvl.id);
                                setLandMenuOpen(false);
                              }}
                              className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-xl text-left text-xs font-bold transition-colors ${
                                active
                                  ? 'bg-[#F3C454]/20 text-[#8B5E00] dark:text-[#F3C454]'
                                  : 'hover:bg-[#D1E2CE] dark:hover:bg-[#1B2F23] text-[#17281E] dark:text-[#EFE9DB]'
                              }`}
                            >
                              <span className="w-4 text-[11px] text-[#557761] dark:text-[#9CB0A3] tabular-nums">
                                {idx + 1}.
                              </span>
                              <span className="flex-1 truncate">{lvl.name}</span>
                              {active && <Check size={12} />}
                            </button>
                          );
                        })}
                      </div>
                    )}

                    {envType === 'openWorld' ? (
                      <div className="pt-1 border-t border-[#365B43]/60 flex gap-1 px-1 pb-0.5">
                        <input
                          type="text"
                          value={quickLandName}
                          onChange={(e) => setQuickLandName(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              store.addWorldLandRegion(quickLandName.trim() || undefined);
                              setQuickLandName('');
                              setTool('terrain');
                            }
                          }}
                          placeholder={`New Land ${wmRegions.length + 1}…`}
                          className="flex-1 min-w-0 px-2 py-1 rounded-lg bg-[#D1E2CE] dark:bg-[#0F1C14] border border-[#365B43] text-[#17281E] dark:text-[#EFE9DB] text-xs font-semibold outline-none focus:border-[#F3C454]"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            store.addWorldLandRegion(quickLandName.trim() || undefined);
                            setQuickLandName('');
                            setTool('terrain');
                          }}
                          className="px-2 py-1 rounded-lg bg-[#F3C454] border border-[#2F503B] text-[#171C18] text-[11px] font-black shrink-0"
                        >
                          + Land
                        </button>
                      </div>
                    ) : (
                      <div className="pt-1 border-t border-[#365B43]/60">
                        <button
                          type="button"
                          onClick={() => {
                            store.addLevel();
                            setLandMenuOpen(false);
                          }}
                          className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-xl text-left text-xs font-bold text-[#D97706] dark:text-[#F3C454] hover:bg-[#F3C454]/15"
                        >
                          <Plus size={13} />
                          <span>Add a level</span>
                        </button>
                      </div>
                    )}

                    {!isWorldMapScope && currentProject.levels.length > 1 && (
                      <button
                        type="button"
                        onClick={() => {
                          store.deleteCurrentLevel();
                          setLandMenuOpen(false);
                        }}
                        className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-xl text-left text-xs font-bold text-[#F2545B] hover:bg-[#F2545B]/15"
                      >
                        <Trash2 size={13} />
                        <span>Delete current level</span>
                      </button>
                    )}
                  </div>
                </>
              )}
            </div>
            </div>
          </div>

          {/* Prominent 2-row tall curved-edge Atmosphere button on the very right */}
          {!isWorldMapScope && (
            <button
              type="button"
              onClick={() => {
                if (store.activeWorldDomain === 'atmosphere') {
                  selectWorldDomain('select');
                } else {
                  selectWorldDomain('atmosphere');
                  publishGuidanceHint({
                    badge: 'Atmosphere',
                    title: 'Sky, Weather & Lighting',
                    detail: 'Pick an atmosphere category on the left and tune sky time, clouds, fog, rain, or sun rays on the right.',
                  });
                }
              }}
              aria-pressed={store.activeWorldDomain === 'atmosphere'}
              title="Open Atmosphere, Sky & Weather controls"
              className={`self-stretch shrink-0 min-w-[90px] sm:min-w-[104px] px-3 py-1.5 rounded-2xl border-[3px] flex flex-col items-center justify-center gap-0.5 transition-all ${
                store.activeWorldDomain === 'atmosphere'
                  ? 'bg-[#F3C454] border-[#2F503B] text-[#171C18] uppercase font-black'
                  : 'bg-[#17291E] hover:bg-[#1E3527] border-[#365B43] text-[#EFE9DB]'
              }`}
            >
              <AtmosphereButtonGraphic className="w-11 h-7 shrink-0" />
              <span className="text-[11px] font-extrabold tracking-tight leading-none">
                Atmosphere
              </span>
            </button>
          )}
        </div>

        <WorldGuidanceBanner
          visible={hintsEnabled}
          isWorldMapScope={isWorldMapScope}
          hasWorldTerrain={hasWorldTerrain}
          landCount={wmRegions.length}
          firstLandName={wmRegions[0]?.name}
          currentLandName={currentLevel.name}
          envType={envType}
          gameplayMode={currentLevel.gameplayMode}
          leftActiveTab={leftActiveTab}
          activeWorldDomain={store.activeWorldDomain}
          atmosphereSection={atmosphereSection}
          onDismiss={() => setHintsEnabled(false)}
          onJumpToLands={
            isWorldMapScope && hasWorldTerrain
              ? () => {
                  const target = wmRegions[0] ?? store.addWorldLandRegion('Land 1');
                  if (target) {
                    store.enterWorldEditorScope(target.levelId);
                  }
                }
              : undefined
          }
        />

        <div
          className="h-[420px] sm:h-[480px] lg:h-auto lg:flex-1 min-h-[280px] rounded-2xl overflow-hidden relative border-[3px] border-[#E0A82C] dark:border-[#F3C454] shadow-[0_5px_0_rgba(10,20,14,0.45)] bg-[#0B1E2D]"
        >
          {!store.isPlaying &&
            (store.worldViewMode === '2d' && envType === 'openWorld' ? (
              <Overview2DPainter
                store={store}
                activePlacementAssetId={activePlacementAssetId}
                isPlacingHero={activeTool === 'add' && dropPreset === 'heroStart'}
                syncedLandTool={syncedLandTool}
                onLandToolChange={(nextTool) => {
                  if (nextTool === 'plants') {
                    store.setActiveWorldDomain('flora');
                    setTool('terrain');
                    setBrush('scatterPlant');
                  } else if (nextTool === 'wildflowers') {
                    store.setActiveWorldDomain('flora');
                    setTool('terrain');
                    setBrush('scatterFlower');
                  } else if (nextTool === 'rocks') {
                    store.setActiveWorldDomain('flora');
                    setTool('terrain');
                    setBrush('scatterRock');
                  } else if (
                    nextTool === 'coniferWoods' ||
                    nextTool === 'deciduousWoods' ||
                    nextTool === 'bushes'
                  ) {
                    store.setActiveWorldDomain('flora');
                    setTool('terrain');
                    setBrush('scatterTree');
                  }
                }}
                syncedWorldMapSelectMode={worldMapSelectMode}
                onWorldMapSelectModeChange={setWorldMapSelectMode}
                hideWorldMapToolbar
                onPlacedHeroFrom2D={() => {
                  setDropPreset(null);
                  setTool('move');
                }}
                onPlaceCustomAssetAtWorldPoint={(assetId, wx, wz) => {
                  const bp = store.placeWorldPointBoardHelper(wx, wz);
                  placeCustomAssetAtPoint(assetId, bp);
                }}
                onSelectEntityFrom2D={(id) => {
                  store.setSelectedEntityID(id);
                  store.setActiveWorldDomain('select');
                }}
              />
            ) : !store.isPlaying ? (
              <WorldViewport3D
                project={currentProject}
                level={currentLevel}
                customAssets={store.customAssets}
                selectedEntityID={store.selectedEntityID}
                playerPin={store.playFromPoint}
                tool={activeTool}
                brush={brush}
                brushRadius={brushRadius}
                brushFalloff={store.terrainBrushFalloff}
                gridSnap={store.worldGridSnap}
                isPlacingBuildingBlock={
                  activeTool === 'add' && addPaletteMode === 'blocks' && !activePlaceFxTemplate
                }
                placementGhostSize={placementGhostSize}
                placementGhostRotation={placementGhostRotation}
                resolutionScale={store.viewportResolutionScale}
                shadowQuality={store.viewportShadowQuality}
                terrainQuality={store.terrainQuality}
                cameraAngleLocked={store.cameraAngleLocked}
                cameraFocusRequest={store.cameraFocusRequest}
                cameraPresetRequest={cameraPresetRequest}
                activeWorldDomain={store.activeWorldDomain}
                selectedWaterBodyId={store.selectedWaterBodyId}
                selectedCaveId={store.selectedCaveId}
                worldMap={wm}
                worldEditorScope={isWorldMapScope ? 'worldMap' : currentLevel.id}
                activeWorldRegionCode={store.activeWorldRegionCode}
                worldMapBrushMode={store.worldMapBrushMode}
                selectedWorldLandCode={store.selectedWorldLandCode}
                renderPaused={
                  store.isPlaying ||
                  store.treeMakerOpen ||
                  store.showingTextureStudio ||
                  store.objectMakerOpen ||
                  store.plantMakerOpen ||
                  store.characterMakerOpen ||
                  store.monsterMakerOpen ||
                  store.vertexPaintTarget !== null ||
                  store.attributeModifierTarget !== null ||
                  showingMap ||
                  store.showingSkybox ||
                  store.showingPostFx
                }
                buildingCurveGuide={
                  activeTool === 'add' && addPaletteMode === 'blocks' && curveGuideEnabled
                    ? {
                        enabled: true,
                        curve: buildingCurve,
                        blockCount: curveBlockCount,
                        blockSize: placementGhostSize,
                        elevationY: 0,
                        pickMode: curvePickMode,
                      }
                    : null
                }
                onPickBuildingCurvePoint={handlePickBuildingCurvePoint}
                onDropCustomAsset={placeCustomAssetAtPoint}
                onDropHero={(pos) => {
                  store.updateLevel('place hero start', (lvl) => ({
                    ...lvl,
                    hasStart: true,
                    startPoint: pos,
                  }));
                  store.moveEntity(HERO_START_ENTITY_ID, pos, true);
                  store.setSelectedEntityID(HERO_START_ENTITY_ID);
                  setDropPreset(null);
                  setTool('move');
                  store.setActiveWorldDomain('select');
                }}
                onSelectEntity={(id) => {
                  store.setSelectedEntityID(id);
                  if (id) store.setActiveWorldDomain('select');
                }}
                onSelectWaterBody={(id) => {
                  store.setSelectedWaterBodyId(id);
                  if (id) {
                    store.setSelectedEntityID(null);
                    store.setActiveWorldDomain('water');
                  }
                }}
                onSelectCave={(id) => {
                  store.setSelectedCaveId(id);
                  if (id) {
                    store.setSelectedEntityID(null);
                    store.setActiveWorldDomain('caves');
                  }
                }}
                onSelectWorldLandFrom3D={(code) => {
                  store.setSelectedWorldLandCode(code);
                }}
                onMoveEntity={(id, pos, elev) => store.moveEntity(id, pos, false, elev)}
                onRotateEntity={(id, deg) => {
                  const rounded = Math.round(deg);
                  if (id === HERO_START_ENTITY_ID) {
                    store.rotateHeroStart(rounded, false);
                    return;
                  }
                  store.updateEntity(
                    id,
                    'rotate item',
                    (e) => ({ ...e, rotation: rounded }),
                    false
                  );
                  if (keepToolAdjustments && id === store.selectedEntityID) {
                    const ent = currentLevel.entities.find((item) => item.id === id);
                    if (ent && (ent.buildingBlock || ent.kind === 'door')) {
                      setActiveBlockAdjustments((prev) => ({ ...prev, rotation: rounded }));
                    }
                  }
                }}
                onRotateActiveTool={(deltaDeg) => {
                  if (!keepToolAdjustments) setKeepToolAdjustments(true);
                  setActiveBlockAdjustments((prev) => ({
                    ...prev,
                    rotation: (Math.round((prev.rotation + deltaDeg) / 45) * 45 + 360) % 360,
                  }));
                }}
                onScaleEntity={(id, sc) => {
                  store.updateEntity(id, 'resize item', (e) => ({ ...e, scale: sc }), false);
                  if (keepToolAdjustments && id === store.selectedEntityID) {
                    const ent = currentLevel.entities.find((item) => item.id === id);
                    if (ent && (ent.buildingBlock || ent.kind === 'door')) {
                      setActiveBlockAdjustments((prev) => ({ ...prev, scale: sc }));
                    }
                  }
                }}
                onWorldMapBrushStroke={(x, z, meta) =>
                  store.applyWorldMapBrushStroke(
                    store.worldMapBrushMode,
                    x,
                    z,
                    brushRadius,
                    meta?.isStart ?? false,
                    meta?.isStart ?? false
                  )
                }
                brushStrength={store.terrainBrushStrength}
                onBrushStroke={(x, z, meta) => {
                  const floraCfg = resolveFloraScatterSettings(
                    currentLevel.terrain?.floraScatterSettings
                  );
                  const activeFlowerKeys = getActiveFlowerVariantKeys(floraCfg);
                  const activePlantKeys = getActivePlantVariantKeys(floraCfg);
                  store.applyBrush(
                    brush,
                    x,
                    z,
                    brushRadius,
                    meta?.isStart ?? false,
                    brush === 'scatterCustom' ? activeScatterAssetId : undefined,
                    {
                      strength: store.terrainBrushStrength,
                      falloff: store.terrainBrushFalloff,
                      flattenHeight:
                        store.terrainFlattenHeight !== null
                          ? store.terrainFlattenHeight
                          : meta?.sampledHeight,
                      ...(brush === 'scatterRock' ? { rockConfig: floraCfg.rocks } : {}),
                      ...(brush === 'scatterFlower'
                        ? {
                            botanicalVariantKey: activeFlowerKeys[0],
                            botanicalVariantKeys: activeFlowerKeys,
                          }
                        : {}),
                      ...(brush === 'scatterPlant'
                        ? {
                            botanicalVariantKey: activePlantKeys[0],
                            botanicalVariantKeys: activePlantKeys,
                          }
                        : {}),
                    }
                  );
                }}
                onCommitCaveStroke={(stroke) => store.commitCaveStroke(stroke)}
                fxBurstSignal={fxBurstSignal}
                fxPaused={store.isPlaying}
                draggingFxTemplate={
                  draggingFxTemplate
                    ? {
                        id: draggingFxTemplate.id,
                        name: draggingFxTemplate.name,
                        accentHex: draggingFxTemplate.accentHex,
                      }
                    : null
                }
                onDropFxTemplate={handleDropFxTemplate}
                onDropPlatformerModule={placePlatformerModuleAtPoint}
                onAddAtPoint={(pos, elev) => {
                  if (activePlaceFxTemplate) {
                    store.addFxTemplateAtPoint(activePlaceFxTemplate, pos);
                    setPlaceFxTemplateId(null);
                    setTool('move');
                  } else if (placePlatformerModuleId) {
                    placePlatformerModuleAtPoint(placePlatformerModuleId, pos, elev);
                  } else if (activePlacementAssetId) {
                    placeCustomAssetAtPoint(activePlacementAssetId, pos, elev);
                  } else if (addPaletteMode === 'blocks') {
                    if (keepToolAdjustments) {
                      const isDoor =
                        activeBuildShape === 'door' || activeBuildShape === 'rusticDoor';
                      const bbPatch: Partial<BuildingBlockConfig> = !isDoor
                        ? {
                            ...(activeBlockAdjustments.scaleX !== 1
                              ? { scaleX: activeBlockAdjustments.scaleX }
                              : {}),
                            ...(activeBlockAdjustments.scaleY !== 1
                              ? { scaleY: activeBlockAdjustments.scaleY }
                              : {}),
                            ...(activeBlockAdjustments.scaleZ !== 1
                              ? { scaleZ: activeBlockAdjustments.scaleZ }
                              : {}),
                            ...(activeBlockAdjustments.edgeWear > 0 ||
                            activeBuildMaterial === 'sandstone'
                              ? { edgeWear: activeBlockAdjustments.edgeWear }
                              : {}),
                            ...(activeBuildShape === 'archway' && activeBlockAdjustments.archStyle
                              ? { archStyle: activeBlockAdjustments.archStyle }
                              : {}),
                            ...(activeBuildShape === 'windowWall' &&
                            activeBlockAdjustments.windowStyle
                              ? { windowStyle: activeBlockAdjustments.windowStyle }
                              : {}),
                            ...(activeBuildShape === 'roofAFrame' ||
                            activeBuildShape === 'roofSlope'
                              ? {
                                  ...(activeBlockAdjustments.roofStyle
                                    ? { roofStyle: activeBlockAdjustments.roofStyle }
                                    : {}),
                                  ...(activeBlockAdjustments.roofMedievalTruss !== undefined
                                    ? {
                                        roofMedievalTruss: activeBlockAdjustments.roofMedievalTruss,
                                      }
                                    : {}),
                                }
                              : {}),
                            ...(activeBuildShape === 'roofGable' &&
                            activeBlockAdjustments.roofMedievalTruss !== undefined
                              ? { roofMedievalTruss: activeBlockAdjustments.roofMedievalTruss }
                              : {}),
                            ...(activeBuildShape === 'fence' && activeBlockAdjustments.fenceStyle
                              ? { fenceStyle: activeBlockAdjustments.fenceStyle }
                              : {}),
                            ...((activeBuildShape === 'beamLarge' ||
                              activeBuildShape === 'beamSmall' ||
                              activeBuildShape === 'plankTrim') &&
                            activeBlockAdjustments.beamOrientation
                              ? { beamOrientation: activeBlockAdjustments.beamOrientation }
                              : {}),
                          }
                        : {};
                      store.addBuildingBlockEntity(activeBuildShape, activeBuildMaterial, pos, {
                        elevationY: elev,
                        rotation: activeBlockAdjustments.rotation,
                        scale: activeBlockAdjustments.scale,
                        ...(isDoor && activeBlockAdjustments.doorConfig
                          ? {
                              doorConfig: {
                                ...activeBlockAdjustments.doorConfig,
                                frameMaterial: activeBuildMaterial,
                              },
                            }
                          : { buildingBlockPatch: bbPatch }),
                        ...(activeBlockAdjustments.materialVariant
                          ? { materialVariant: { ...activeBlockAdjustments.materialVariant } }
                          : {}),
                      });
                    } else {
                      store.addBuildingBlockEntity(activeBuildShape, activeBuildMaterial, pos, {
                        elevationY: elev,
                      });
                    }
                  } else if (dropCustomAssetId) {
                    placeCustomAssetAtPoint(dropCustomAssetId, pos, elev);
                  } else if (dropPreset === 'heroStart') {
                    store.moveEntity(HERO_START_ENTITY_ID, pos, true);
                    store.setSelectedEntityID(HERO_START_ENTITY_ID);
                    store.setActiveWorldDomain('select');
                    setDropPreset(null);
                    setTool('move');
                  } else if (dropPreset === 'savePlinth') {
                    const created = store.addEntity(
                      'checkpoint',
                      'Save Plinth',
                      pos,
                      currentProject.savePlinthAssetId
                    );
                    if (created) {
                      store.updateEntity(
                        created.id,
                        'configure save plinth',
                        (ent) => ({ ...ent, propPreset: 'savePlinth' }),
                        false
                      );
                    }
                    setDropPreset(null);
                    setTool('move');
                  } else {
                    const meta = EntityKindMeta[dropKind];
                    store.addEntity(dropKind, meta.defaultName, pos);
                    setTool('move');
                  }
                }}
              />
            ) : null)}
        </div>

        {/* Bottom Drawn-Icon World Map Dock OR Land Precision Bar */}
        {isWorldMapScope ? (
          <div className="shrink-0 w-full grid grid-cols-3 sm:grid-cols-6 gap-2.5 pt-0.5 pb-1">
            {(() => {
              const selectedColorRegion =
                wmRegions.find((r) => r.code === store.selectedWorldLandCode) ?? wmRegions[0] ?? null;
              const is2D = store.worldViewMode === '2d';
              const isTerrainActive =
                !worldMapSelectMode && (is2D || activeTool === 'terrain') && store.worldMapBrushMode === 'terrain';
              const isOceanActive =
                !worldMapSelectMode &&
                (is2D || activeTool === 'terrain') &&
                store.worldMapBrushMode === 'eraseTerrain';
              const isColorLandActive =
                !worldMapSelectMode &&
                (is2D || activeTool === 'terrain') &&
                store.worldMapBrushMode === 'paintLand';
              const isPickActive =
                worldMapSelectMode || (!is2D && activeTool !== 'terrain');
              const isClearActive =
                !worldMapSelectMode &&
                (is2D || activeTool === 'terrain') &&
                store.worldMapBrushMode === 'clearLand';

              const activateBrush = (mode: 'terrain' | 'eraseTerrain' | 'paintLand' | 'clearLand', title: string, detail: string) => {
                setWorldMapSelectMode(false);
                store.setWorldMapBrushMode(mode);
                setTool('terrain');
                publishGuidanceHint({ badge: 'World Map', title, detail });
              };

              return (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      activateBrush(
                        'terrain',
                        'Paint Land Brush',
                        'Drag across the blue ocean to draw golden islands and continents.'
                      )
                    }
                    className={`w-full min-w-0 px-2 py-2.5 rounded-2xl flex flex-col items-center justify-center gap-1 ${EMBOSSED_TAB_BASE} ${
                      isTerrainActive ? EMBOSSED_TAB_YELLOW : EMBOSSED_TAB_DARKER
                    }`}
                  >
                    <DrawnPaintLandIcon size={24} />
                    <span className="text-xs leading-none truncate max-w-full">Paint Land</span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      activateBrush(
                        'eraseTerrain',
                        'Carve Ocean Brush',
                        'Drag over land to carve lakes, bays, or coastlines back into water.'
                      )
                    }
                    className={`w-full min-w-0 px-2 py-2.5 rounded-2xl flex flex-col items-center justify-center gap-1 ${EMBOSSED_TAB_BASE} ${
                      isOceanActive ? EMBOSSED_TAB_YELLOW : EMBOSSED_TAB_DARKER
                    }`}
                  >
                    <DrawnOceanEraseIcon size={24} />
                    <span className="text-xs leading-none truncate max-w-full">Ocean</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      const target = selectedColorRegion ?? store.addWorldLandRegion('Land 1');
                      if (target) {
                        store.setSelectedWorldLandCode(target.code);
                        activateBrush(
                          'paintLand',
                          `Coloring ${target.name}`,
                          'Brush over golden land to paint where this Land belongs.'
                        );
                      }
                    }}
                    className={`w-full min-w-0 px-2 py-2.5 rounded-2xl flex flex-col items-center justify-center gap-1 ${EMBOSSED_TAB_BASE} ${
                      isColorLandActive ? EMBOSSED_TAB_YELLOW : EMBOSSED_TAB_DARKER
                    }`}
                  >
                    <DrawnFlagLandIcon
                      size={24}
                      accent={selectedColorRegion?.colorHex || '#2BB673'}
                    />
                    <span className="text-xs leading-none truncate max-w-full">
                      {selectedColorRegion ? selectedColorRegion.name : 'Color Land'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setWorldMapSelectMode(true);
                      setTool('move');
                      publishGuidanceHint({
                        badge: 'World Map',
                        title: 'Pick Land Tool',
                        detail: 'Click any Land to inspect it, or double-click a Land to build inside it.',
                      });
                    }}
                    className={`w-full min-w-0 px-2 py-2.5 rounded-2xl flex flex-col items-center justify-center gap-1 ${EMBOSSED_TAB_BASE} ${
                      isPickActive ? EMBOSSED_TAB_YELLOW : EMBOSSED_TAB_DARKER
                    }`}
                  >
                    <DrawnPickHandIcon size={24} />
                    <span className="text-xs leading-none truncate max-w-full">Pick Land</span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      activateBrush(
                        'clearLand',
                        'Clear Land Tint',
                        'Brush over a colored Land to turn it back into plain golden terrain.'
                      )
                    }
                    className={`w-full min-w-0 px-2 py-2.5 rounded-2xl flex flex-col items-center justify-center gap-1 ${EMBOSSED_TAB_BASE} ${
                      isClearActive ? EMBOSSED_TAB_YELLOW : EMBOSSED_TAB_DARKER
                    }`}
                  >
                    <DrawnClearTintIcon size={24} />
                    <span className="text-xs leading-none truncate max-w-full">Clear Tint</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      const created = store.addWorldLandRegion();
                      if (created) {
                        setWorldMapSelectMode(false);
                        setTool('terrain');
                        publishGuidanceHint({
                          badge: 'New Land',
                          title: `Created ${created.name}!`,
                          detail: 'Brush across your islands to paint where this new Land lives.',
                        });
                      }
                    }}
                    className={`w-full min-w-0 px-2 py-2.5 rounded-2xl flex flex-col items-center justify-center gap-1 ${EMBOSSED_TAB_BASE} ${EMBOSSED_TAB_DARKER}`}
                  >
                    <DrawnAddIslandIcon size={24} />
                    <span className="text-xs font-extrabold leading-none text-[#1C985D] dark:text-[#74C08E] truncate max-w-full">
                      + New Land
                    </span>
                  </button>
                </>
              );
            })()}
          </div>
        ) : (
        <div className="shrink-0 space-y-1.5">
          <div className={`flex flex-wrap items-center justify-between gap-2 px-2.5 py-1.5 rounded-2xl ${EMBOSSED_PANEL_CLASS}`}>
            {/* Transform & Drop Tools */}
            <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#D1E2CE] dark:bg-[#0F1C14] border-2 border-[#365B43]">
              {(
                [
                  { id: 'move', label: 'Move', Icon: Move, hint: 'Click any prop, character, or building in the scene and drag to reposition it (hold Alt/Shift for height).' },
                  { id: 'rotate', label: 'Turn', Icon: RotateCw, hint: 'Click an item and drag horizontally or adjust Yaw on the right to rotate it.' },
                  { id: 'scale', label: 'Resize', Icon: Scaling, hint: 'Select an item and drag or use the right panel Size sliders to scale it up or down.' },
                  { id: 'add', label: 'Drop', Icon: Plus, hint: 'Pick a quick item below or drag any asset from Props & Cast on the left, then click the scene to place.' },
                ] as const
              ).map((t) => {
                const Icon = t.Icon;
                const active = activeTool === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      setTool(t.id);
                      if (t.id !== 'add') {
                        setPlaceFxTemplateId(null);
                        setActivePlacementAssetId(null);
                        setDropPreset(null);
                        setPlacePlatformerModuleId(null);
                        if (
                          store.activeWorldDomain !== 'buildings' &&
                          store.activeWorldDomain !== 'platformerKit'
                        ) {
                          store.setActiveWorldDomain('select');
                        }
                      } else {
                        setAddPaletteMode('entities');
                      }
                      publishGuidanceHint({
                        badge: 'Viewport Tool',
                        title: `${t.label} Tool`,
                        detail: t.hint,
                      });
                    }}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs whitespace-nowrap ${EMBOSSED_TAB_BASE} ${
                      active ? EMBOSSED_TAB_YELLOW : EMBOSSED_TAB_DARKER
                    }`}
                  >
                    <Icon size={13} />
                    <span>{t.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Active Brush Quick Size (when sculpting terrain) + Snap */}
            <div className="flex flex-wrap items-center gap-2">
              {activeTool === 'terrain' && (envType === 'openWorld' || isOrganicSideScroller) && (
                <div className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-[#D1E2CE] dark:bg-[#0F1C14] border-2 border-[#365B43] text-xs font-extrabold">
                  <span className="text-slate-700 dark:text-[#9CB0A3]">Brush</span>
                  <input
                    type="range"
                    min={4}
                    max={48}
                    step={2}
                    value={brushRadius}
                    onPointerDown={() =>
                      publishGuidanceHint({
                        badge: 'Brush Size',
                        title: `Terrain Brush Radius (${brushRadius}m)`,
                        detail: 'Slide left for fine paths and detail carving, or right for broad hills, lakes, and meadows.',
                      })
                    }
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setBrushRadius(val);
                      publishGuidanceHint({
                        badge: 'Brush Size',
                        title: `Terrain Brush Radius (${val}m)`,
                        detail: 'Slide left for fine paths and detail carving, or right for broad hills, lakes, and meadows.',
                      });
                    }}
                    className="w-20 accent-[#F3C454]"
                  />
                  <span className="tabular-nums w-9 text-right text-amber-700 dark:text-[#F3C454]">
                    {brushRadius}m
                  </span>
                </div>
              )}

              <div className="inline-flex items-center gap-0.5 p-1 rounded-xl bg-[#D1E2CE] dark:bg-[#0F1C14] border-2 border-[#365B43]">
                <span className="px-2 text-[11px] font-extrabold text-slate-600 dark:text-[#9CB0A3]">Snap</span>
                {([0, 0.5, 1, 2] as const).map((snapVal) => (
                  <button
                    key={snapVal}
                    type="button"
                    onClick={() => {
                      store.setWorldGridSnap(snapVal);
                      publishGuidanceHint({
                        badge: 'Grid Snap',
                        title: snapVal === 0 ? 'Free Placement (Snap Off)' : `Grid Snap: ${snapVal}m`,
                        detail:
                          snapVal === 0
                            ? 'Place walls, props, and platforms smoothly anywhere without grid locking.'
                            : `Snapping moved and dropped items every ${snapVal}m so structures align cleanly.`,
                      });
                    }}
                    className={`px-2 py-1 rounded-lg text-[11px] font-extrabold transition-colors ${
                      store.worldGridSnap === snapVal
                        ? 'bg-[#F3C454] text-[#171C18]'
                        : 'text-slate-600 dark:text-[#9CB0A3] hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {snapVal === 0 ? 'Off' : `${snapVal}m`}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Contextual Building Kit Tray (3D Land Edit mode only) */}
          {!isWorldMapScope &&
            store.worldViewMode === '3d' &&
            (store.activeWorldDomain === 'buildings' ||
              (activeTool === 'add' && addPaletteMode === 'blocks' && !activePlaceFxTemplate)) && (
            <div className="rounded-2xl bg-[#D1E2CE] dark:bg-[#0F1C14] border-2 border-[#365B43] p-2 space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-1.5">
                <div className="flex flex-wrap items-center gap-1">
                  {BUILDING_MATERIALS.map((mat) => (
                    <button
                      key={mat.id}
                      type="button"
                      onClick={() => setActiveBuildMaterial(mat.id)}
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10px] font-bold border-2 ${
                        activeBuildMaterial === mat.id
                          ? 'border-[#2F503B] bg-[#F3C454] text-[#171C18]'
                          : 'border-[#365B43] bg-[#E6F0E4] dark:bg-[#1B2F23] text-[#3C5C47] dark:text-[#A4BFA9]'
                      }`}
                    >
                      <span
                        className="w-2.5 h-2.5 rounded-sm border border-black/25 shrink-0"
                        style={{ backgroundColor: mat.swatch }}
                      />
                      <span>{mat.label}</span>
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => toggleKeepToolAdjustments()}
                    className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-extrabold border-2 ${
                      keepToolAdjustments
                        ? 'bg-[#F3C454] border-[#2F503B] text-[#171C18]'
                        : 'bg-[#E6F0E4] dark:bg-[#1B2F23] border-[#365B43] text-[#3C5C47] dark:text-[#A4BFA9]'
                    }`}
                  >
                    <SlidersHorizontal size={11} />
                    <span>Keep: {keepToolAdjustments ? 'ON' : 'OFF'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setCurveGuideEnabled((v) => !v)}
                    className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-extrabold border-2 ${
                      curveGuideEnabled
                        ? 'bg-[#2BB673] border-[#264733] text-white'
                        : 'bg-[#E6F0E4] dark:bg-[#1B2F23] border-[#365B43] text-[#3C5C47] dark:text-[#A4BFA9]'
                    }`}
                  >
                    <Spline size={11} />
                    <span>Curve ({Math.round(computeCurveLength(buildingCurve))}m)</span>
                  </button>
                </div>
              </div>

              <div className="flex gap-1 overflow-x-auto pb-0.5 maker-scroll">
                {BUILDING_SHAPES.map((shape) => (
                  <button
                    key={shape.id}
                    type="button"
                    onClick={() => {
                      setActiveBuildShape(shape.id);
                      setAddPaletteMode('blocks');
                      setTool('add');
                    }}
                    className={`shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-[11px] font-bold border-2 ${
                      activeBuildShape === shape.id
                        ? 'bg-[#F3C454] text-[#171C18] border-[#2F503B]'
                        : 'bg-[#E6F0E4] dark:bg-[#1B2F23] border-[#365B43] text-[#17281E] dark:text-[#DCE8DC]'
                    }`}
                  >
                    <Box size={11} />
                    <span>{shape.label}</span>
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => {
                    setActiveBuildShape('rusticDoor');
                    setAddPaletteMode('blocks');
                    setTool('add');
                  }}
                  className={`shrink-0 px-2.5 py-1 rounded-xl text-[11px] font-bold border-2 ${
                    activeBuildShape === 'rusticDoor'
                      ? 'bg-[#F3C454] text-[#171C18] border-[#2F503B]'
                      : 'bg-[#E6F0E4] dark:bg-[#1B2F23] border-[#365B43] text-[#17281E] dark:text-[#DCE8DC]'
                  }`}
                >
                  Rustic Door
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveBuildShape('door');
                    setAddPaletteMode('blocks');
                    setTool('add');
                  }}
                  className={`shrink-0 px-2.5 py-1 rounded-xl text-[11px] font-bold border-2 ${
                    activeBuildShape === 'door'
                      ? 'bg-[#2BB673] text-white border-[#264733]'
                      : 'bg-[#E6F0E4] dark:bg-[#1B2F23] border-[#365B43] text-[#17281E] dark:text-[#DCE8DC]'
                  }`}
                >
                  Modular Door
                </button>
              </div>
            </div>
          )}

          {/* Contextual Entity Quick-Drop Strip */}
          {!isWorldMapScope &&
            activeTool === 'add' &&
            addPaletteMode === 'entities' &&
            !placePlatformerModuleId &&
            !activePlaceFxTemplate &&
            store.activeWorldDomain !== 'buildings' && (
              <div className="rounded-2xl bg-[#D1E2CE] dark:bg-[#0F1C14] border-2 border-[#365B43] p-2 flex gap-1.5 overflow-x-auto maker-scroll">
                <button
                  type="button"
                  onClick={() => {
                    setDropCustomAssetId('');
                    setActivePlacementAssetId(null);
                    setDropPreset('heroStart');
                  }}
                  className={`shrink-0 inline-flex items-center gap-1.5 pl-1 pr-2.5 py-0.5 rounded-xl text-[11px] font-bold border-2 ${
                    dropPreset === 'heroStart'
                      ? 'bg-[#F3C454] text-[#171C18] border-[#2F503B]'
                      : 'bg-[#F3C454]/15 text-[#8B5E00] dark:text-[#F3C454] border-[#F3C454]/45'
                  }`}
                >
                  <AssetThumbnail
                    customAsset={heroCustomAsset}
                    hero={{
                      body: currentProject.heroBody,
                      colors: currentProject.heroColors,
                    }}
                    size={20}
                    rounded="rounded-lg"
                  />
                  <span>Hero ({currentProject.heroName})</span>
                </button>
                {DropKinds.map((k) => {
                  const meta = EntityKindMeta[k];
                  const active = !dropCustomAssetId && !dropPreset && dropKind === k;
                  return (
                    <button
                      key={k}
                      type="button"
                      onClick={() => {
                        setDropCustomAssetId('');
                        setDropPreset(null);
                        setActivePlacementAssetId(null);
                        setDropKind(k);
                      }}
                      className={`shrink-0 inline-flex items-center gap-1.5 pl-1 pr-2.5 py-0.5 rounded-xl text-[11px] font-bold border-2 ${
                        active
                          ? 'bg-[#F3C454] text-[#171C18] border-[#2F503B]'
                          : 'bg-[#E6F0E4] dark:bg-[#1B2F23] border-[#365B43] text-[#17281E] dark:text-[#DCE8DC]'
                      }`}
                    >
                      <AssetThumbnail kind={k} size={20} rounded="rounded-lg" />
                      <span>{meta.defaultName}</span>
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => {
                    setDropCustomAssetId('');
                    setActivePlacementAssetId(null);
                    setDropKind('checkpoint');
                    setDropPreset('savePlinth');
                  }}
                  className={`shrink-0 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-[11px] font-bold border-2 ${
                    dropPreset === 'savePlinth'
                      ? 'bg-[#2BB673] text-white border-[#264733]'
                      : 'bg-[#2BB673]/15 text-[#15803D] dark:text-[#6EE7B7] border-[#2BB673]/40'
                  }`}
                >
                  <Compass size={13} />
                  <span>Save Plinth</span>
                </button>
              </div>
            )}

          {!isWorldMapScope &&
            envType !== 'sideScroller' &&
            store.worldViewMode === '3d' &&
            (store.activeWorldDomain === 'platformerKit' ||
              (activeTool === 'add' && Boolean(placePlatformerModuleId))) && (
            <PlatformerKitPanel
              activeModuleId={placePlatformerModuleId}
              onSelectPlaceModule={(spec) => {
                if (spec) {
                  setPlaceFxTemplateId(null);
                  setActivePlacementAssetId(null);
                  setDropPreset(null);
                  setAddPaletteMode('entities');
                  setPlacePlatformerModuleId(spec.id);
                  setTool('add');
                } else {
                  setPlacePlatformerModuleId(null);
                  setTool('move');
                }
              }}
              onQuickPlaceCenter={(spec) => {
                const bx = 0.44 + Math.random() * 0.12;
                const bz = 0.44 + Math.random() * 0.12;
                placePlatformerModuleAtPoint(spec.id, { x: bx, y: bz });
              }}
              onClose={() => {
                setPlacePlatformerModuleId(null);
                store.setActiveWorldDomain('select');
                setTool('move');
              }}
            />
          )}

          {!isWorldMapScope && store.showingFxLibrary && (
            <FxLibraryPanel
              templates={allFxTemplates}
              activePlaceTemplateId={placeFxTemplateId}
              wideMode={!showLeftPanel}
              onSelectPlaceTemplate={(tpl) => {
                if (tpl) {
                  setPlaceFxTemplateId(tpl.id);
                  setTool('add');
                } else {
                  setPlaceFxTemplateId(null);
                  setTool('move');
                }
              }}
              onQuickPlaceCenter={(tpl) => {
                store.addFxTemplateAtPoint(tpl, {
                  x: 0.44 + Math.random() * 0.12,
                  y: 0.44 + Math.random() * 0.12,
                });
                setPlaceFxTemplateId(null);
                setTool('move');
              }}
              onDragStartTemplate={(tpl) => setDraggingFxTemplate(tpl)}
              onDragEndTemplate={() => setDraggingFxTemplate(null)}
              onDeleteCustomTemplate={handleDeleteCustomFxTemplate}
              onClose={() => store.setShowingFxLibrary(false)}
            />
          )}
        </div>
        )}
      </main>

      {/* Right Contextual World Domain / Entity Inspector */}
      <WorldDomainInspector
        store={store}
        activeTool={activeTool}
        setTool={setTool}
        brush={brush}
        setBrush={setBrush}
        brushRadius={brushRadius}
        setBrushRadius={setBrushRadius}
        activeScatterAssetId={activeScatterAssetId}
        setScatterAssetId={setScatterAssetId}
        addPaletteMode={addPaletteMode}
        activeBuildShape={activeBuildShape}
        setActiveBuildShape={setActiveBuildShape}
        activeBuildMaterial={activeBuildMaterial}
        setActiveBuildMaterial={setActiveBuildMaterial}
        keepToolAdjustments={keepToolAdjustments}
        toggleKeepToolAdjustments={toggleKeepToolAdjustments}
        activeBlockAdjustments={activeBlockAdjustments}
        setActiveBlockAdjustments={setActiveBlockAdjustments}
        captureEntityIntoActiveTool={captureEntityIntoActiveTool}
        curveGuideEnabled={curveGuideEnabled}
        setCurveGuideEnabled={setCurveGuideEnabled}
        buildingCurve={buildingCurve}
        setBuildingCurve={setBuildingCurve}
        curveSpan={curveSpan}
        setCurveSpan={setCurveSpan}
        curveBend={curveBend}
        setCurveBend={setCurveBend}
        curvePickMode={curvePickMode}
        setCurvePickMode={setCurvePickMode}
        curveBlockCount={curveBlockCount}
        setCurveBlockCount={setCurveBlockCount}
        applyBuildingCurvePreset={applyBuildingCurvePreset}
        handleStampBuildingCurveBlocks={handleStampBuildingCurveBlocks}
        placementGhostSize={placementGhostSize}
        onOpenChatBubbleForEntity={(entityId) => setChatBubbleTargetId(entityId)}
        onTriggerFxBurst={triggerFxBurst}
        onSaveEntityToFxLibrary={handleSaveEntityToFxLibrary}
        onAddVistaItem={handleAddVistaItem}
        atmosphereSection={atmosphereSection}
        allFxTemplates={allFxTemplates}
        placeFxTemplateId={placeFxTemplateId}
        onSelectPlaceFxTemplate={(tpl) => {
          if (tpl) {
            setPlaceFxTemplateId(tpl.id);
            setTool('add');
          } else {
            setPlaceFxTemplateId(null);
            setTool('move');
          }
        }}
        onQuickPlaceFxCenter={(tpl) => {
          store.addFxTemplateAtPoint(tpl, {
            x: 0.44 + Math.random() * 0.12,
            y: 0.44 + Math.random() * 0.12,
          });
          setPlaceFxTemplateId(null);
          setTool('move');
        }}
        onDragStartFxTemplate={(tpl) => setDraggingFxTemplate(tpl)}
        onDragEndFxTemplate={() => setDraggingFxTemplate(null)}
        isPlacingHero={activeTool === 'add' && dropPreset === 'heroStart'}
        onStartPlaceHero={() => focusHeroStart(true)}
      />

      {showingMap && (
        <LevelMapModal
          level={currentLevel}
          selectedEntityID={store.selectedEntityID}
          onSelectEntity={(id) => store.setSelectedEntityID(id)}
          onMoveEntity={(id, pos) => store.moveEntity(id, pos, true)}
          onClose={() => setShowingMap(false)}
        />
      )}

      {chatBubbleTargetId !== null && (
        <ChatBubbleStudioModal
          store={store}
          initialTarget={chatBubbleTargetId}
          onClose={() => setChatBubbleTargetId(null)}
        />
      )}
    </div>
  );
};
