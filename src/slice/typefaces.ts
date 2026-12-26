// Each title and letter has one frame per finish in this order.
export const FONTS = ['Worn gilt', 'Original', 'Chapel', 'Blackened gold'] as const;
export type Font = typeof FONTS[number];
export const DEFAULT_FONT: Font = 'Chapel';
export type DisplayLetters = Record<string, [...frames: number[], advance: number]>;
