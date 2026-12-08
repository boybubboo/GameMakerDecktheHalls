export const STUDIO_FORMATS = [
  { id: 'desktop', label: 'Desktop', ratio: 16 / 9 },
  { id: 'laptop', label: 'Laptop', ratio: 16 / 10 },
  { id: 'tablet', label: 'Tablet', ratio: 4 / 3 },
  { id: 'phone', label: 'Phone', ratio: 9 / 19.5 },
] as const;

export type StudioFormatId = (typeof STUDIO_FORMATS)[number]['id'];

export interface StudioSlots {
  leftEl: HTMLElement | null;
  rightEl: HTMLElement | null;
  aspect: StudioFormatId;
  mannequin: boolean;
  heroColors?: { tunic: string; cloak: string; hair: string; skin: string };
}
