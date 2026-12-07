import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import type { CustomAssetMeta, GameLevel, GameProject, LevelEntity } from '../../types/maker';
import {
  createMakerRenderer,
  detectSoftwareGl,
  disposeObject3D,
} from '../../three/islandScene';
import {
  instantiateStudioActor,
  listStudioActors,
} from '../../three/universalMotionAdapter';

export interface LogicCharacterViewport3DProps {
  project: GameProject;
  level: GameLevel;
  customAssets: CustomAssetMeta[];
  selectedEntity: LevelEntity | null;
  activeAction: 'idle' | 'wave' | 'chat' | 'sweep';
  speechText?: string;
}

export const LogicCharacterViewport3D: React.FC<LogicCharacterViewport3DProps> = ({
  project,
  level,
  customAssets,
  selectedEntity,
  activeAction,
  speechText,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<{
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    renderer: ReturnType<typeof createMakerRenderer>;
    controls: OrbitControls;
    charGroup: THREE.Group;
    partnerGroup: THREE.Group;
    customUpdater: ((dt: number) => void) | null;
  } | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();
    const width = container.clientWidth || 640;
    const height = container.clientHeight || 280;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#0D1711');
    scene.fog = new THREE.Fog('#0D1711', 12, 32);

    const camera = new THREE.PerspectiveCamera(40, width / Math.max(1, height), 0.1, 50);
    camera.position.set(0, 1.8, 5.2);

    const renderer = createMakerRenderer(isSoftwareGl);
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isSoftwareGl ? 1 : 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.target.set(0, 1.0, 0);
    controls.maxPolarAngle = Math.PI / 2 + 0.05;

    // Lights
    const hemi = new THREE.HemisphereLight('#E2F0E5', '#1B2E20', 1.2);
    scene.add(hemi);

    const dir = new THREE.DirectionalLight('#FFF5E2', 1.6);
    dir.position.set(4, 7, 5);
    scene.add(dir);

    // Flat Ground Plane (No curve, no tree)
    const groundGeo = new THREE.CylinderGeometry(4.5, 4.5, 0.2, 48);
    const groundMat = new THREE.MeshStandardMaterial({
      color: '#233827',
      roughness: 0.8,
      metalness: 0.1,
    });
    const groundMesh = new THREE.Mesh(groundGeo, groundMat);
    groundMesh.position.y = -0.1;
    scene.add(groundMesh);

    const gridRing = new THREE.Mesh(
      new THREE.RingGeometry(4.2, 4.3, 48),
      new THREE.MeshBasicMaterial({ color: '#365B43', side: THREE.DoubleSide })
    );
    gridRing.rotation.x = -Math.PI / 2;
    gridRing.position.y = 0.002;
    scene.add(gridRing);

    const charGroup = new THREE.Group();
    charGroup.position.set(-0.6, 0, 0);
    scene.add(charGroup);

    const partnerGroup = new THREE.Group();
    partnerGroup.position.set(0.8, 0, 0);
    scene.add(partnerGroup);

    stageRef.current = {
      scene,
      camera,
      renderer,
      controls,
      charGroup,
      partnerGroup,
      customUpdater: null,
    };

    let animId = 0;
    let lastTime = performance.now();

    const animate = () => {
      animId = requestAnimationFrame(animate);
      const now = performance.now();
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      controls.update();

      if (stageRef.current?.customUpdater) {
        stageRef.current.customUpdater(dt);
      }

      renderer.render(scene, camera);
    };
    animate();

    const handleResize = () => {
      if (!container || !renderer || !camera) return;
      const w = container.clientWidth || 640;
      const h = container.clientHeight || 280;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', handleResize);
      renderer.dispose();
      disposeObject3D(scene);
    };
  }, []);

  // Update Character & Partner when selectedEntity or activeAction changes
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;

    while (stage.charGroup.children.length > 0) {
      const child = stage.charGroup.children[0];
      stage.charGroup.remove(child);
      disposeObject3D(child);
    }
    while (stage.partnerGroup.children.length > 0) {
      const child = stage.partnerGroup.children[0];
      stage.partnerGroup.remove(child);
      disposeObject3D(child);
    }

    const actors = listStudioActors(project, level, customAssets);
    const matchedActor = selectedEntity
      ? actors.find((d) => d.entityId === selectedEntity.id)
      : null;

    const charDescriptor = matchedActor ?? actors[0];
    if (!charDescriptor) return;

    const charRuntime = instantiateStudioActor(
      charDescriptor,
      project,
      level,
      customAssets,
      { weapon: 'none', shield: false, showTelegraph: false }
    );
    if (charRuntime?.instance) {
      const obj3d = (charRuntime.instance as any).group ?? charRuntime.instance;
      if (obj3d instanceof THREE.Object3D) {
        stage.charGroup.add(obj3d);
      }
    }

    const partnerDescriptor = actors.find((d) => d.target.category === 'hero') ?? actors[1] ?? actors[0];
    if (partnerDescriptor) {
      const partnerRuntime = instantiateStudioActor(
        partnerDescriptor,
        project,
        level,
        customAssets,
        { weapon: 'none', shield: false, showTelegraph: false }
      );
      if (partnerRuntime?.instance) {
        const obj3d = (partnerRuntime.instance as any).group ?? partnerRuntime.instance;
        if (obj3d instanceof THREE.Object3D) {
          stage.partnerGroup.add(obj3d);
        }
      }
    }

    let elapsed = 0;
    stage.customUpdater = (dt) => {
      elapsed += dt;
      const charObj = charRuntime?.instance;
      if (charObj) {
        const obj3d = (charObj as any).group ?? charObj;
        if (obj3d instanceof THREE.Object3D) {
          if (activeAction === 'wave') {
            obj3d.position.y = Math.sin(elapsed * 8) * 0.05;
          } else if (activeAction === 'sweep') {
            obj3d.rotation.y = Math.sin(elapsed * 5) * 0.25;
          } else if (activeAction === 'chat') {
            obj3d.position.z = Math.sin(elapsed * 3) * 0.08;
          } else {
            obj3d.position.y = Math.sin(elapsed * 2) * 0.02;
            obj3d.rotation.y = 0;
            obj3d.position.z = 0;
          }
        }
      }
    };
  }, [selectedEntity, activeAction, project, level, customAssets]);

  return (
    <div className="w-full h-full relative overflow-hidden bg-[#0D1711]">
      <div ref={containerRef} className="w-full h-full cursor-grab active:cursor-grabbing" />
      
      {speechText && activeAction !== 'idle' && (
        <div className="absolute top-4 left-1/2 transform -translate-x-1/2 z-20 px-4 py-2 rounded-2xl bg-white dark:bg-[#1C2E22] border-2 border-[#365B43] shadow-xl text-xs font-bold text-slate-800 dark:text-white flex items-center gap-2 animate-bounce">
          <span className="text-[#F3C454]">💬</span>
          <span>{speechText}</span>
        </div>
      )}

      <div className="absolute bottom-3 left-3 z-10 px-3 py-1 rounded-xl bg-black/60 backdrop-blur-sm border border-[#365B43] text-[11px] font-bold text-[#AFC3B4]">
        Flat Ground 3D Viewport · Action: <span className="text-[#F3C454] uppercase">{activeAction}</span>
      </div>
    </div>
  );
};
