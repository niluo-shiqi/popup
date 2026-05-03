import type { ComponentType, SVGProps } from 'react';

// ─── View ──────────────────────────────────────────────────────────────────────
export type View =
  | 'home'
  | 'upload'
  | 'inspiration'
  | 'instructions'
  | 'layers'
  | 'finalization';

// ─── Design (inspiration gallery items) ───────────────────────────────────────
export interface Design {
  id: number;
  name: string;
  icon: ComponentType<SVGProps<SVGSVGElement> & { size?: number | string; strokeWidth?: number | string }>;
  color: string;    // Tailwind text class, e.g. 'text-red-400'
  bgColor: string;  // Tailwind bg class,   e.g. 'bg-red-50'
}

// ─── Layer (popup element) ────────────────────────────────────────────────────
export interface Layer {
  id: number;
  name: string;
  depth: number;      // 0–100: z-position from front panel (0) to back panel (100)
  height: number;     // 0–100: popup element height as % of max
  width: number;      // 0–100: popup element width as % of card width
  opacity: number;    // 0–100: canvas display opacity
  color: string;      // hex, e.g. '#f87171'
  selected: boolean;
  imageData?: string; // base64 PNG of the clipped canvas region (from lasso)
  path?: { x: number; y: number }[]; // lasso path in canvas pixel coordinates
}

// ─── Image analysis ───────────────────────────────────────────────────────────
export interface AnalysisResult {
  colors: string[];                         // hex palette, typically 4–6 colors
  style: string;                            // 'Simple line drawing' | 'Illustrated design' | …
  complexity: 'Low' | 'Medium' | 'High';
  suggestedUses: string[];                  // card type names
}

// ─── Card metadata (used in finalization / CardPreview) ───────────────────────
export interface CardData {
  background: string;  // hex
  foreground: string;  // hex (text color)
  text: string;        // main card message
  subtext: string;     // secondary message
}

// ─── Saved state (localStorage) ───────────────────────────────────────────────
export interface PersistedState {
  uploadedImage: string | null;
  selectedDesignId: number | null;
  layers: Layer[];
  cardData: CardData;
}
