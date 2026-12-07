import React, { useState } from 'react';
import { X } from 'lucide-react';
import { TemplateLibrary } from '../../data/registries';
import type { GameTemplate } from '../../types/maker';
import {
  EMBOSSED_PANEL_CLASS,
  EMBOSSED_TAB_BASE,
  EMBOSSED_TAB_DARKER,
  EMBOSSED_TAB_YELLOW,
} from '../world/DrawnWorldIcons';
import { FieldLabel, IconBadge } from './MakerUI';

export const NewGameModal: React.FC<{
  onClose: () => void;
  onCreate: (name: string, template: GameTemplate) => void;
}> = ({ onClose, onCreate }) => {
  const [name, setName] = useState('My Adventure');
  const [selected, setSelected] = useState<GameTemplate>(TemplateLibrary[0]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4"
      onClick={onClose}
    >
      <div
        className={`w-full max-w-lg text-slate-900 dark:text-[#F4EFE4] rounded-3xl shadow-2xl overflow-hidden ${EMBOSSED_PANEL_CLASS}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 bg-[#D3E3D0] dark:bg-[#111F16] border-b-2 border-[#365B43]">
          <h2 className="text-lg font-extrabold">New Game</h2>
          <button
            type="button"
            onClick={onClose}
            className={`w-9 h-9 rounded-xl flex items-center justify-center ${EMBOSSED_TAB_BASE} ${EMBOSSED_TAB_DARKER}`}
          >
            <X size={16} />
          </button>
        </div>

        <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto maker-scroll">
          <div className="space-y-2">
            <FieldLabel text="Game name" />
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="My Adventure"
              className="w-full px-4 py-3 rounded-2xl bg-[#D1E2CE] dark:bg-[#0F1C14] border-2 border-[#365B43] text-sm font-bold focus:outline-none focus:border-[#F3C454]"
            />
          </div>

          <div className="space-y-2">
            <FieldLabel text="Project template" />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {TemplateLibrary.map((tpl) => {
                const active = tpl.id === selected.id;
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => {
                      setSelected(tpl);
                      if (
                        name === 'My Adventure' ||
                        TemplateLibrary.some((t) => t.name === name)
                      ) {
                        setName(tpl.name);
                      }
                    }}
                    className={`flex items-start gap-3 p-3 rounded-2xl text-left border-[3px] transition-all ${
                      active
                        ? 'bg-[#F3C454]/20 border-[#F3C454] shadow-[0_3px_0_rgba(10,20,14,0.45)]'
                        : 'bg-[#D1E2CE] dark:bg-[#0F1C14] border-[#365B43] hover:border-[#F3C454]/70'
                    }`}
                  >
                    <IconBadge symbol={tpl.symbol} tint={tpl.colorHex} size={38} />
                    <div className="min-w-0">
                      <div className="text-sm font-extrabold truncate">{tpl.name}</div>
                      {tpl.prototypeType && (
                        <div className="text-[10px] font-bold text-slate-500 dark:text-[#9CB0A3] truncate">
                          {tpl.prototypeType}
                        </div>
                      )}
                      <div className="text-xs text-slate-600 dark:text-[#9CB0A3] line-clamp-2 mt-0.5">
                        {tpl.blurb}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 px-6 py-4 bg-[#D3E3D0] dark:bg-[#111F16] border-t-2 border-[#365B43]">
          <button
            type="button"
            onClick={onClose}
            className={`px-4 py-2 rounded-2xl text-sm ${EMBOSSED_TAB_BASE} ${EMBOSSED_TAB_DARKER}`}
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => onCreate(name, selected)}
            className={`px-5 py-2 rounded-2xl text-sm ${EMBOSSED_TAB_BASE} ${EMBOSSED_TAB_YELLOW}`}
          >
            Create Game
          </button>
        </div>
      </div>
    </div>
  );
};
