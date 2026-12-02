// The hero drawing's layers, far to near. Each is a one-channel ink map (scripts/art/ink-layer.py) the shader tints.
// Colours are not here: ink.ts reads them from the palette tokens in tokens.css, so every palette shares this layout.
// kind: 0 plain ink, 1 dissolves into dust along the mouse trail, 2 right half always dots (the AI hand).
export const WASH_BASE = .55;   // how much colour shows before the mouse arrives; the trail lifts it to 1

export type Place = { mode: 'cover' } | { mode: 'fit'; cx: number; cy: number; h: number };   // fit: h is a share of the hero's height
export type Wash = 'wash-1' | 'wash-2' | 'wash-3';   // which palette wash tints the layer
export type Layer = { id: string; src: string; depth: number; zoom: number; tint: Wash; kind: 0 | 1 | 2; place: Place };   // zoom: how far the layer pushes toward the viewer over the scroll chapter

export const LAYERS: Layer[] = [
  { id: 'deluge', src: '/art/ink-deluge.webp', depth: .1, zoom: .04, tint: 'wash-1', kind: 1, place: { mode: 'cover' } },
  { id: 'vitruvian', src: '/art/ink-vitruvian.webp', depth: .3, zoom: 0, tint: 'wash-2', kind: 0, place: { mode: 'fit', cx: .5, cy: .5, h: 1 } },
  { id: 'flight', src: '/art/ink-flight.webp', depth: .55, zoom: .06, tint: 'wash-3', kind: 0, place: { mode: 'fit', cx: .88, cy: .45, h: .75 } },
  { id: 'adam', src: '/art/ink-adam.webp', depth: .9, zoom: .06, tint: 'wash-3', kind: 2, place: { mode: 'fit', cx: .5, cy: .84, h: .36 } },
];
