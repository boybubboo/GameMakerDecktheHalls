import { evaluateBrushFalloff, organicMossPatch, quinticSmooth } from './core';
import type {
  CaveGrotto,
  CaveTunnelNode,
  RockScatterStyleConfig,
  RockShapeKind,
  RockSizeClass,
  ScatterItem,
  TerrainBrush,
  TerrainBrushEdgeStyle,
  TerrainBrushFalloff,
  TerrainBrushOptions,
  TerrainData,
  TerrainTexturePaletteSettings,
  TerrainTextureSlotId,
} from '../../types/maker';
import {
  applyProceduralTerrainStamp,
} from '../world/proceduralTerrain';
import {
  createDefaultDirtAndRoadConfig,
  createDefaultWaterBodies,
  normalizeCaveGrotto,
  IslandTerrain,
  IslandRiver,
  getTerrainRadius,
  uid,
  ensureUpgradedTerrain,
  sampleTerrainHeight,
  packTerrainWeathering,
  unpackTerrainWeathering,
  resolveTexturePaletteSettings,
} from './core';

function evaluateBrushEdgeOrganicNoise(
  vx: number,
  vz: number,
  x: number,
  z: number,
  normDist: number,
  brush: TerrainBrush,
  styleSetting: TerrainBrushEdgeStyle,
  edgeNoise: number,
  edgeSpread: number
): boolean {
  if (normDist > 1.0) return false;
  const resolvedStyle: Exclude<TerrainBrushEdgeStyle, 'auto'> =
    styleSetting !== 'auto'
      ? styleSetting
      : brush === 'paintGrass' || brush === 'paintTallGrass'
      ? 'bladed'
      : brush === 'paintRock' || brush === 'weatherCracks'
      ? 'craggy'
      : brush === 'paintMoss' ||
        brush === 'weatherMoss' ||
        brush === 'paintClumpyDirt' ||
        brush === 'paintCobble' ||
        brush === 'paintLeaves'
      ? 'clumpy'
      : 'feathered';

  if (resolvedStyle === 'sharp' || edgeNoise <= 0.02) {
    return normDist <= 1.0 - edgeSpread * 0.08;
  }

  const innerCore = Math.max(0.18, 0.78 - edgeSpread * 0.48);
  if (normDist <= innerCore) return true;

  const edgeU = (normDist - innerCore) / Math.max(0.05, 1.0 - innerCore);
  const angle = Math.atan2(vz - z, vx - x);
  let pattern = 0.5;

  if (resolvedStyle === 'bladed') {
    // Radiating grass-tuft blade fringes along the outer perimeter
    const blade1 = Math.sin(angle * 19 + vx * 0.65 - vz * 0.55);
    const blade2 = Math.cos(angle * 31 - vx * 1.15 + vz * 0.95);
    const tuft = (organicMossPatch(vx * 0.42, vz * 0.42) + 1) * 0.5;
    pattern = Math.max(0, Math.min(1, 0.52 + blade1 * 0.28 + blade2 * 0.18 + (tuft - 0.5) * 0.25));
  } else if (resolvedStyle === 'craggy') {
    // Angular stepped rock-facet edges
    const facet1 = Math.abs(Math.sin(vx * 0.52 + vz * 0.38) - Math.cos(vx * 0.35 - vz * 0.61));
    const facet2 = Math.sign(Math.sin(angle * 7 + vx * 0.25)) * 0.22;
    pattern = Math.max(0, Math.min(1, 0.35 + facet1 * 0.45 + facet2));
  } else if (resolvedStyle === 'clumpy') {
    // Rounded organic moss, soil, and pebble cluster lobes
    const lobe1 = (organicMossPatch(vx * 0.36, vz * 0.36) + 1) * 0.5;
    const lobe2 = (Math.sin(vx * 0.75) * Math.cos(vz * 0.75) + 1) * 0.5;
    pattern = lobe1 * 0.68 + lobe2 * 0.32;
  } else {
    // Soft feathered dithered edge
    const softNoise = (organicMossPatch(vx * 0.55, vz * 0.55) + 1) * 0.5;
    const fine = (Math.sin(vx * 1.9 + vz * 1.7) * 0.5 + 0.5);
    pattern = softNoise * 0.65 + fine * 0.35;
  }

  const threshold = (1.0 - edgeU) + (pattern - 0.5) * edgeNoise * 0.95;
  return threshold >= 0.42;
}

export function doesCellMatchTextureSlot(
  layerVal: number,
  packedWeather: number,
  slot: TerrainTextureSlotId
): boolean {
  switch (slot) {
    case 'grass':
      return layerVal === 0 || layerVal === 9;
    case 'sand':
      return layerVal === 1;
    case 'rocks':
      return layerVal === 2;
    case 'snow':
      return layerVal === 3;
    case 'moss': {
      if (layerVal === 4) return true;
      const w = unpackTerrainWeathering(packedWeather);
      return w.moss >= 0.15;
    }
    case 'pebbles':
      return layerVal === 5;
    case 'dirt':
      return layerVal === 6;
    case 'leaves':
      return layerVal === 7;
    case 'soil':
      return layerVal === 8;
    case 'cracks': {
      const w = unpackTerrainWeathering(packedWeather);
      return w.cracks >= 0.14;
    }
    default:
      return false;
  }
}

export function doesCellMatchTickedTextures(
  terrain: TerrainData,
  idx: number,
  tickedTextures: Partial<Record<TerrainTextureSlotId, boolean>>,
  fallbackSlot?: TerrainTextureSlotId | null
): boolean {
  const layerVal = terrain.layers[idx] ?? 6;
  const packedWeather = terrain.weathering?.[idx] ?? 0;
  const slots = Object.keys(tickedTextures) as TerrainTextureSlotId[];
  const activeSlots = slots.filter((k) => Boolean(tickedTextures[k]));
  if (activeSlots.length > 0) {
    for (let i = 0; i < activeSlots.length; i++) {
      if (doesCellMatchTextureSlot(layerVal, packedWeather, activeSlots[i])) {
        return true;
      }
    }
    return false;
  }
  if (fallbackSlot) {
    return doesCellMatchTextureSlot(layerVal, packedWeather, fallbackSlot);
  }
  return false;
}

function ensurePaintedTextureMask(terrain: TerrainData): number[] {
  const width = terrain.size + 1;
  const cellCount = width * width;
  if (terrain.paintedTextureMask && terrain.paintedTextureMask.length === cellCount) {
    return [...terrain.paintedTextureMask];
  }
  const isFreeform = Boolean(terrain.freeformWorld);
  const mask = new Array<number>(cellCount).fill(0);
  for (let i = 0; i < cellCount; i++) {
    const l = terrain.layers[i] ?? 6;
    if (isFreeform) {
      if (l !== 6 && l !== 1) mask[i] = 1;
    } else {
      if (l === 3 || l === 4 || l === 5 || l === 7 || l === 8) mask[i] = 1;
    }
  }
  return mask;
}

function getUnpaintedBaseLayer(terrain: TerrainData, idx: number): number {
  const h = terrain.heights[idx] ?? 1.15;
  if (h <= IslandTerrain.waterLevel + 0.45) return 1;
  return terrain.freeformWorld ? 6 : 0;
}

export function applyTerrainBrush(
  rawTerrain: TerrainData,
  brush: TerrainBrush,
  x: number,
  z: number,
  radius: number,
  customAssetId?: string,
  options?: TerrainBrushOptions
): TerrainData {
  const terrain = ensureUpgradedTerrain(rawTerrain);
  if (
    brush === 'proceduralRidge' ||
    brush === 'proceduralMesa' ||
    brush === 'proceduralCrag' ||
    brush === 'sculptCracks' ||
    brush === 'hydraulicErosion'
  ) {
    return applyProceduralTerrainStamp(terrain, brush, x, z, radius, options);
  }
  const size = terrain.size;
  const width = size + 1;
  const worldRadius =
    options?.worldRadius && options.worldRadius > 0
      ? options.worldRadius
      : getTerrainRadius(terrain);
  const step = (2 * worldRadius) / size;
  const strength = Math.max(0.1, Math.min(1.5, options?.strength ?? 0.65));
  const falloffMode: TerrainBrushFalloff = options?.falloff ?? 'smooth';

  const isShape =
    brush === 'raiseGround' ||
    brush === 'lowerGround' ||
    brush === 'smoothGround' ||
    brush === 'flattenGround' ||
    brush === 'plateauCliff' ||
    brush === 'carveRiver' ||
    brush === 'paintWaterLake' ||
    brush === 'paintRoad';

  const paintLayerMap: Partial<Record<TerrainBrush, number>> = {
    paintGrass: 0,
    paintSand: 1,
    paintRock: 2,
    paintSnow: 3,
    paintMoss: 4,
    paintCobble: 5,
    paintDirt: 6,
    paintLeaves: 7,
    paintClumpyDirt: 8,
    paintTallGrass: 9,
  };

  // Restrict grid iteration strictly to the brush bounding box for instant O(r^2) sculpting
  const minCol = Math.max(0, Math.floor(((x - radius + worldRadius) / (2 * worldRadius)) * size) - 1);
  const maxCol = Math.min(size, Math.ceil(((x + radius + worldRadius) / (2 * worldRadius)) * size) + 1);
  const minRow = Math.max(0, Math.floor(((z - radius + worldRadius) / (2 * worldRadius)) * size) - 1);
  const maxRow = Math.min(size, Math.ceil(((z + radius + worldRadius) / (2 * worldRadius)) * size) + 1);

  if (brush === 'terrain') {
    const updatedHeights = [...terrain.heights];
    const updatedLayers = [...terrain.layers];
    for (let row = minRow; row <= maxRow; row++) {
      for (let col = minCol; col <= maxCol; col++) {
        const vx = -worldRadius + col * step;
        const vz = -worldRadius + row * step;
        const d = Math.hypot(vx - x, vz - z);
        if (d > radius) continue;
        const idx = row * width + col;
        const targetY = IslandTerrain.baseTop;
        if (updatedHeights[idx] < targetY) {
          const edgeT = Math.max(0, Math.min(1, 1 - d / Math.max(0.001, radius)));
          updatedHeights[idx] =
            edgeT > 0.38 ? targetY : Math.max(updatedHeights[idx], 0.35 + edgeT * 0.9);
        }
        if (updatedHeights[idx] < 0.7 && d > radius * 0.72) {
          updatedLayers[idx] = 1;
        } else if (updatedLayers[idx] === 1 && updatedHeights[idx] >= 0.65) {
          updatedLayers[idx] = 6;
        }
      }
    }
    return {
      ...terrain,
      freeformWorld: true,
      heights: updatedHeights,
      layers: updatedLayers,
      revision: terrain.revision + 1,
    };
  }

  if (brush === 'paintGrassErase') {
    const updatedLayers = [...terrain.layers];
    const updatedPaintedMask =
      terrain.paintedTextureMask && terrain.paintedTextureMask.length === width * width
        ? [...terrain.paintedTextureMask]
        : null;
    for (let row = minRow; row <= maxRow; row++) {
      for (let col = minCol; col <= maxCol; col++) {
        const vx = -worldRadius + col * step;
        const vz = -worldRadius + row * step;
        const d = Math.hypot(vx - x, vz - z);
        if (d > radius) continue;
        const idx = row * width + col;
        if (updatedLayers[idx] === 0 || updatedLayers[idx] === 4) {
          updatedLayers[idx] = 6; // bare earth under cleared grass
          if (updatedPaintedMask) updatedPaintedMask[idx] = 0;
        }
      }
    }
    const nextScatter = terrain.scatter.filter(
      (s) => s.kind !== 'tallGrass' || Math.hypot(s.x - x, s.z - z) > radius
    );
    return {
      ...terrain,
      layers: updatedLayers,
      ...(updatedPaintedMask ? { paintedTextureMask: updatedPaintedMask } : {}),
      scatter: nextScatter,
      revision: terrain.revision + 1,
    };
  }

  if (brush === 'eraseTexture') {
    const cellCount = width * width;
    const updatedLayers = [...terrain.layers];
    const updatedPaintedMask = ensurePaintedTextureMask(terrain);
    const updatedWeather =
      terrain.weathering && terrain.weathering.length === cellCount
        ? [...terrain.weathering]
        : null;
    const updatedSelectMask =
      terrain.selectedTextureMask && terrain.selectedTextureMask.length === cellCount
        ? [...terrain.selectedTextureMask]
        : null;
    const updatedBaselineLayers =
      terrain.selectedTextureBaselineLayers &&
      terrain.selectedTextureBaselineLayers.length === cellCount
        ? [...terrain.selectedTextureBaselineLayers]
        : null;
    const updatedBaselineWeather =
      terrain.selectedTextureBaselineWeathering &&
      terrain.selectedTextureBaselineWeathering.length === cellCount
        ? [...terrain.selectedTextureBaselineWeathering]
        : null;
    const updatedBaselineMask =
      terrain.selectedTextureBaselineMask &&
      terrain.selectedTextureBaselineMask.length === cellCount
        ? [...terrain.selectedTextureBaselineMask]
        : null;
    const updatedBaselinePainted =
      terrain.selectedTextureBaselinePaintedMask &&
      terrain.selectedTextureBaselinePaintedMask.length === cellCount
        ? [...terrain.selectedTextureBaselinePaintedMask]
        : null;

    for (let row = minRow; row <= maxRow; row++) {
      for (let col = minCol; col <= maxCol; col++) {
        const vx = -worldRadius + col * step;
        const vz = -worldRadius + row * step;
        const distance = Math.hypot(vx - x, vz - z);
        if (distance > radius) continue;
        const idx = row * width + col;
        const baseLayer = getUnpaintedBaseLayer(terrain, idx);
        updatedLayers[idx] = baseLayer;
        updatedPaintedMask[idx] = 0;
        if (updatedWeather) updatedWeather[idx] = 0;
        if (updatedSelectMask) updatedSelectMask[idx] = 0;
        if (updatedBaselineLayers) updatedBaselineLayers[idx] = baseLayer;
        if (updatedBaselineWeather) updatedBaselineWeather[idx] = 0;
        if (updatedBaselineMask) updatedBaselineMask[idx] = 0;
        if (updatedBaselinePainted) updatedBaselinePainted[idx] = 0;
      }
    }

    return {
      ...terrain,
      layers: updatedLayers,
      paintedTextureMask: updatedPaintedMask,
      ...(updatedWeather ? { weathering: updatedWeather } : {}),
      ...(updatedSelectMask ? { selectedTextureMask: updatedSelectMask } : {}),
      ...(updatedBaselineLayers ? { selectedTextureBaselineLayers: updatedBaselineLayers } : {}),
      ...(updatedBaselineWeather
        ? { selectedTextureBaselineWeathering: updatedBaselineWeather }
        : {}),
      ...(updatedBaselineMask ? { selectedTextureBaselineMask: updatedBaselineMask } : {}),
      ...(updatedBaselinePainted
        ? { selectedTextureBaselinePaintedMask: updatedBaselinePainted }
        : {}),
      revision: terrain.revision + 1,
    };
  }

  const isCavePaintBrush =
    brush === 'cavePaintMoss' ||
    brush === 'cavePaintPuddles' ||
    brush === 'cavePaintGrass' ||
    brush === 'cavePaintStalactites' ||
    brush === 'cavePaintCrystals' ||
    brush === 'cavePlaceDrips' ||
    brush === 'cavePlaceBats' ||
    brush === 'cavePlaceTorch';

  if (brush === 'carveCave' || isCavePaintBrush) {
    const caves: CaveGrotto[] = [...(terrain.caves ?? [])].map((c, idx) =>
      normalizeCaveGrotto(c, idx)
    );
    const updatedHeights = [...terrain.heights];
    const updatedLayers = [...terrain.layers];
    const nodeRadius = Math.max(2.6, Math.min(11.0, radius * 0.82));
    const nodeHeight = Math.max(3.4, Math.min(7.2, 3.8 + radius * 0.25));

    // Find closest existing cave (either by center or by any existing tunnelNode)
    let targetCaveIdx = -1;
    let minCaveDist = Infinity;
    for (let ci = 0; ci < caves.length; ci++) {
      const c = caves[ci];
      let d = Math.hypot(c.x - x, c.z - z);
      for (const nd of c.tunnelNodes ?? []) {
        const ndDist = Math.hypot(nd.x - x, nd.z - z);
        if (ndDist < d) d = ndDist;
      }
      if (d < minCaveDist) {
        minCaveDist = d;
        targetCaveIdx = ci;
      }
    }

    if (isCavePaintBrush) {
      if (targetCaveIdx < 0 || minCaveDist > Math.max(18, radius * 2.5)) {
        return terrain;
      }
      const targetCave = { ...caves[targetCaveIdx] };
      const existingNodes: CaveTunnelNode[] =
        targetCave.tunnelNodes && targetCave.tunnelNodes.length > 0
          ? targetCave.tunnelNodes.map((n) => ({ ...n }))
          : [
              {
                id: uid(),
                x: targetCave.x,
                z: targetCave.z,
                radius: 4.5 * (targetCave.scale || 1),
                height: 4.4,
                moss: targetCave.mossDensity ?? 0.7,
                puddle: targetCave.puddleDensity ?? 0.6,
                grass: targetCave.grassDensity ?? 0.3,
                stalactites: targetCave.stalactiteDensity ?? 0.65,
                stalagmites: targetCave.stalagmiteDensity ?? 0.55,
                crystals: targetCave.crystalDensity ?? 0.35,
                hasDrips: Boolean(targetCave.hasCeilingDrips),
                hasBats: Boolean(targetCave.hasHangingBats),
                hasTorch: true,
              },
            ];

      let closestNodeIdx = 0;
      let closestNodeDist = Infinity;
      for (let ni = 0; ni < existingNodes.length; ni++) {
        const nd = existingNodes[ni];
        const d = Math.hypot(nd.x - x, nd.z - z);
        if (d < closestNodeDist) {
          closestNodeDist = d;
          closestNodeIdx = ni;
        }
      }

      // If painting slightly away from existing node centers inside the cave, create a sub-node or update nearby nodes
      for (let ni = 0; ni < existingNodes.length; ni++) {
        const nd = existingNodes[ni];
        const d = Math.hypot(nd.x - x, nd.z - z);
        if (d <= Math.max(radius * 1.35, nd.radius * 1.15) || ni === closestNodeIdx) {
          const boost = 0.25 * strength;
          if (brush === 'cavePaintMoss') {
            nd.moss = Math.min(1.5, (nd.moss ?? 0.4) + boost);
            targetCave.mossDensity = Math.min(1.5, (targetCave.mossDensity ?? 0.5) + boost * 0.4);
          } else if (brush === 'cavePaintPuddles') {
            nd.puddle = Math.min(1.5, (nd.puddle ?? 0.4) + boost);
            targetCave.puddleDensity = Math.min(1.5, (targetCave.puddleDensity ?? 0.5) + boost * 0.4);
            targetCave.hasSpring = true;
          } else if (brush === 'cavePaintGrass') {
            nd.grass = Math.min(1.5, (nd.grass ?? 0.25) + boost);
            targetCave.grassDensity = Math.min(1.5, (targetCave.grassDensity ?? 0.3) + boost * 0.4);
          } else if (brush === 'cavePaintStalactites') {
            nd.stalactites = Math.min(1.5, (nd.stalactites ?? 0.5) + boost);
            nd.stalagmites = Math.min(1.5, (nd.stalagmites ?? 0.45) + boost);
            targetCave.stalactiteDensity = Math.min(1.5, (targetCave.stalactiteDensity ?? 0.65) + boost * 0.35);
            targetCave.stalagmiteDensity = Math.min(1.5, (targetCave.stalagmiteDensity ?? 0.55) + boost * 0.35);
          } else if (brush === 'cavePaintCrystals') {
            nd.crystals = Math.min(1.5, (nd.crystals ?? 0.35) + boost);
            targetCave.crystalDensity = Math.min(1.5, (targetCave.crystalDensity ?? 0.35) + boost * 0.4);
          } else if (brush === 'cavePlaceDrips') {
            nd.hasDrips = true;
            nd.puddle = Math.max(0.75, nd.puddle ?? 0.6);
            targetCave.hasCeilingDrips = true;
            targetCave.dripRate = Math.min(2.0, (targetCave.dripRate ?? 1.0) + 0.15);
          } else if (brush === 'cavePlaceBats') {
            nd.hasBats = true;
            targetCave.hasHangingBats = true;
            targetCave.batCount = Math.min(24, (targetCave.batCount ?? 6) + 2);
          } else if (brush === 'cavePlaceTorch') {
            nd.hasTorch = true;
            targetCave.torchCount = Math.min(16, (targetCave.torchCount ?? 4) + 1);
          }
        }
      }

      targetCave.surfacePreset = 'custom';
      targetCave.tunnelNodes = existingNodes;
      caves[targetCaveIdx] = targetCave;
      return {
        ...terrain,
        caves,
        revision: terrain.revision + 1,
      };
    }

    // brush === 'carveCave': Carve tunnel/chamber inside mountain without flattening exterior mountain roof!
    for (let row = minRow; row <= maxRow; row++) {
      for (let col = minCol; col <= maxCol; col++) {
        const vx = -worldRadius + col * step;
        const vz = -worldRadius + row * step;
        const d = Math.hypot(vx - x, vz - z);
        if (d > radius) continue;
        const idx = row * width + col;
        // Keep high mountain roof intact above carved chambers; only grade low foothills near portal mouth
        if (terrain.heights[idx] < 3.4) {
          const soft = quinticSmooth(1 - d / radius);
          if (d < radius * 0.58) {
            updatedHeights[idx] = Math.max(
              IslandTerrain.waterLevel + 0.45,
              terrain.heights[idx] - soft * 0.35 * strength
            );
            updatedLayers[idx] = 2; // rock floor
          } else {
            updatedLayers[idx] = 4; // mossy cave entrance
          }
        }
      }
    }

    // Connect to existing cave if within 26m of any node, otherwise start a new CaveGrotto
    if (targetCaveIdx >= 0 && minCaveDist <= Math.max(26.0, nodeRadius * 3.8)) {
      const targetCave = { ...caves[targetCaveIdx] };
      const baseFloorY =
        targetCave.floorElevation ??
        targetCave.tunnelNodes?.[0]?.floorY ??
        Math.max(
          IslandTerrain.waterLevel + 0.55,
          Math.min(sampleTerrainHeight(terrain, targetCave.x, targetCave.z), 2.5)
        );
      targetCave.floorElevation = baseFloorY;

      const nodes: CaveTunnelNode[] =
        targetCave.tunnelNodes && targetCave.tunnelNodes.length > 0
          ? targetCave.tunnelNodes.map((n) => ({ ...n, floorY: n.floorY ?? baseFloorY }))
          : [
              {
                id: uid(),
                x: targetCave.x,
                z: targetCave.z,
                floorY: baseFloorY,
                radius: Math.max(3.6, 4.2 * (targetCave.scale || 1)),
                height: 4.5,
                moss: targetCave.mossDensity ?? 0.72,
                puddle: targetCave.puddleDensity ?? 0.6,
                grass: targetCave.grassDensity ?? 0.3,
                stalactites: targetCave.stalactiteDensity ?? 0.65,
                stalagmites: targetCave.stalagmiteDensity ?? 0.55,
                crystals: targetCave.crystalDensity ?? 0.35,
                hasDrips: Boolean(targetCave.hasCeilingDrips),
                hasBats: Boolean(targetCave.hasHangingBats),
                hasTorch: true,
              },
            ];

      // Find nearest existing node to interpolate a smooth continuous tunnel toward (x, z)
      let nearestIdx = nodes.length - 1;
      let nearestDist = Infinity;
      for (let ni = 0; ni < nodes.length; ni++) {
        const nd = nodes[ni];
        const d = Math.hypot(nd.x - x, nd.z - z);
        if (d < nearestDist) {
          nearestDist = d;
          nearestIdx = ni;
        }
      }

      const mergeThreshold = Math.max(1.35, nodeRadius * 0.36);
      if (nearestDist < mergeThreshold) {
        const nd = nodes[nearestIdx];
        nd.radius = Math.min(13.5, Math.max(nd.radius, nodeRadius) + 0.14 * strength);
        nd.height = Math.min(8.5, Math.max(nd.height, nodeHeight));
      } else if (nodes.length < 160) {
        // Interpolate along the stroke from the anchor node (preferring the last carved node if reasonably close so tunnels chain in stroke order)
        const lastNode = nodes[nodes.length - 1];
        const distFromLast = Math.hypot(lastNode.x - x, lastNode.z - z);
        const anchorNode = distFromLast <= Math.max(22, nodeRadius * 3.5) ? lastNode : nodes[nearestIdx];
        const segDist = Math.hypot(x - anchorNode.x, z - anchorNode.z);
        const stepLen = Math.max(1.6, nodeRadius * 0.52);
        const steps = Math.min(8, Math.max(1, Math.ceil(segDist / stepLen)));

        for (let s = 1; s <= steps; s++) {
          if (nodes.length >= 160) break;
          const t = s / steps;
          const nx = anchorNode.x + (x - anchorNode.x) * t;
          const nz = anchorNode.z + (z - anchorNode.z) * t;
          nodes.push({
            id: uid(),
            x: nx,
            z: nz,
            floorY: baseFloorY,
            radius: nodeRadius,
            height: nodeHeight,
            moss: targetCave.mossDensity ?? 0.72,
            puddle: targetCave.puddleDensity ?? 0.6,
            grass: targetCave.grassDensity ?? 0.3,
            stalactites: targetCave.stalactiteDensity ?? 0.65,
            stalagmites: targetCave.stalagmiteDensity ?? 0.55,
            crystals: targetCave.crystalDensity ?? 0.35,
            hasDrips: Boolean(targetCave.hasCeilingDrips),
            hasBats: nodes.length % 2 === 0 && Boolean(targetCave.hasHangingBats),
            hasTorch: nodes.length % 2 === 1,
          });
        }
      }
      targetCave.tunnelNodes = nodes;
      caves[targetCaveIdx] = targetCave;
    } else if (caves.length < 24) {
      const initialFloorY =
        options?.flattenHeight !== undefined && options?.flattenHeight !== null
          ? Math.max(IslandTerrain.waterLevel + 0.55, Math.min(options.flattenHeight, 12.0))
          : Math.max(
              IslandTerrain.waterLevel + 0.55,
              Math.min(sampleTerrainHeight(terrain, x, z), 2.4)
            );
      const firstNode: CaveTunnelNode = {
        id: uid(),
        x,
        z,
        floorY: initialFloorY,
        radius: nodeRadius,
        height: nodeHeight,
        moss: 0.75,
        puddle: 0.6,
        grass: 0.3,
        stalactites: 0.7,
        stalagmites: 0.55,
        crystals: 0.4,
        hasDrips: true,
        hasBats: true,
        hasTorch: true,
      };
      caves.push(
        normalizeCaveGrotto(
          {
            id: uid(),
            x,
            z,
            floorElevation: initialFloorY,
            rotation: Math.atan2(-x, -z),
            scale: Math.max(0.95, Math.min(1.8, radius / 4)),
            tunnelNodes: [firstNode],
          },
          caves.length
        )
      );
    }

    return {
      ...terrain,
      heights: updatedHeights,
      layers: updatedLayers,
      caves,
      revision: terrain.revision + 1,
    };
  }

  if (isShape) {
    const original = terrain.heights;
    const updated = [...original];
    const updatedLayers = [...terrain.layers];
    const centerH =
      options?.flattenHeight !== undefined && options.flattenHeight !== null
        ? options.flattenHeight
        : sampleTerrainHeight(terrain, x, z);
    const cliffTarget = Math.min(22, Math.ceil((centerH + 0.5) / 2.4) * 2.4);
    const roadCfg = terrain.dirtAndRoadConfig ?? createDefaultDirtAndRoadConfig();

    for (let row = minRow; row <= maxRow; row++) {
      for (let col = minCol; col <= maxCol; col++) {
        const vx = -worldRadius + col * step;
        const vz = -worldRadius + row * step;
        const distance = Math.hypot(vx - x, vz - z);
        if (distance > radius) continue;
        const soft = evaluateBrushFalloff(distance / radius, falloffMode);
        const idx = row * width + col;

        if (brush === 'raiseGround') {
          updated[idx] = Math.min(24, original[idx] + soft * 0.92 * strength);
        } else if (brush === 'lowerGround') {
          updated[idx] = Math.max(-4.2, original[idx] - soft * 0.92 * strength);
        } else if (brush === 'smoothGround') {
          const rUp = Math.max(0, row - 1);
          const rDn = Math.min(size, row + 1);
          const cLt = Math.max(0, col - 1);
          const cRt = Math.min(size, col + 1);
          const avg =
            (original[row * width + col] * 4 +
              (original[row * width + cLt] +
                original[row * width + cRt] +
                original[rUp * width + col] +
                original[rDn * width + col]) *
                2 +
              (original[rUp * width + cLt] +
                original[rUp * width + cRt] +
                original[rDn * width + cLt] +
                original[rDn * width + cRt])) /
            16;
          updated[idx] = original[idx] + (avg - original[idx]) * Math.min(1, soft * 0.85 * strength);
        } else if (brush === 'flattenGround') {
          const blend = Math.min(1, soft * 0.68 * strength);
          updated[idx] = original[idx] + (centerH - original[idx]) * blend;
        } else if (brush === 'plateauCliff') {
          const terrace =
            distance < radius * 0.56
              ? cliffTarget
              : original[idx] + (cliffTarget - original[idx]) * soft * 0.78;
          updated[idx] = original[idx] + (terrace - original[idx]) * Math.min(1, 0.52 * strength);
        } else if (brush === 'carveRiver' || brush === 'paintWaterLake') {
          const riverFloor = IslandTerrain.waterLevel - (brush === 'paintWaterLake' ? 1.55 : 1.25);
          const nextH =
            original[idx] + (riverFloor - original[idx]) * Math.min(1, soft * 0.62 * strength);
          updated[idx] = nextH;
          if (brush === 'carveRiver') {
            if (nextH <= IslandTerrain.waterLevel - 0.18) {
              updatedLayers[idx] = 5; // pebbly riverbed floor only
            } else if (soft > 0.14) {
              updatedLayers[idx] = 6; // natural dirt banks sloping down to the riverbed
            }
          } else if (soft > 0.18) {
            updatedLayers[idx] = nextH <= IslandTerrain.waterLevel - 0.35 ? 5 : 1;
          }
        } else if (brush === 'paintRoad') {
          const normD = distance / Math.max(0.001, radius);
          const minSafe = IslandTerrain.waterLevel + 0.45;
          const str = Math.min(1, strength);
          if (normD <= 0.58) {
            const u = normD / 0.58;
            const centerDepression = roadCfg.defaultRoadRecess * (0.82 - 0.34 * u * u) * str;
            updated[idx] = Math.max(minSafe, original[idx] - centerDepression);
            updatedLayers[idx] = u <= 0.52 ? 8 : 6; // worn darker dirt in centre, road dirt on outer track
          } else if (normD <= 0.96) {
            const s = (normD - 0.58) / 0.38;
            const shoulderBerm = roadCfg.defaultRoadRecess * 0.28 * Math.sin(s * Math.PI) * (1 - s * 0.25) * str;
            updated[idx] = Math.max(minSafe, original[idx] + shoulderBerm);
          }
        }
      }
    }
    return {
      ...terrain,
      heights: updated,
      layers: updatedLayers,
      revision: terrain.revision + 1,
    };
  }

  const isWeatherBrush =
    brush === 'weatherMoss' ||
    brush === 'weatherCracks' ||
    brush === 'weatherErode' ||
    brush === 'weatherScorch' ||
    brush === 'weatherMud' ||
    brush === 'weatherFrost' ||
    brush === 'weatherClear';

  if (isWeatherBrush) {
    const cellCount = width * width;
    const updatedWeather =
      terrain.weathering && terrain.weathering.length === cellCount
        ? [...terrain.weathering]
        : new Array<number>(cellCount).fill(0);
    const updatedBaselineWeather =
      terrain.selectedTextureBaselineWeathering &&
      terrain.selectedTextureBaselineWeathering.length === cellCount
        ? [...terrain.selectedTextureBaselineWeathering]
        : null;
    const updatedHeights = brush === 'weatherErode' ? [...terrain.heights] : null;
    const baseHeights = terrain.heights;
    const crackPaintedMask =
      brush === 'weatherCracks' ? ensurePaintedTextureMask(terrain) : null;

    for (let row = minRow; row <= maxRow; row++) {
      for (let col = minCol; col <= maxCol; col++) {
        const vx = -worldRadius + col * step;
        const vz = -worldRadius + row * step;
        const distance = Math.hypot(vx - x, vz - z);
        if (distance > radius) continue;
        const soft = evaluateBrushFalloff(distance / radius, falloffMode);
        const idx = row * width + col;
        if (
          crackPaintedMask &&
          (crackPaintedMask[idx] ?? 0) > 0.5 &&
          terrain.layers[idx] !== 2 &&
          terrain.layers[idx] !== 6
        ) {
          continue;
        }

        // Estimate local cliff slope for realistic rock/cave weathering
        const cLt = Math.max(0, col - 1);
        const cRt = Math.min(size, col + 1);
        const rUp = Math.max(0, row - 1);
        const rDn = Math.min(size, row + 1);
        const gx = (baseHeights[row * width + cRt] - baseHeights[row * width + cLt]) / (2 * step);
        const gz = (baseHeights[rDn * width + col] - baseHeights[rUp * width + col]) / (2 * step);
        const slope = Math.min(1, Math.hypot(gx, gz) * 0.9);

        const cur = unpackTerrainWeathering(updatedWeather[idx]);
        let { moss, cracks, scorch, mud, frost } = cur;
        const rate = Math.min(0.92, soft * strength * 0.48);

        if (brush === 'weatherMoss') {
          const slopeBias = 0.72 + (1 - slope) * 0.28;
          moss = Math.min(1, moss + (1 - moss) * rate * slopeBias);
          frost = Math.max(0, frost * (1 - rate * 0.5));
          scorch = Math.max(0, scorch * (1 - rate * 0.35));
        } else if (brush === 'weatherCracks') {
          const slopeBoost = 0.8 + slope * 0.55;
          cracks = Math.min(1, cracks + (1 - cracks) * rate * slopeBoost);
        } else if (brush === 'weatherErode') {
          const slopeBoost = 0.85 + slope * 0.65;
          cracks = Math.min(1, cracks + (1 - cracks) * rate * slopeBoost);
          if (slope < 0.38 && baseHeights[idx] < IslandTerrain.waterLevel + 2.2) {
            mud = Math.min(1, mud + (1 - mud) * rate * 0.28);
          }
          if (updatedHeights) {
            // Chisel layered strata grooves & chipped rock notches onto cliff/cave/hill slopes
            const cragNoise =
              Math.sin(vx * 0.95 + Math.cos(vz * 0.75) * 1.4) * Math.cos(vz * 1.05 - vx * 0.45) +
              Math.sin(vx * 2.1 - vz * 1.9 + baseHeights[idx] * 0.8) * 0.45;
            const sculptScale = soft * strength * (0.09 + slope * 0.24);
            const etched = baseHeights[idx] + (cragNoise * 0.55 - 0.22) * sculptScale;
            updatedHeights[idx] = Math.max(-4.2, Math.min(24, etched));
          }
        } else if (brush === 'weatherScorch') {
          scorch = Math.min(1, scorch + (1 - scorch) * rate * 1.05);
          moss = Math.max(0, moss * (1 - rate * 0.65));
          frost = Math.max(0, frost * (1 - rate * 0.75));
        } else if (brush === 'weatherMud') {
          mud = Math.min(1, mud + (1 - mud) * rate);
          frost = Math.max(0, frost * (1 - rate * 0.55));
        } else if (brush === 'weatherFrost') {
          frost = Math.min(1, frost + (1 - frost) * rate);
          scorch = Math.max(0, scorch * (1 - rate * 0.55));
        } else if (brush === 'weatherClear') {
          const clearMul = Math.max(0, 1 - rate * 1.35);
          moss *= clearMul;
          cracks *= clearMul;
          scorch *= clearMul;
          mud *= clearMul;
          frost *= clearMul;
        }

        const packed = packTerrainWeathering(moss, cracks, scorch, mud, frost);
        updatedWeather[idx] = packed;
        if (updatedBaselineWeather) {
          updatedBaselineWeather[idx] = packed;
        }
      }
    }

    return {
      ...terrain,
      heights: updatedHeights ?? terrain.heights,
      weathering: updatedWeather,
      ...(updatedBaselineWeather
        ? { selectedTextureBaselineWeathering: updatedBaselineWeather }
        : {}),
      revision: terrain.revision + 1,
    };
  }

  if (brush === 'selectTexture') {
    const cellCount = width * width;
    const paletteCfg = resolveTexturePaletteSettings(terrain.texturePaletteSettings);
    const hadShiftedOffset =
      Math.abs(paletteCfg.selectedElevationOffset) > 0.005 ||
      Math.abs(paletteCfg.selectedTopElevationOffset) > 0.005 ||
      Math.abs(paletteCfg.selectedBottomElevationOffset) > 0.005;

    const nextMask =
      terrain.selectedTextureMask && terrain.selectedTextureMask.length === cellCount
        ? [...terrain.selectedTextureMask]
        : new Array<number>(cellCount).fill(0);

    // If the user already shifted textures and now paints more highlight with the brush,
    // bake the currently visible terrain state as the new baseline and reset offset to 0
    // so previously moved textures stay put and newly highlighted cells do not jump mid-stroke.
    const nextBaselineLayers =
      !hadShiftedOffset &&
      terrain.selectedTextureBaselineLayers &&
      terrain.selectedTextureBaselineLayers.length === cellCount
        ? [...terrain.selectedTextureBaselineLayers]
        : [...terrain.layers];
    const nextBaselineWeathering =
      !hadShiftedOffset &&
      terrain.selectedTextureBaselineWeathering &&
      terrain.selectedTextureBaselineWeathering.length === cellCount
        ? [...terrain.selectedTextureBaselineWeathering]
        : terrain.weathering && terrain.weathering.length === cellCount
        ? [...terrain.weathering]
        : new Array<number>(cellCount).fill(0);
    const nextBaselineMask =
      !hadShiftedOffset &&
      terrain.selectedTextureBaselineMask &&
      terrain.selectedTextureBaselineMask.length === cellCount
        ? [...terrain.selectedTextureBaselineMask]
        : [...nextMask];
    const nextBaselinePaintedMask =
      !hadShiftedOffset &&
      terrain.selectedTextureBaselinePaintedMask &&
      terrain.selectedTextureBaselinePaintedMask.length === cellCount
        ? [...terrain.selectedTextureBaselinePaintedMask]
        : ensurePaintedTextureMask(terrain);

    // If no tick box is checked yet, auto-detect the texture at the brush center and tick it!
    const centerCol = Math.max(0, Math.min(size, Math.round(((x + worldRadius) / (2 * worldRadius)) * size)));
    const centerRow = Math.max(0, Math.min(size, Math.round(((z + worldRadius) / (2 * worldRadius)) * size)));
    const centerIdx = centerRow * width + centerCol;
    const centerLayer = terrain.layers[centerIdx] ?? 6;
    const centerWeather = unpackTerrainWeathering(terrain.weathering?.[centerIdx] ?? 0);
    const layerToSlot: Record<number, TerrainTextureSlotId> = {
      0: 'grass',
      1: 'sand',
      2: 'rocks',
      3: 'snow',
      4: 'moss',
      5: 'pebbles',
      6: 'dirt',
      7: 'leaves',
      8: 'soil',
      9: 'grass',
    };
    const fallbackSlot: TerrainTextureSlotId =
      centerWeather.cracks >= 0.2 ? 'cracks' : layerToSlot[centerLayer] ?? 'dirt';
    const hasAnyTicked = Object.values(paletteCfg.tickedTextures).some(Boolean);
    const effectiveTicked = hasAnyTicked
      ? paletteCfg.tickedTextures
      : { [fallbackSlot]: true };

    for (let row = minRow; row <= maxRow; row++) {
      for (let col = minCol; col <= maxCol; col++) {
        const vx = -worldRadius + col * step;
        const vz = -worldRadius + row * step;
        const distance = Math.hypot(vx - x, vz - z);
        if (distance > radius) continue;
        const idx = row * width + col;
        if (!doesCellMatchTickedTextures(terrain, idx, effectiveTicked, fallbackSlot)) {
          continue;
        }
        const soft = evaluateBrushFalloff(distance / Math.max(0.01, radius), falloffMode);
        const prevMask = nextMask[idx] ?? 0;
        const val = Math.min(1, Math.max(prevMask, Math.min(1, soft * 1.45 * strength)));
        nextMask[idx] = val;
        nextBaselineMask[idx] = val;
      }
    }

    return {
      ...terrain,
      selectedTextureMask: nextMask,
      selectedTextureBaselineHeights: undefined,
      selectedTextureBaselineLayers: nextBaselineLayers,
      selectedTextureBaselineWeathering: nextBaselineWeathering,
      selectedTextureBaselineMask: nextBaselineMask,
      selectedTextureBaselinePaintedMask: nextBaselinePaintedMask,
      texturePaletteSettings: {
        ...paletteCfg,
        tickedTextures: effectiveTicked,
        ...(hadShiftedOffset
          ? {
              selectedElevationOffset: 0,
              selectedTopElevationOffset: 0,
              selectedBottomElevationOffset: 0,
            }
          : {}),
      },
      revision: terrain.revision + 1,
    };
  }

  const paintIdx = paintLayerMap[brush];
  if (paintIdx !== undefined) {
    const updated = [...terrain.layers];
    const paletteCfg = resolveTexturePaletteSettings(terrain.texturePaletteSettings);
    const cellCount = width * width;
    const updatedPaintedMask = ensurePaintedTextureMask(terrain);
    const updatedBaselineLayers =
      terrain.selectedTextureBaselineLayers &&
      terrain.selectedTextureBaselineLayers.length === cellCount
        ? [...terrain.selectedTextureBaselineLayers]
        : null;
    const updatedBaselinePaintedMask =
      terrain.selectedTextureBaselinePaintedMask &&
      terrain.selectedTextureBaselinePaintedMask.length === cellCount
        ? [...terrain.selectedTextureBaselinePaintedMask]
        : null;
    // If painting a clean non-cracked surface texture, optionally clear cracks when strength is high
    const updatedWeather =
      terrain.weathering && terrain.weathering.length === cellCount
        ? [...terrain.weathering]
        : null;
    const updatedBaselineWeather =
      terrain.selectedTextureBaselineWeathering &&
      terrain.selectedTextureBaselineWeathering.length === cellCount
        ? [...terrain.selectedTextureBaselineWeathering]
        : null;
    for (let row = minRow; row <= maxRow; row++) {
      for (let col = minCol; col <= maxCol; col++) {
        const vx = -worldRadius + col * step;
        const vz = -worldRadius + row * step;
        const distance = Math.hypot(vx - x, vz - z);
        if (distance > radius) continue;
        const normDist = distance / Math.max(0.01, radius);
        if (
          evaluateBrushEdgeOrganicNoise(
            vx,
            vz,
            x,
            z,
            normDist,
            brush,
            paletteCfg.brushEdgeStyle,
            paletteCfg.brushEdgeNoise,
            paletteCfg.brushEdgeSpread
          )
        ) {
          const idx = row * width + col;
          const existingLayer = updated[idx] ?? 6;
          const isSameTexture =
            existingLayer === paintIdx ||
            ((existingLayer === 0 || existingLayer === 9) && (paintIdx === 0 || paintIdx === 9));
          // Never overwrite another already-painted texture (e.g. Snow) — user uses Erase brush to clear it first.
          if ((updatedPaintedMask[idx] ?? 0) > 0.5 && !isSameTexture) {
            continue;
          }
          updated[idx] = paintIdx;
          updatedPaintedMask[idx] = 1;
          if (updatedBaselineLayers) {
            updatedBaselineLayers[idx] = paintIdx;
          }
          if (updatedBaselinePaintedMask) {
            updatedBaselinePaintedMask[idx] = 1;
          }
          if (updatedWeather && paintIdx !== 2) {
            const cw = unpackTerrainWeathering(updatedWeather[idx]);
            if (cw.cracks > 0) {
              const nextPacked = packTerrainWeathering(
                paintIdx === 4 ? cw.moss : cw.moss * 0.5,
                cw.cracks * 0.35,
                cw.scorch,
                cw.mud,
                cw.frost
              );
              updatedWeather[idx] = nextPacked;
              if (updatedBaselineWeather) {
                updatedBaselineWeather[idx] = nextPacked;
              }
            }
          }
        }
      }
    }
    return {
      ...terrain,
      layers: updated,
      paintedTextureMask: updatedPaintedMask,
      ...(updatedWeather ? { weathering: updatedWeather } : {}),
      ...(updatedBaselineLayers
        ? { selectedTextureBaselineLayers: updatedBaselineLayers }
        : {}),
      ...(updatedBaselinePaintedMask
        ? { selectedTextureBaselinePaintedMask: updatedBaselinePaintedMask }
        : {}),
      ...(updatedBaselineWeather
        ? { selectedTextureBaselineWeathering: updatedBaselineWeather }
        : {}),
      revision: terrain.revision + 1,
    };
  }

  // Scatter brushes
  const treeKinds: ('pine' | 'oak' | 'birch')[] = ['pine', 'oak', 'birch'];
  const jitterHex = (hex: string, variance: number): string => {
    const clean = /^#?[0-9a-fA-F]{6}$/.test(hex) ? (hex.startsWith('#') ? hex.slice(1) : hex) : '7A828C';
    const num = parseInt(clean, 16);
    const delta = variance > 0 ? Math.round((Math.random() - 0.5) * 2 * variance * 42) : 0;
    const clamp8 = (n: number) => Math.max(0, Math.min(255, n));
    const r = clamp8(((num >> 16) & 255) + delta);
    const g = clamp8(((num >> 8) & 255) + delta);
    const b = clamp8((num & 255) + delta);
    return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
  };

  if (brush === 'scatterRock') {
    const fallbackRockCfg: RockScatterStyleConfig = {
      enabledTiers: { largeBoulder: false, boulder: true, rock: true, pebble: true },
      tierScales: {
        largeBoulder: { minSize: 1.35, maxSize: 2.15 },
        boulder: { minSize: 0.54, maxSize: 0.84 },
        rock: { minSize: 0.24, maxSize: 0.38 },
        pebble: { minSize: 0.08, maxSize: 0.17 },
      },
      colorMode: 'gradient',
      primaryColor: '#7A828C',
      secondaryColor: '#9D9384',
      colorVariation: 0.35,
      pattern: 'speckled',
      patternNoise: 0.55,
      shape: 'mixed',
      shapeVariation: 0.5,
    };
    const rockCfg = options?.rockConfig ?? fallbackRockCfg;
    const activeTiers = (['largeBoulder', 'boulder', 'rock', 'pebble'] as RockSizeClass[]).filter(
      (t) => rockCfg.enabledTiers[t]
    );
    if (activeTiers.length === 0) {
      return terrain;
    }

    const nextScatter = [...terrain.scatter];
    const hasPebblesOnly = activeTiers.length === 1 && activeTiers[0] === 'pebble';
    const hasLargeOnly = activeTiers.length === 1 && activeTiers[0] === 'largeBoulder';
    const maxPerStroke = hasPebblesOnly ? 8 : hasLargeOnly ? 2 : 5;
    const fixedShapes: Exclude<RockShapeKind, 'mixed'>[] = ['crag', 'cobble', 'slab', 'blocky'];

    for (let i = 0; i < maxPerStroke; i++) {
      if (nextScatter.length >= 3600) break;
      const tier = activeTiers[Math.floor(Math.random() * activeTiers.length)];
      const angle = Math.random() * Math.PI * 2;
      const dist = Math.random() * radius;
      const sx = x + Math.cos(angle) * dist;
      const sz = z + Math.sin(angle) * dist;
      if (
        terrain.freeformWorld
          ? Math.abs(sx) >= worldRadius * 0.96 || Math.abs(sz) >= worldRadius * 0.96
          : Math.hypot(sx, sz) >= worldRadius * 0.94
      ) {
        continue;
      }
      const spacing =
        tier === 'pebble' ? 0.35 : tier === 'rock' ? 0.72 : tier === 'boulder' ? 1.25 : 2.15;
      const tooClose = nextScatter.some(
        (item) => Math.hypot(item.x - sx, item.z - sz) < spacing
      );
      if (tooClose) continue;
      const range = rockCfg.tierScales[tier];
      const minS = Math.min(range.minSize, range.maxSize);
      const maxS = Math.max(range.minSize, range.maxSize);
      const itemSize = Number((minS + Math.random() * Math.max(0.01, maxS - minS)).toFixed(3));
      const pColor = jitterHex(rockCfg.primaryColor, rockCfg.colorVariation);
      const sColor =
        rockCfg.colorMode === 'gradient'
          ? jitterHex(rockCfg.secondaryColor, rockCfg.colorVariation)
          : pColor;
      const chosenShape: Exclude<RockShapeKind, 'mixed'> =
        rockCfg.shape === 'mixed'
          ? fixedShapes[Math.floor(Math.random() * fixedShapes.length)]
          : rockCfg.shape;

      nextScatter.push({
        id: uid(),
        kind: 'rock',
        rockClass: tier,
        rockPrimaryColor: pColor,
        rockSecondaryColor: sColor,
        rockColorHex: pColor,
        rockPattern: rockCfg.pattern,
        rockPatternNoise: rockCfg.patternNoise,
        rockShape: chosenShape,
        rockShapeVariation: rockCfg.shapeVariation,
        x: sx,
        z: sz,
        size: itemSize,
        rotation: Math.random() * Math.PI * 2,
      });
    }
    return { ...terrain, scatter: nextScatter, revision: terrain.revision + 1 };
  }

  const kind: ScatterItem['kind'] =
    brush === 'scatterTree'
      ? treeKinds[Math.floor(Math.random() * 3)]
      : brush === 'scatterFlower'
      ? 'flower'
      : brush === 'scatterPlant'
      ? 'plant'
      : customAssetId
      ? 'custom'
      : 'bush';

  const variantPool =
    options?.botanicalVariantKeys && options.botanicalVariantKeys.length > 0
      ? options.botanicalVariantKeys
      : options?.botanicalVariantKey
      ? [options.botanicalVariantKey]
      : null;

  const nextScatter = [...terrain.scatter];
  const maxPerStroke = kind === 'custom' ? 1 : 4;
  for (let i = 0; i < maxPerStroke; i++) {
    if (nextScatter.length >= 3600) break;
    const angle = Math.random() * Math.PI * 2;
    const dist = kind === 'custom' ? Math.random() * Math.min(1.5, radius * 0.35) : Math.random() * radius;
    const sx = x + Math.cos(angle) * dist;
    const sz = z + Math.sin(angle) * dist;
    if (
      terrain.freeformWorld
        ? Math.abs(sx) >= worldRadius * 0.96 || Math.abs(sz) >= worldRadius * 0.96
        : Math.hypot(sx, sz) >= worldRadius * 0.94
    ) {
      continue;
    }
    const spacing =
      kind === 'flower' ? 0.85 : kind === 'plant' ? 1.15 : kind === 'custom' ? 2.0 : 1.7;
    const tooClose = nextScatter.some((item) => Math.hypot(item.x - sx, item.z - sz) < spacing);
    if (tooClose) continue;
    const itemSize =
      kind === 'pine' || kind === 'oak' || kind === 'birch'
        ? 0.95 + Math.random() * 0.65
        : kind === 'plant'
        ? 0.85 + Math.random() * 0.4
        : kind === 'custom'
        ? 0.9 + Math.random() * 0.35
        : 0.75 + Math.random() * 0.45;

    let itemCustomAssetId = kind === 'custom' ? customAssetId : undefined;
    let botanicalPresetId: string | undefined;
    if ((kind === 'flower' || kind === 'plant') && variantPool && variantPool.length > 0) {
      const picked = variantPool[Math.floor(Math.random() * variantPool.length)];
      if (picked.startsWith('asset:')) {
        itemCustomAssetId = picked.slice('asset:'.length);
      } else {
        botanicalPresetId = picked;
      }
    }

    nextScatter.push({
      id: uid(),
      kind,
      customAssetId: itemCustomAssetId,
      botanicalPresetId,
      x: sx,
      z: sz,
      size: itemSize,
      rotation: Math.random() * Math.PI * 2,
    });
  }
  return { ...terrain, scatter: nextScatter, revision: terrain.revision + 1 };
}

export interface CaveSplineStrokeInput {
  points: Array<{ x: number; z: number; radius: number; height: number }>;
  floorY: number;
  strength?: number;
  targetCaveId?: string | null;
}

/**
 * Atomically commits a smooth drawn 3D cave tunnel spline into TerrainData in a single update:
 * - Grades only open entrance/exit portal mouths near the mountain surface (keeping mountain peaks intact)
 * - Creates a new CaveGrotto oriented outward from the tunnel direction, or cleanly extends an existing cave
 */
export function commitCaveSplineStroke(
  rawTerrain: TerrainData,
  stroke: CaveSplineStrokeInput
): { terrain: TerrainData; caveId: string } {
  const terrain = ensureUpgradedTerrain(rawTerrain);
  const pts = stroke.points;
  if (!pts || pts.length === 0) {
    return { terrain, caveId: stroke.targetCaveId ?? '' };
  }

  const caves: CaveGrotto[] = [...(terrain.caves ?? [])].map((c, idx) =>
    normalizeCaveGrotto(c, idx)
  );
  const updatedHeights = [...terrain.heights];
  const updatedLayers = [...terrain.layers];
  const size = terrain.size;
  const width = size + 1;
  const worldRadius = getTerrainRadius(terrain);
  const step = (2 * worldRadius) / size;
  const strength = Math.max(0.2, Math.min(1.5, stroke.strength ?? 1.0));
  const clampedFloorY = Number(
    Math.max(-18.0, Math.min(14.0, stroke.floorY)).toFixed(2)
  );

  // Grade open portal mouths only where the tunnel starts/ends near exterior terrain above water level
  const portalIndices = pts.length > 1 ? [0, pts.length - 1] : [0];
  for (const pIdx of portalIndices) {
    const pt = pts[pIdx];
    const surfH = sampleTerrainHeight(terrain, pt.x, pt.z);
    if (clampedFloorY >= IslandTerrain.waterLevel + 0.35 && surfH <= clampedFloorY + pt.height * 1.1) {
      const portalR = Math.max(3.4, pt.radius * 1.35);
      const minCol = Math.max(0, Math.floor(((pt.x - portalR + worldRadius) / (2 * worldRadius)) * size));
      const maxCol = Math.min(size, Math.ceil(((pt.x + portalR + worldRadius) / (2 * worldRadius)) * size));
      const minRow = Math.max(0, Math.floor(((pt.z - portalR + worldRadius) / (2 * worldRadius)) * size));
      const maxRow = Math.min(size, Math.ceil(((pt.z + portalR + worldRadius) / (2 * worldRadius)) * size));
      for (let row = minRow; row <= maxRow; row++) {
        for (let col = minCol; col <= maxCol; col++) {
          const vx = -worldRadius + col * step;
          const vz = -worldRadius + row * step;
          const d = Math.hypot(vx - pt.x, vz - pt.z);
          if (d > portalR) continue;
          const idx = row * width + col;
          if (updatedHeights[idx] < clampedFloorY + 3.0) {
            const soft = quinticSmooth(1 - d / portalR);
            if (d < portalR * 0.7) {
              const targetH = Math.max(IslandTerrain.waterLevel + 0.45, clampedFloorY - 0.08);
              updatedHeights[idx] =
                updatedHeights[idx] + (targetH - updatedHeights[idx]) * soft * Math.min(1, 0.82 * strength);
              updatedLayers[idx] = 2; // rock threshold
            } else {
              updatedLayers[idx] = 4; // mossy cave entrance rim
            }
          }
        }
      }
    }
  }

  let targetIdx = stroke.targetCaveId
    ? caves.findIndex((c) => c.id === stroke.targetCaveId)
    : -1;

  if (targetIdx >= 0) {
    const targetCave = { ...caves[targetIdx] };
    const baseFloorY = targetCave.floorElevation ?? clampedFloorY;
    const existingNodes: CaveTunnelNode[] =
      targetCave.tunnelNodes && targetCave.tunnelNodes.length > 0
        ? targetCave.tunnelNodes.map((n) => ({ ...n, floorY: n.floorY ?? baseFloorY }))
        : [
            {
              id: uid(),
              x: targetCave.x,
              z: targetCave.z,
              floorY: baseFloorY,
              radius: Math.max(3.2, 4.0 * (targetCave.scale || 1)),
              height: 4.4,
              moss: targetCave.mossDensity ?? 0.72,
              puddle: targetCave.puddleDensity ?? 0.6,
              grass: targetCave.grassDensity ?? 0.3,
              stalactites: targetCave.stalactiteDensity ?? 0.65,
              stalagmites: targetCave.stalagmiteDensity ?? 0.55,
              crystals: targetCave.crystalDensity ?? 0.35,
              hasDrips: Boolean(targetCave.hasCeilingDrips),
              hasBats: Boolean(targetCave.hasHangingBats),
              hasTorch: true,
            },
          ];

    for (let i = 0; i < pts.length; i++) {
      if (existingNodes.length >= 160) break;
      const pt = pts[i];
      const last = existingNodes[existingNodes.length - 1];
      if (i === 0 && last && Math.hypot(pt.x - last.x, pt.z - last.z) < Math.max(1.2, pt.radius * 0.35)) {
        continue;
      }
      existingNodes.push({
        id: uid(),
        x: pt.x,
        z: pt.z,
        floorY: baseFloorY,
        radius: pt.radius,
        height: pt.height,
        moss: targetCave.mossDensity ?? 0.72,
        puddle: targetCave.puddleDensity ?? 0.6,
        grass: targetCave.grassDensity ?? 0.3,
        stalactites: targetCave.stalactiteDensity ?? 0.65,
        stalagmites: targetCave.stalagmiteDensity ?? 0.55,
        crystals: targetCave.crystalDensity ?? 0.35,
        hasDrips: Boolean(targetCave.hasCeilingDrips),
        hasBats: existingNodes.length % 3 === 0 && Boolean(targetCave.hasHangingBats),
        hasTorch: existingNodes.length % 3 === 1,
      });
    }

    targetCave.floorElevation = baseFloorY;
    targetCave.tunnelNodes = existingNodes;
    caves[targetIdx] = targetCave;
    return {
      terrain: {
        ...terrain,
        heights: updatedHeights,
        layers: updatedLayers,
        caves,
        revision: terrain.revision + 1,
      },
      caveId: targetCave.id,
    };
  }

  // Create a brand new CaveGrotto oriented outward from the initial tunnel direction
  const p0 = pts[0];
  const p1 = pts[Math.min(1, pts.length - 1)];
  const dirDx = p1.x - p0.x;
  const dirDz = p1.z - p0.z;
  const entranceRot =
    Math.hypot(dirDx, dirDz) > 0.25 ? Math.atan2(-dirDx, -dirDz) : Math.atan2(-p0.x, -p0.z);

  const newNodes: CaveTunnelNode[] = pts.map((pt, idx) => ({
    id: uid(),
    x: pt.x,
    z: pt.z,
    floorY: clampedFloorY,
    radius: pt.radius,
    height: pt.height,
    moss: 0.72,
    puddle: 0.55,
    grass: 0.28,
    stalactites: 0.68,
    stalagmites: 0.52,
    crystals: 0.42,
    hasDrips: idx % 2 === 0,
    hasBats: idx > 0 && idx % 3 === 0,
    hasTorch: idx % 3 === 0,
  }));

  const newCave = normalizeCaveGrotto(
    {
      id: uid(),
      x: p0.x,
      z: p0.z,
      floorElevation: clampedFloorY,
      rotation: Number(entranceRot.toFixed(3)),
      scale: Number(Math.max(0.95, Math.min(2.0, p0.radius / 3.6)).toFixed(2)),
      tunnelNodes: newNodes,
    },
    caves.length
  );

  if (caves.length < 32) {
    caves.push(newCave);
  } else {
    caves[caves.length - 1] = newCave;
  }

  return {
    terrain: {
      ...terrain,
      heights: updatedHeights,
      layers: updatedLayers,
      caves,
      revision: terrain.revision + 1,
    },
    caveId: newCave.id,
  };
}

/**
 * Automatically applies organic multi-form weathering across hills, mountain cliffs, riverbanks,
 * and cave sides based on local slope, elevation, and distance to water or caves.
 */
export function applySlopeAutoWeathering(
  rawTerrain: TerrainData,
  degree = 0.72
): TerrainData {
  const terrain = ensureUpgradedTerrain(rawTerrain);
  const size = terrain.size;
  const width = size + 1;
  const worldRadius = getTerrainRadius(terrain);
  const step = (2 * worldRadius) / size;
  const cellCount = width * width;
  const existing =
    terrain.weathering && terrain.weathering.length === cellCount
      ? terrain.weathering
      : null;
  const nextWeather = new Array<number>(cellCount);
  const caves = terrain.caves ?? [];
  const scale = Math.max(0.15, Math.min(1.25, degree));

  for (let row = 0; row < width; row++) {
    const rUp = Math.max(0, row - 1);
    const rDn = Math.min(size, row + 1);
    const vz = -worldRadius + row * step;
    for (let col = 0; col < width; col++) {
      const cLt = Math.max(0, col - 1);
      const cRt = Math.min(size, col + 1);
      const vx = -worldRadius + col * step;
      const idx = row * width + col;
      const h = terrain.heights[idx];

      const gx = (terrain.heights[row * width + cRt] - terrain.heights[row * width + cLt]) / (2 * step);
      const gz = (terrain.heights[rDn * width + col] - terrain.heights[rUp * width + col]) / (2 * step);
      const slope = Math.min(1, Math.hypot(gx, gz) * 0.85);
      const patch = (organicMossPatch(vx * 1.4, vz * 1.4) + 1) * 0.5;
      const rDist = IslandRiver.distanceTo(vx, vz);

      let nearCave = 0;
      for (let ci = 0; ci < caves.length; ci++) {
        const cd = Math.hypot(vx - caves[ci].x, vz - caves[ci].z);
        if (cd < 16) {
          nearCave = Math.max(nearCave, 1 - cd / 16);
        }
      }

      const prev = existing ? unpackTerrainWeathering(existing[idx]) : { moss: 0, cracks: 0, scorch: 0, mud: 0, frost: 0 };

      // Steep cliff faces, ridges & cave surrounds get fractured stone cracks
      const cliffCracks =
        slope > 0.28 || nearCave > 0.15 || h > 6.5
          ? Math.min(0.9, ((slope - 0.2) * 0.85 + nearCave * 0.55 + Math.max(0, h - 6.5) * 0.04) * (0.55 + patch * 0.55) * scale)
          : 0;

      // Damp riverbanks, cave approaches & shaded lower slopes gather moss
      const bankMoss =
        h > IslandTerrain.waterLevel + 0.1 && (rDist < 9.5 || nearCave > 0.2 || (slope > 0.18 && slope < 0.58 && patch > 0.45))
          ? Math.min(0.85, (Math.max(0, 1 - rDist / 10) * 0.55 + nearCave * 0.45 + patch * 0.35) * scale)
          : 0;

      // Wet mud along low shorelines and river edges
      const shoreMud =
        h >= IslandTerrain.waterLevel - 0.35 && h <= IslandTerrain.waterLevel + 1.15 && (rDist < 7.5 || patch > 0.42)
          ? Math.min(0.75, (0.45 + patch * 0.4) * scale)
          : 0;

      // High-altitude frost on tall mountain summits
      const peakFrost = h > 10.5 ? Math.min(0.85, ((h - 10.5) / 6.5) * (0.65 + patch * 0.35) * scale) : 0;

      nextWeather[idx] = packTerrainWeathering(
        Math.max(prev.moss, bankMoss),
        Math.max(prev.cracks, cliffCracks),
        prev.scorch,
        Math.max(prev.mud, shoreMud),
        Math.max(prev.frost, peakFrost)
      );
    }
  }

  return {
    ...terrain,
    weathering: nextWeather,
    revision: terrain.revision + 1,
  };
}

export function clearTerrainWeathering(rawTerrain: TerrainData): TerrainData {
  const terrain = ensureUpgradedTerrain(rawTerrain);
  if (!terrain.weathering) return terrain;
  return {
    ...terrain,
    weathering: undefined,
    revision: terrain.revision + 1,
  };
}

export function clearSelectedTextureMask(rawTerrain: TerrainData): TerrainData {
  const terrain = ensureUpgradedTerrain(rawTerrain);
  const paletteCfg = resolveTexturePaletteSettings(terrain.texturePaletteSettings);
  return {
    ...terrain,
    selectedTextureMask: undefined,
    selectedTextureBaselineHeights: undefined,
    selectedTextureBaselineLayers: undefined,
    selectedTextureBaselineWeathering: undefined,
    selectedTextureBaselineMask: undefined,
    selectedTextureBaselinePaintedMask: undefined,
    texturePaletteSettings: {
      ...paletteCfg,
      selectedElevationOffset: 0,
      selectedTopElevationOffset: 0,
      selectedBottomElevationOffset: 0,
    },
    revision: terrain.revision + 1,
  };
}

export function selectAllTickedTextureCells(
  rawTerrain: TerrainData,
  overrideTicked?: Partial<Record<TerrainTextureSlotId, boolean>>
): TerrainData {
  const terrain = ensureUpgradedTerrain(rawTerrain);
  const size = terrain.size;
  const width = size + 1;
  const cellCount = width * width;
  const paletteCfg = resolveTexturePaletteSettings(terrain.texturePaletteSettings);
  const ticked = overrideTicked ?? paletteCfg.tickedTextures;
  const nextMask = new Array<number>(cellCount).fill(0);

  for (let idx = 0; idx < cellCount; idx++) {
    if (doesCellMatchTickedTextures(terrain, idx, ticked, null)) {
      nextMask[idx] = 1.0;
    }
  }

  return {
    ...terrain,
    selectedTextureMask: nextMask,
    selectedTextureBaselineHeights: undefined,
    selectedTextureBaselineLayers: [...terrain.layers],
    selectedTextureBaselineWeathering:
      terrain.weathering && terrain.weathering.length === cellCount
        ? [...terrain.weathering]
        : new Array<number>(cellCount).fill(0),
    selectedTextureBaselineMask: [...nextMask],
    selectedTextureBaselinePaintedMask: ensurePaintedTextureMask(terrain),
    texturePaletteSettings: {
      ...paletteCfg,
      tickedTextures: ticked,
      selectedElevationOffset: 0,
      selectedTopElevationOffset: 0,
      selectedBottomElevationOffset: 0,
    },
    revision: terrain.revision + 1,
  };
}

const SLOT_TO_LAYER_IDS: Record<TerrainTextureSlotId, number[]> = {
  grass: [0, 9],
  sand: [1],
  rocks: [2],
  snow: [3],
  moss: [4],
  pebbles: [5],
  dirt: [6],
  leaves: [7],
  soil: [8],
  cracks: [],
};

const LAYER_TO_PRIMARY_SLOT: Record<number, TerrainTextureSlotId> = {
  0: 'grass',
  1: 'sand',
  2: 'rocks',
  3: 'snow',
  4: 'moss',
  5: 'pebbles',
  6: 'dirt',
  7: 'leaves',
  8: 'soil',
  9: 'grass',
};

const SOFT_FLOOR_SLOTS = new Set<TerrainTextureSlotId>([
  'grass',
  'leaves',
  'soil',
  'sand',
  'dirt',
]);

const DELIBERATE_FEATURE_LAYERS = new Set<number>([1, 3, 5, 7, 8]);

/**
 * Non-destructively adjusts the altitude of all orange-highlighted painted textures (`selectedTextureMask`)
 * along the terrain/mountain slopes without modifying `terrain.heights` or `terrain.mountainConfig`:
 * - `selectedElevationOffset` (-4.0m .. +4.0m): moves ONLY the highlighted texture(s) up or down the slope
 * - `selectedEdgeBlend` (0 = crisp lip .. 1 = wide blurred feather into surrounding terrain)
 * - `selectedEnvironmentGuard` (0..1 protects competing neighbor textures, steep cliffs, and water edges)
 */
export function applySelectedTextureElevation(
  rawTerrain: TerrainData,
  patch: Partial<
    Pick<
      TerrainTexturePaletteSettings,
      | 'selectedElevationOffset'
      | 'selectedTopElevationOffset'
      | 'selectedBottomElevationOffset'
      | 'selectedEdgeBlend'
      | 'selectedEnvironmentGuard'
    >
  >
): TerrainData {
  const terrain = ensureUpgradedTerrain(rawTerrain);
  const size = terrain.size;
  const width = size + 1;
  const cellCount = width * width;
  const worldRadius = getTerrainRadius(terrain);
  const step = (2 * worldRadius) / size;

  const prevCfg = resolveTexturePaletteSettings(terrain.texturePaletteSettings);
  const nextCfg: TerrainTexturePaletteSettings = {
    ...prevCfg,
    ...patch,
  };

  const baseMask =
    terrain.selectedTextureBaselineMask &&
    terrain.selectedTextureBaselineMask.length === cellCount
      ? terrain.selectedTextureBaselineMask
      : terrain.selectedTextureMask;

  if (!baseMask || baseMask.length !== cellCount || !baseMask.some((v) => v > 0.001)) {
    return {
      ...terrain,
      texturePaletteSettings: nextCfg,
      revision: terrain.revision + 1,
    };
  }

  const baseLayers =
    terrain.selectedTextureBaselineLayers &&
    terrain.selectedTextureBaselineLayers.length === cellCount
      ? terrain.selectedTextureBaselineLayers
      : terrain.layers;

  const hasBaseWeather =
    Boolean(
      terrain.selectedTextureBaselineWeathering &&
        terrain.selectedTextureBaselineWeathering.length === cellCount
    ) || Boolean(terrain.weathering && terrain.weathering.length === cellCount);

  const baseWeather =
    terrain.selectedTextureBaselineWeathering &&
    terrain.selectedTextureBaselineWeathering.length === cellCount
      ? terrain.selectedTextureBaselineWeathering
      : terrain.weathering && terrain.weathering.length === cellCount
      ? terrain.weathering
      : new Array<number>(cellCount).fill(0);

  const basePaintedMask =
    terrain.selectedTextureBaselinePaintedMask &&
    terrain.selectedTextureBaselinePaintedMask.length === cellCount
      ? terrain.selectedTextureBaselinePaintedMask
      : ensurePaintedTextureMask(terrain);

  const baseOffset = Math.max(-120, Math.min(120, nextCfg.selectedElevationOffset));
  const topOffset = Math.max(-120, Math.min(120, nextCfg.selectedTopElevationOffset));
  const bottomOffset = Math.max(-120, Math.min(120, nextCfg.selectedBottomElevationOffset));

  // At zero offset across all elevation sliders, restore the exact baseline textures and highlight mask cleanly.
  if (
    Math.abs(baseOffset) < 0.01 &&
    Math.abs(topOffset) < 0.01 &&
    Math.abs(bottomOffset) < 0.01
  ) {
    return {
      ...terrain,
      layers: [...baseLayers],
      paintedTextureMask: [...basePaintedMask],
      ...(hasBaseWeather ? { weathering: [...baseWeather] } : {}),
      selectedTextureMask: [...baseMask],
      selectedTextureBaselineLayers: [...baseLayers],
      selectedTextureBaselineWeathering: [...baseWeather],
      selectedTextureBaselineMask: [...baseMask],
      selectedTextureBaselinePaintedMask: [...basePaintedMask],
      texturePaletteSettings: nextCfg,
      revision: terrain.revision + 1,
    };
  }

  // Determine which texture slots are participating in this highlight
  let activeSlots = (Object.keys(nextCfg.tickedTextures) as TerrainTextureSlotId[]).filter((k) =>
    Boolean(nextCfg.tickedTextures[k])
  );
  if (activeSlots.length === 0) {
    const slotCounts: Partial<Record<TerrainTextureSlotId, number>> = {};
    for (let i = 0; i < cellCount; i++) {
      if ((baseMask[i] ?? 0) <= 0.02) continue;
      const bw = unpackTerrainWeathering(baseWeather[i] ?? 0);
      if (bw.cracks >= 0.14) slotCounts.cracks = (slotCounts.cracks ?? 0) + 1;
      if (bw.moss >= 0.15) slotCounts.moss = (slotCounts.moss ?? 0) + 1;
      const slot = LAYER_TO_PRIMARY_SLOT[baseLayers[i] ?? 6];
      if (slot) slotCounts[slot] = (slotCounts[slot] ?? 0) + 1;
    }
    let bestSlot: TerrainTextureSlotId = 'snow';
    let bestCount = -1;
    for (const [k, v] of Object.entries(slotCounts) as [TerrainTextureSlotId, number][]) {
      if (v > bestCount) {
        bestCount = v;
        bestSlot = k;
      }
    }
    activeSlots = [bestSlot];
  }

  const activeLayerIds = new Set<number>();
  let tracksCracks = false;
  let tracksWeatherMoss = false;
  for (const s of activeSlots) {
    for (const lid of SLOT_TO_LAYER_IDS[s]) {
      activeLayerIds.add(lid);
    }
    if (s === 'cracks') tracksCracks = true;
    if (s === 'moss') tracksWeatherMoss = true;
  }

  const cellMatchesActive = (idx: number): boolean => {
    const lv = baseLayers[idx] ?? 6;
    if (activeLayerIds.has(lv)) return true;
    if (tracksCracks || tracksWeatherMoss) {
      const bw = unpackTerrainWeathering(baseWeather[idx] ?? 0);
      if (tracksCracks && bw.cracks >= 0.14) return true;
      if (tracksWeatherMoss && bw.moss >= 0.15) return true;
    }
    return false;
  };

  // Bounding box & elevation band around highlighted cells + generous padding for slope projection
  const heights = terrain.heights; // STRICTLY READ-ONLY
  let minRow = size;
  let maxRow = 0;
  let minCol = size;
  let maxCol = 0;
  let baseMinH = Infinity;
  let baseMaxH = -Infinity;
  for (let r = 0; r <= size; r++) {
    const rowOff = r * width;
    for (let c = 0; c <= size; c++) {
      const idx = rowOff + c;
      if ((baseMask[idx] ?? 0) > 0.02) {
        if (r < minRow) minRow = r;
        if (r > maxRow) maxRow = r;
        if (c < minCol) minCol = c;
        if (c > maxCol) maxCol = c;
        const ch = heights[idx] ?? 1.15;
        if (ch < baseMinH) baseMinH = ch;
        if (ch > baseMaxH) baseMaxH = ch;
      }
    }
  }

  const maxAbsOffset = Math.max(
    Math.abs(baseOffset),
    Math.abs(baseOffset + topOffset),
    Math.abs(baseOffset + bottomOffset)
  );
  const padCells = Math.min(
    size,
    Math.max(12, Math.ceil((maxAbsOffset * 10 + 10) / Math.max(0.25, step)))
  );
  const bMinR = Math.max(0, minRow - padCells);
  const bMaxR = Math.min(size, maxRow + padCells);
  const bMinC = Math.max(0, minCol - padCells);
  const bMaxC = Math.min(size, maxCol + padCells);

  let localMinH = Infinity;
  let localMaxH = -Infinity;
  for (let r = bMinR; r <= bMaxR; r++) {
    const rowOff = r * width;
    for (let c = bMinC; c <= bMaxC; c++) {
      const h = heights[rowOff + c] ?? 1.15;
      if (h < localMinH) localMinH = h;
      if (h > localMaxH) localMaxH = h;
    }
  }

  // Completely flat terrain has no elevation contour to slide along; keep textures & heights unchanged.
  if (localMaxH - localMinH < 0.12) {
    return {
      ...terrain,
      layers: [...baseLayers],
      paintedTextureMask: [...basePaintedMask],
      ...(hasBaseWeather ? { weathering: [...baseWeather] } : {}),
      selectedTextureMask: [...baseMask],
      selectedTextureBaselineLayers: [...baseLayers],
      selectedTextureBaselineWeathering: [...baseWeather],
      selectedTextureBaselineMask: [...baseMask],
      selectedTextureBaselinePaintedMask: [...basePaintedMask],
      texturePaletteSettings: nextCfg,
      revision: terrain.revision + 1,
    };
  }

  // Two-pass 3x3 smoothed heightfield for macro gradient direction so walks never snag in 1-cell noise
  const bboxW = bMaxC - bMinC + 1;
  const bboxH = bMaxR - bMinR + 1;
  const smoothA = new Float32Array(bboxW * bboxH);
  const smoothB = new Float32Array(bboxW * bboxH);
  for (let r = bMinR; r <= bMaxR; r++) {
    const br = r - bMinR;
    for (let c = bMinC; c <= bMaxC; c++) {
      smoothA[br * bboxW + (c - bMinC)] = heights[r * width + c] ?? 1.15;
    }
  }
  const blurPass = (src: Float32Array, dst: Float32Array) => {
    for (let br = 0; br < bboxH; br++) {
      const rUp = Math.max(0, br - 1);
      const rDn = Math.min(bboxH - 1, br + 1);
      for (let bc = 0; bc < bboxW; bc++) {
        const cLt = Math.max(0, bc - 1);
        const cRt = Math.min(bboxW - 1, bc + 1);
        dst[br * bboxW + bc] =
          (src[br * bboxW + bc] * 4 +
            (src[br * bboxW + cLt] +
              src[br * bboxW + cRt] +
              src[rUp * bboxW + bc] +
              src[rDn * bboxW + bc]) *
              2 +
            src[rUp * bboxW + cLt] +
            src[rUp * bboxW + cRt] +
            src[rDn * bboxW + cLt] +
            src[rDn * bboxW + cRt]) /
          16;
      }
    }
  };
  blurPass(smoothA, smoothB);
  blurPass(smoothB, smoothA);

  const sampleBilinearGrid = (arr: ArrayLike<number>, gc: number, gr: number): number => {
    const cg = Math.max(0, Math.min(size, gc));
    const rg = Math.max(0, Math.min(size, gr));
    const c0 = Math.floor(cg);
    const r0 = Math.floor(rg);
    const c1 = Math.min(size, c0 + 1);
    const r1 = Math.min(size, r0 + 1);
    const tx = cg - c0;
    const tz = rg - r0;
    const v00 = arr[r0 * width + c0] ?? 0;
    const v10 = arr[r0 * width + c1] ?? 0;
    const v01 = arr[r1 * width + c0] ?? 0;
    const v11 = arr[r1 * width + c1] ?? 0;
    return (v00 + (v10 - v00) * tx) * (1 - tz) + (v01 + (v11 - v01) * tx) * tz;
  };

  const sampleSmooth = (gc: number, gr: number): number => {
    const cg = Math.max(0, Math.min(bboxW - 1, gc - bMinC));
    const rg = Math.max(0, Math.min(bboxH - 1, gr - bMinR));
    const c0 = Math.floor(cg);
    const r0 = Math.floor(rg);
    const c1 = Math.min(bboxW - 1, c0 + 1);
    const r1 = Math.min(bboxH - 1, r0 + 1);
    const tx = cg - c0;
    const tz = rg - r0;
    const v00 = smoothA[r0 * bboxW + c0];
    const v10 = smoothA[r0 * bboxW + c1];
    const v01 = smoothA[r1 * bboxW + c0];
    const v11 = smoothA[r1 * bboxW + c1];
    return (v00 + (v10 - v00) * tx) * (1 - tz) + (v01 + (v11 - v01) * tx) * tz;
  };

  // Compute underlay layers for highlighted cells that get uncovered when shifted away.
  // Multi-source BFS inward from surrounding non-selected cells restores the natural terrain underneath (e.g. Rock/Grass under Snow).
  const underlay = new Int16Array(cellCount).fill(-1);
  const bfsQueue = new Int32Array(bboxW * bboxH);
  let qHead = 0;
  let qTail = 0;

  for (let r = bMinR; r <= bMaxR; r++) {
    const rowOff = r * width;
    for (let c = bMinC; c <= bMaxC; c++) {
      const idx = rowOff + c;
      if ((baseMask[idx] ?? 0) <= 0.02 && !activeLayerIds.has(baseLayers[idx] ?? 6)) {
        underlay[idx] = baseLayers[idx] ?? 6;
        bfsQueue[qTail++] = idx;
      }
    }
  }

  while (qHead < qTail) {
    const cur = bfsQueue[qHead++];
    const cr = Math.floor(cur / width);
    const cc = cur - cr * width;
    const ul = underlay[cur];
    const neighbors = [
      cr > bMinR ? cur - width : -1,
      cr < bMaxR ? cur + width : -1,
      cc > bMinC ? cur - 1 : -1,
      cc < bMaxC ? cur + 1 : -1,
    ];
    for (let k = 0; k < 4; k++) {
      const nb = neighbors[k];
      if (nb >= 0 && underlay[nb] === -1) {
        underlay[nb] = ul;
        bfsQueue[qTail++] = nb;
      }
    }
  }

  // Fallback underlay if the entire bbox belonged to the selected texture
  for (let r = bMinR; r <= bMaxR; r++) {
    const rowOff = r * width;
    for (let c = bMinC; c <= bMaxC; c++) {
      const idx = rowOff + c;
      if (underlay[idx] !== -1) continue;
      const h = heights[idx] ?? 1.15;
      if (h <= IslandTerrain.waterLevel + 0.55 && !activeLayerIds.has(1)) {
        underlay[idx] = 1;
      } else if (h >= 5.5 && !activeLayerIds.has(2)) {
        underlay[idx] = 2;
      } else if (!activeLayerIds.has(0)) {
        underlay[idx] = 0;
      } else if (!activeLayerIds.has(6)) {
        underlay[idx] = 6;
      } else {
        underlay[idx] = 2;
      }
    }
  }

  const pickNearestMatchedSource = (sx: number, sz: number): number => {
    const c0 = Math.max(0, Math.min(size, Math.floor(sx)));
    const r0 = Math.max(0, Math.min(size, Math.floor(sz)));
    const c1 = Math.min(size, c0 + 1);
    const r1 = Math.min(size, r0 + 1);
    const candidates = [
      r0 * width + c0,
      r0 * width + c1,
      r1 * width + c0,
      r1 * width + c1,
    ];
    let bestIdx = -1;
    let bestScore = -Infinity;
    for (let k = 0; k < candidates.length; k++) {
      const ci = candidates[k];
      const cm = baseMask[ci] ?? 0;
      if (cm <= 0.02 || !cellMatchesActive(ci)) continue;
      const cr = Math.floor(ci / width);
      const cc = ci - cr * width;
      const dist = Math.hypot(cc - sx, cr - sz);
      const score = cm * 2.0 - dist;
      if (score > bestScore) {
        bestScore = score;
        bestIdx = ci;
      }
    }
    if (bestIdx >= 0) return bestIdx;
    // Slight 1-cell fallback radius for soft mask fringes
    const rc = Math.round(sz);
    const cc = Math.round(sx);
    for (let dr = -1; dr <= 1; dr++) {
      const nr = Math.max(0, Math.min(size, rc + dr));
      for (let dc = -1; dc <= 1; dc++) {
        const nc = Math.max(0, Math.min(size, cc + dc));
        const ni = nr * width + nc;
        if ((baseMask[ni] ?? 0) > 0.02 && cellMatchesActive(ni)) {
          return ni;
        }
      }
    }
    return -1;
  };

  const nextLayers = [...baseLayers];
  const nextWeather = [...baseWeather];
  const nextMask = new Array<number>(cellCount).fill(0);
  const nextPaintedMask = [...basePaintedMask];

  // First, clear shifted texture presence at originally selected cells; cells that remain
  // covered at the new offset will be re-populated below.
  for (let r = bMinR; r <= bMaxR; r++) {
    const rowOff = r * width;
    for (let c = bMinC; c <= bMaxC; c++) {
      const idx = rowOff + c;
      if ((baseMask[idx] ?? 0) <= 0.02) continue;
      if (activeLayerIds.has(baseLayers[idx] ?? 6)) {
        nextLayers[idx] = underlay[idx];
        const ul = underlay[idx];
        nextPaintedMask[idx] =
          ul === (terrain.freeformWorld ? 6 : 0) || ul === 1 ? 0 : nextPaintedMask[idx];
      }
      if (tracksCracks || (tracksWeatherMoss && baseLayers[idx] !== 4)) {
        const curW = unpackTerrainWeathering(nextWeather[idx] ?? 0);
        nextWeather[idx] = packTerrainWeathering(
          tracksWeatherMoss && baseLayers[idx] !== 4 ? 0 : curW.moss,
          tracksCracks ? 0 : curW.cracks,
          curW.scorch,
          curW.mud,
          curW.frost
        );
      }
    }
  }

  const edgeBlend = Math.max(0, Math.min(1, nextCfg.selectedEdgeBlend));
  const guard = Math.max(0, Math.min(1, nextCfg.selectedEnvironmentGuard));
  const hasIndependentEdgeOffsets =
    Math.abs(topOffset) >= 0.01 || Math.abs(bottomOffset) >= 0.01;
  const newMinH = baseMinH + baseOffset + bottomOffset;
  const newMaxH = baseMaxH + baseOffset + topOffset;
  const newSpan = newMaxH - newMinH;
  const walkStepCells = 0.45;
  const maxWalkSteps = Math.min(300, Math.max(48, padCells * 2));

  if (newSpan > 0.02) {
    for (let row = bMinR; row <= bMaxR; row++) {
      const rowOff = row * width;
      const vz = -worldRadius + row * step;
      for (let col = bMinC; col <= bMaxC; col++) {
        const idx = rowOff + col;
        const h0 = heights[idx] ?? 1.15;

        if (hasIndependentEdgeOffsets && (h0 < newMinH - 0.04 || h0 > newMaxH + 0.04)) {
          continue;
        }

        let hTarget: number;
        if (hasIndependentEdgeOffsets) {
          const u = Math.max(0, Math.min(1, (h0 - newMinH) / newSpan));
          hTarget = baseMinH + u * (baseMaxH - baseMinH);
        } else {
          hTarget = h0 - baseOffset;
        }

        const cellWalkDir = hTarget < h0 ? -1 : 1;
        if (cellWalkDir < 0 && hTarget < localMinH - 0.01) continue;

        let gc = col;
        let gr = row;
        let prevGc = gc;
        let prevGr = gr;
        let hc = h0;
        let prevH = h0;
        let foundCrossing = false;
        let srcX = gc;
        let srcZ = gr;

        for (let s = 0; s <= maxWalkSteps; s++) {
          hc = sampleBilinearGrid(heights, gc, gr);
          if (
            (s === 0 && Math.abs(hc - hTarget) <= 1e-4) ||
            (cellWalkDir < 0 ? hc <= hTarget : hc >= hTarget)
          ) {
            if (s === 0) {
              srcX = gc;
              srcZ = gr;
            } else {
              const denom = cellWalkDir < 0 ? prevH - hc : hc - prevH;
              const numer = cellWalkDir < 0 ? prevH - hTarget : hTarget - prevH;
              const t = denom > 1e-5 ? Math.max(0, Math.min(1, numer / denom)) : 1;
              srcX = prevGc + (gc - prevGc) * t;
              srcZ = prevGr + (gr - prevGr) * t;
            }
            foundCrossing = true;
            break;
          }

          let gx = (sampleSmooth(gc + 0.75, gr) - sampleSmooth(gc - 0.75, gr)) / 1.5;
          let gz = (sampleSmooth(gc, gr + 0.75) - sampleSmooth(gc, gr - 0.75)) / 1.5;
          let gLen = Math.hypot(gx, gz);
          if (gLen < 0.015) {
            gx = (sampleSmooth(gc + 2.0, gr) - sampleSmooth(gc - 2.0, gr)) / 4.0;
            gz = (sampleSmooth(gc, gr + 2.0) - sampleSmooth(gc, gr - 2.0)) / 4.0;
            gLen = Math.hypot(gx, gz);
          }
          if (gLen < 0.012) {
            break;
          }

          prevGc = gc;
          prevGr = gr;
          prevH = hc;
          gc = Math.max(bMinC, Math.min(bMaxC, gc + (cellWalkDir * gx * walkStepCells) / gLen));
          gr = Math.max(bMinR, Math.min(bMaxR, gr + (cellWalkDir * gz * walkStepCells) / gLen));
        }

        let rawM = 0;
        let sourceIdx = -1;
        if (foundCrossing) {
          rawM = sampleBilinearGrid(baseMask, srcX, srcZ);
          if (rawM > 0.02) {
            sourceIdx = pickNearestMatchedSource(srcX, srcZ);
          }
        } else if (cellWalkDir > 0 && h0 <= newMaxH + 0.04) {
          // Walking uphill reached a mountain summit peak before hitting hTarget:
          // keep the peak cap covered if the summit itself was highlighted and remains below newMaxH.
          const mEnd = sampleBilinearGrid(baseMask, gc, gr);
          if (mEnd > 0.2 && hc >= h0 - 0.05) {
            rawM = mEnd;
            sourceIdx = pickNearestMatchedSource(gc, gr);
          }
        }

      if (rawM <= 0.02 || sourceIdx < 0) continue;

      // Apply Edge Blend (0 = crisp lip .. 1 = soft organic feathered fade)
      const vx = -worldRadius + col * step;
      let effectiveM = rawM;
      if (edgeBlend <= 0.15) {
        effectiveM = rawM >= 0.42 ? 1.0 : 0.0;
      } else {
        const macroN = (organicMossPatch(vx * 0.48, vz * 0.48) + 1) * 0.5;
        const fineN = Math.sin(vx * 1.45 + vz * 1.25) * 0.5 + 0.5;
        const featherNoise = macroN * 0.7 + fineN * 0.3;
        const dithered = rawM + (featherNoise - 0.5) * edgeBlend * 0.65;
        effectiveM = dithered >= 0.48 ? Math.max(rawM, Math.min(1, dithered)) : 0;
      }
      if (effectiveM <= 0.05) continue;

      const srcLayer = baseLayers[sourceIdx] ?? 6;
      const srcPrimarySlot =
        tracksCracks && unpackTerrainWeathering(baseWeather[sourceIdx] ?? 0).cracks >= 0.14
          ? 'cracks'
          : LAYER_TO_PRIMARY_SLOT[srcLayer] ?? activeSlots[0];

      // Apply Neighbor & Environment Guard on newly reached destination cells
      const wasOriginallySelected = (baseMask[idx] ?? 0) > 0.05;
      if (guard > 0.02 && !wasOriginallySelected) {
        // 1. Water edge guard (protect shorelines for non-sand/pebble textures)
        if (
          srcPrimarySlot !== 'sand' &&
          srcPrimarySlot !== 'pebbles' &&
          h0 <= IslandTerrain.waterLevel + 0.12 + guard * 0.35
        ) {
          effectiveM *= Math.max(0, 1 - guard * 1.2);
        }
        // 2. Steep cliff guard for soft floor textures
        if (SOFT_FLOOR_SLOTS.has(srcPrimarySlot)) {
          const cLt = Math.max(0, col - 1);
          const cRt = Math.min(size, col + 1);
          const rUp = Math.max(0, row - 1);
          const rDn = Math.min(size, row + 1);
          const sgx =
            ((heights[row * width + cRt] ?? h0) - (heights[row * width + cLt] ?? h0)) /
            (2 * step);
          const sgz =
            ((heights[rDn * width + col] ?? h0) - (heights[rUp * width + col] ?? h0)) /
            (2 * step);
          const slope = Math.hypot(sgx, sgz);
          if (slope > 0.92 - guard * 0.32) {
            effectiveM *= Math.max(0, 1 - guard * 1.2);
          }
        }
        // 3. Competing deliberate painted neighbor guard
        const destLayer = baseLayers[idx] ?? 6;
        if (
          guard >= 0.3 &&
          !activeLayerIds.has(destLayer) &&
          DELIBERATE_FEATURE_LAYERS.has(destLayer) &&
          rawM < 0.35 + guard * 0.45
        ) {
          effectiveM = 0;
        }
      }

      if (effectiveM <= 0.05) continue;

      nextMask[idx] = Math.min(1, Math.max(nextMask[idx], effectiveM));

      if (activeLayerIds.has(srcLayer)) {
        nextLayers[idx] = srcLayer;
        nextPaintedMask[idx] = 1;
      }

      if (tracksCracks || tracksWeatherMoss) {
        const srcW = unpackTerrainWeathering(baseWeather[sourceIdx] ?? 0);
        const dstW = unpackTerrainWeathering(nextWeather[idx] ?? 0);
        const nextCracks =
          tracksCracks && srcW.cracks >= 0.14
            ? Math.max(dstW.cracks, Math.min(1, srcW.cracks * effectiveM))
            : dstW.cracks;
        const nextMoss =
          tracksWeatherMoss && srcLayer !== 4 && srcW.moss >= 0.15
            ? Math.max(dstW.moss, Math.min(1, srcW.moss * effectiveM))
            : dstW.moss;
        if (nextCracks !== dstW.cracks || nextMoss !== dstW.moss) {
          nextWeather[idx] = packTerrainWeathering(
            nextMoss,
            nextCracks,
            dstW.scorch,
            dstW.mud,
            dstW.frost
          );
        }
      }
    }
  }
  }

  return {
    ...terrain,
    layers: nextLayers,
    paintedTextureMask: nextPaintedMask,
    ...(hasBaseWeather || tracksCracks || tracksWeatherMoss
      ? { weathering: nextWeather }
      : {}),
    selectedTextureMask: nextMask,
    selectedTextureBaselineLayers: [...baseLayers],
    selectedTextureBaselineWeathering: [...baseWeather],
    selectedTextureBaselineMask: [...baseMask],
    selectedTextureBaselinePaintedMask: [...basePaintedMask],
    texturePaletteSettings: nextCfg,
    revision: terrain.revision + 1,
  };
}


export type Overview2DBrushId =
  | 'terrain'
  | 'coniferWoods'
  | 'deciduousWoods'
  | 'bushes'
  | 'wildflowers'
  | 'plants'
  | 'rocks'
  | 'hills'
  | 'beaches'
  | 'lakes'
  | 'rivers'
  | 'caves'
  | 'roads'
  | 'erase';

export function apply2DOverviewBrushStroke(
  rawTerrain: TerrainData,
  brushId: Overview2DBrushId,
  x: number,
  z: number,
  radius: number,
  density = 0.65,
  isStrokeStart = false
): TerrainData {
  const terrain = ensureUpgradedTerrain(rawTerrain);
  const size = terrain.size;
  const width = size + 1;
  const worldRadius = getTerrainRadius(terrain);
  const step = (2 * worldRadius) / size;
  const r = Math.max(2, radius);
  const minCol = Math.max(1, Math.floor(((x - r + worldRadius) / (2 * worldRadius)) * size) - 1);
  const maxCol = Math.min(size - 1, Math.ceil(((x + r + worldRadius) / (2 * worldRadius)) * size) + 1);
  const minRow = Math.max(1, Math.floor(((z - r + worldRadius) / (2 * worldRadius)) * size) - 1);
  const maxRow = Math.min(size - 1, Math.ceil(((z + r + worldRadius) / (2 * worldRadius)) * size) + 1);

  if (brushId === 'terrain') {
    const nextHeights = [...terrain.heights];
    const nextLayers = [...terrain.layers];
    for (let row = minRow; row <= maxRow; row++) {
      for (let col = minCol; col <= maxCol; col++) {
        const vx = -worldRadius + col * step;
        const vz = -worldRadius + row * step;
        const d = Math.hypot(vx - x, vz - z);
        if (d > r) continue;
        const idx = row * width + col;
        const soft = quinticSmooth(1 - d / r);
        const targetH = IslandTerrain.baseTop;
        if (nextHeights[idx] < targetH) {
          nextHeights[idx] = nextHeights[idx] + (targetH - nextHeights[idx]) * Math.min(1, soft * 0.92 + 0.12);
        }
        if (soft > 0.2 && nextHeights[idx] <= IslandTerrain.baseTop + 0.6) {
          nextLayers[idx] = 1; // warm yellow sand/terrain surface
        }
      }
    }
    return {
      ...terrain,
      heights: nextHeights,
      layers: nextLayers,
      freeformWorld: true,
      revision: terrain.revision + 1,
    };
  }

  if (brushId === 'hills') {
    return applyTerrainBrush(terrain, 'raiseGround', x, z, r, undefined, {
      strength: 0.45 + density * 0.85,
      falloff: 'smooth',
    });
  }
  if (brushId === 'beaches') {
    return applyTerrainBrush(terrain, 'paintSand', x, z, r);
  }
  if (brushId === 'caves') {
    if (!isStrokeStart) return terrain;
    return applyTerrainBrush(terrain, 'carveCave', x, z, Math.max(4.5, Math.min(10, r)));
  }

  if (brushId === 'lakes' || brushId === 'rivers') {
    const nextHeights = [...terrain.heights];
    const nextLayers = [...terrain.layers];
    const bedY = IslandTerrain.waterLevel - (brushId === 'lakes' ? 1.5 : 1.2);
    for (let row = minRow; row <= maxRow; row++) {
      for (let col = minCol; col <= maxCol; col++) {
        const vx = -worldRadius + col * step;
        const vz = -worldRadius + row * step;
        const d = Math.hypot(vx - x, vz - z);
        if (d > r) continue;
        const soft = quinticSmooth(1 - d / r);
        const idx = row * width + col;
        nextHeights[idx] = nextHeights[idx] * (1 - soft * 0.72) + bedY * (soft * 0.72);
        if (soft > 0.25) nextLayers[idx] = 1;
      }
    }
    const waterBodies = [...(terrain.waterBodies ?? createDefaultWaterBodies())];
    if (isStrokeStart && brushId === 'lakes') {
      const nearby = waterBodies.some(
        (wb) => wb.kind === 'lake' && Math.hypot(wb.center[0] - x, wb.center[1] - z) < r * 1.15
      );
      if (!nearby) {
        waterBodies.push({
          id: uid(),
          name: `Painted Lake ${waterBodies.length + 1}`,
          kind: 'lake',
          center: [x, z],
          radiusX: Math.max(6, r * 0.9),
          radiusZ: Math.max(6, r * 0.85),
          width: r * 1.2,
          waterLevelOffset: 0,
          waterColor: '#2E86AB',
          deepMurkColor: '#0C2D48',
          opacity: 0.86,
          depth: 2.3,
          foamAmount: 0.55,
          waveSpeed: 0.75,
          windRipple: 0.5,
          flowSpeed: 0.2,
          flowAngleDeg: 0,
          bankSlope: 0.6,
          bankSmoothness: 0.75,
          shoreNoise: 0.35,
        });
      }
    } else if (brushId === 'rivers') {
      let activeRiver = waterBodies.find((wb) => wb.id.startsWith('water-2d-river-'));
      if (isStrokeStart || !activeRiver) {
        activeRiver = {
          id: `water-2d-river-${uid()}`,
          name: `Painted Creek ${waterBodies.filter((w) => w.kind === 'river' || w.kind === 'stream').length + 1}`,
          kind: 'stream',
          center: [x, z],
          points: [[x, z]],
          radiusX: r,
          radiusZ: r,
          width: Math.max(3.2, r * 0.95),
          waterLevelOffset: 0,
          waterColor: '#2A9D8F',
          deepMurkColor: '#0E3E44',
          opacity: 0.84,
          depth: 1.5,
          foamAmount: 0.65,
          waveSpeed: 0.9,
          windRipple: 0.55,
          flowSpeed: 1.2,
          flowAngleDeg: 0,
          bankSlope: 0.5,
          bankSmoothness: 0.7,
          shoreNoise: 0.35,
        };
        waterBodies.push(activeRiver);
      } else {
        const pts = activeRiver.points ?? [activeRiver.center];
        const last = pts[pts.length - 1];
        if (!last || Math.hypot(last[0] - x, last[1] - z) >= 3.2) {
          const updatedPts: [number, number][] = [...pts, [x, z]];
          const idx = waterBodies.findIndex((w) => w.id === activeRiver!.id);
          if (idx >= 0) waterBodies[idx] = { ...activeRiver, points: updatedPts };
        }
      }
    }
    return {
      ...terrain,
      heights: nextHeights,
      layers: nextLayers,
      waterBodies,
      revision: terrain.revision + 1,
    };
  }

  if (brushId === 'roads') {
    const roadCfg = terrain.dirtAndRoadConfig ?? createDefaultDirtAndRoadConfig();
    const roads = [...(terrain.roads ?? [])];
    if (isStrokeStart || roads.length === 0) {
      roads.push({
        id: uid(),
        name: `Trail ${roads.length + 1}`,
        points: [[x, z]],
        width: Math.max(1.6, Math.min(6.0, r * 0.48)),
        recessDepth: roadCfg.defaultRoadRecess,
        bankSlopeAngle: roadCfg.defaultRoadBankAngle,
        edgeTransition: roadCfg.defaultRoadEdgeTransition,
        borderScatter: roadCfg.defaultBorderKind,
        borderDensity: roadCfg.defaultBorderDensity,
        borderRandomness: roadCfg.defaultBorderRandomness,
        borderCustomAssetId: roadCfg.defaultBorderAssetId,
      });
    } else {
      const lastRoad = roads[roads.length - 1];
      const prevPt = lastRoad.points[lastRoad.points.length - 1];
      if (!prevPt || Math.hypot(prevPt[0] - x, prevPt[1] - z) >= 2.5) {
        roads[roads.length - 1] = {
          ...lastRoad,
          points: [...lastRoad.points, [x, z]],
        };
      }
    }
    const painted = applyTerrainBrush(terrain, 'paintRoad', x, z, Math.max(2.2, r * 0.45), undefined, {
      strength: 0.9,
    });
    return { ...painted, roads };
  }

  if (brushId === 'erase') {
    const nextHeights = [...terrain.heights];
    const nextLayers = [...terrain.layers];
    for (let row = minRow; row <= maxRow; row++) {
      for (let col = minCol; col <= maxCol; col++) {
        const vx = -worldRadius + col * step;
        const vz = -worldRadius + row * step;
        const d = Math.hypot(vx - x, vz - z);
        if (d > r) continue;
        const soft = quinticSmooth(1 - d / r);
        const idx = row * width + col;
        nextHeights[idx] = nextHeights[idx] * (1 - soft * 0.55) + IslandTerrain.baseTop * (soft * 0.55);
        if (soft > 0.35) nextLayers[idx] = 0;
      }
    }
    const filteredScatter = terrain.scatter.filter((s) => Math.hypot(s.x - x, s.z - z) > r);
    const filteredCaves = (terrain.caves ?? []).filter((c) => Math.hypot(c.x - x, c.z - z) > r);
    return {
      ...terrain,
      heights: nextHeights,
      layers: nextLayers,
      scatter: filteredScatter,
      caves: filteredCaves,
      revision: terrain.revision + 1,
    };
  }

  if (brushId === 'rocks') {
    const rockCfg = terrain.floraScatterSettings?.rocks;
    const passes = Math.max(1, Math.round(density * 2));
    let cur = terrain;
    for (let p = 0; p < passes; p++) {
      cur = applyTerrainBrush(cur, 'scatterRock', x, z, r, undefined, {
        rockConfig: rockCfg,
      });
    }
    return cur;
  }

  // Resolve selected botanical variants from the Flora inspector for 2D Plants & Flowers brushes
  const defaultPlantSlots: [string, string, string, string] = [
    'plant:bananaClump',
    'plant:elephantEar',
    'plant:swordAgave',
    'plant:fairyLantern',
  ];
  const defaultFlowerSlots: [string, string, string, string] = [
    'flower:meadowBlossom',
    'flower:sunlitDaisy',
    'flower:violetOrchid',
    'flower:crimsonTulip',
  ];
  const resolveBotanicalPool = (mode: 'plants' | 'wildflowers'): string[] => {
    const fs = terrain.floraScatterSettings;
    if (mode === 'plants') {
      const slots = fs?.plantSlots ?? defaultPlantSlots;
      if (fs?.plantEnabledSlots) {
        const picked = slots.filter((_, idx) => fs.plantEnabledSlots?.[idx]);
        if (picked.length > 0) return picked;
      }
      if (fs && fs.plantPaintAll === false) {
        return [slots[Math.max(0, Math.min(3, fs.activePlantSlot ?? 0))] ?? slots[0]];
      }
      return [...slots];
    }
    const slots = fs?.flowerSlots ?? defaultFlowerSlots;
    if (fs?.flowerEnabledSlots) {
      const picked = slots.filter((_, idx) => fs.flowerEnabledSlots?.[idx]);
      if (picked.length > 0) return picked;
    }
    if (fs && fs.flowerPaintAll === false) {
      return [slots[Math.max(0, Math.min(3, fs.activeFlowerSlot ?? 0))] ?? slots[0]];
    }
    return [...slots];
  };

  const botanicalPool =
    brushId === 'plants' || brushId === 'wildflowers' ? resolveBotanicalPool(brushId) : null;

  // Generic botanical blocking brushes
  const targetCount = Math.max(
    1,
    Math.round(density * (brushId === 'wildflowers' ? 7 : brushId === 'plants' ? 5 : 4))
  );
  const minSpacing =
    brushId === 'wildflowers'
      ? 1.05
      : brushId === 'plants'
      ? 1.3
      : brushId === 'bushes'
      ? 1.8
      : 2.6;
  const nextScatter = [...terrain.scatter];
  for (let i = 0; i < targetCount; i++) {
    if (nextScatter.length >= 3600) break;
    const ang = Math.random() * Math.PI * 2;
    const dist = Math.sqrt(Math.random()) * r;
    const sx = x + Math.cos(ang) * dist;
    const sz = z + Math.sin(ang) * dist;
    if (
      terrain.freeformWorld
        ? Math.abs(sx) >= worldRadius * 0.96 || Math.abs(sz) >= worldRadius * 0.96
        : Math.hypot(sx, sz) >= worldRadius * 0.94
    ) {
      continue;
    }
    if (nextScatter.some((item) => Math.hypot(item.x - sx, item.z - sz) < minSpacing)) continue;
    let kind: ScatterItem['kind'] = 'oak';
    if (brushId === 'coniferWoods') kind = 'pine';
    else if (brushId === 'deciduousWoods') kind = Math.random() < 0.32 ? 'birch' : 'oak';
    else if (brushId === 'bushes') kind = Math.random() < 0.3 ? 'berryBush' : 'bush';
    else if (brushId === 'wildflowers') kind = 'flower';
    else if (brushId === 'plants') kind = 'plant';

    let customAssetId: string | undefined;
    let botanicalPresetId: string | undefined;
    if (botanicalPool && botanicalPool.length > 0) {
      const picked = botanicalPool[Math.floor(Math.random() * botanicalPool.length)];
      if (picked.startsWith('asset:')) {
        customAssetId = picked.slice('asset:'.length);
      } else {
        botanicalPresetId = picked;
      }
    }

    nextScatter.push({
      id: uid(),
      kind,
      customAssetId,
      botanicalPresetId,
      x: sx,
      z: sz,
      size:
        kind === 'pine' || kind === 'oak' || kind === 'birch'
          ? 0.92 + Math.random() * 0.55
          : kind === 'plant'
          ? 0.85 + Math.random() * 0.45
          : 0.78 + Math.random() * 0.48,
      rotation: Math.random() * Math.PI * 2,
    });
  }
  return { ...terrain, scatter: nextScatter, revision: terrain.revision + 1 };
}


