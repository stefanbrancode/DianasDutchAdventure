// Global settings shared by every scene.

export const GAME_TITLE = "Diana's Christmas Adventure";
export const GAME_SUBTITLE = 'A Christmas story';

export const WIDTH = 640;
export const HEIGHT = 360;

export const FONT = '"Press Start 2P", monospace';

export const COLORS = {
  text: '#ffffff',
  dim: '#9aa0c0',
  highlight: '#ffd27f',
  pink: '#ff9ccc',
  green: '#7fd18b',
  warn: '#ff5f5f',
  panel: 0x0d0b14,
  panelLine: 0xffffff,
};

// Press Start 2P is crisp at multiples of 8px.
export function textStyle(size = 8, color = COLORS.text, extra = {}) {
  return { fontFamily: FONT, fontSize: `${size}px`, color, ...extra };
}
