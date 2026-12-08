import { Grid3x3, Move, Plus, RotateCw, Scaling, Trash2, Undo2, ZoomIn, ZoomOut, type LucideIcon } from 'lucide-react';
import type { MakerStore } from '../../store/useMakerStore';
import type { ViewportTool } from '../../types/maker/world';
import { getCameraPose, setCameraPose } from '../world/cameraBridge';

const TOOLS: { id: ViewportTool; label: string; Icon: LucideIcon }[] = [
  { id: 'move', label: 'Move', Icon: Move },
  { id: 'rotate', label: 'Turn', Icon: RotateCw },
  { id: 'scale', label: 'Resize', Icon: Scaling },
  { id: 'add', label: 'Drop', Icon: Plus },
];

const SNAPS = [0, 0.5, 1, 2] as const;

function zoom(factor: number) {
  const pose = getCameraPose();
  if (!pose) return;
  const [px, py, pz] = pose.pos;
  const [tx, ty, tz] = pose.target;
  setCameraPose({
    pos: [tx + (px - tx) * factor, ty + (py - ty) * factor, tz + (pz - tz) * factor],
    target: pose.target,
  });
}

function RailButton({
  label,
  Icon,
  active,
  disabled,
  onClick,
}: {
  label: string;
  Icon: LucideIcon;
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-pressed={active}
      className={`flex w-full flex-col items-center gap-1 rounded-2xl px-1 py-2.5 text-xs font-bold transition focus-visible:outline-2 focus-visible:outline-[#f2b84b] disabled:opacity-35 ${
        active ? 'bg-[#f2b84b] text-[#0e1d18]' : 'bg-[#0e1d18] text-[#f3ead3] hover:ring-2 hover:ring-[#f2b84b]'
      }`}
    >
      <Icon className="size-6" aria-hidden="true" />
      {label}
    </button>
  );
}

export function StudioToolRail({
  store,
  activeTool,
  setTool,
}: {
  store: MakerStore;
  activeTool: ViewportTool;
  setTool: (t: ViewportTool) => void;
}) {
  const snap = store.worldGridSnap;
  const nextSnap = SNAPS[(SNAPS.indexOf(snap) + 1) % SNAPS.length];
  return (
    <div className="flex flex-col gap-2 p-2">
      {TOOLS.map((t) => (
        <RailButton key={t.id} label={t.label} Icon={t.Icon} active={activeTool === t.id} onClick={() => setTool(t.id)} />
      ))}
      <hr className="border-[#f3ead3]/15" />
      <RailButton label="Zoom in" Icon={ZoomIn} onClick={() => zoom(0.8)} />
      <RailButton label="Zoom out" Icon={ZoomOut} onClick={() => zoom(1.25)} />
      <RailButton label={snap === 0 ? 'Snap off' : `Snap ${snap}m`} Icon={Grid3x3} active={snap !== 0} onClick={() => store.setWorldGridSnap(nextSnap)} />
      <hr className="border-[#f3ead3]/15" />
      <RailButton label="Undo" Icon={Undo2} onClick={() => store.undo()} />
      <RailButton
        label="Erase"
        Icon={Trash2}
        disabled={!store.selectedEntityID}
        onClick={() => store.selectedEntityID && store.deleteEntity(store.selectedEntityID)}
      />
    </div>
  );
}
