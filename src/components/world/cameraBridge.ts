export interface CameraPose {
  pos: [number, number, number];
  target: [number, number, number];
}

interface CameraBridge {
  get: () => CameraPose | null;
  set: (pose: CameraPose) => void;
}

let current: CameraBridge | null = null;

/** The 3D viewport registers itself here so overlays can read and restore the camera. */
export function registerCameraBridge(bridge: CameraBridge | null) {
  current = bridge;
}

export const getCameraPose = (): CameraPose | null => current?.get() ?? null;
export const setCameraPose = (pose: CameraPose) => current?.set(pose);
