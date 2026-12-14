// Dialogue portraits.
//
// TO USE REAL ART: put the PNG in art/portraits/ (any square size, e.g. 64x64 or 72x72)
// and set `file` to its path, e.g. file: 'art/portraits/diana_normal.png'.
// While `file` is null, a placeholder (coloured square + initial + label) is drawn in code.

export const PORTRAITS = {
  diana_normal: { file: null, color: '#f48fbd', initial: 'D', label: 'normal' },
  diana_angry: { file: null, color: '#d9466a', initial: 'D', label: 'angry' },
  diana_happy: { file: null, color: '#ffb8da', initial: 'D', label: 'happy' },
  stefan_normal: { file: null, color: '#3f8f4f', initial: 'ST', label: 'normal' },
  stefan_taped: { file: null, color: '#2e6b3b', initial: 'ST', label: 'taped' },
  snowy_chef: { file: null, color: '#9ea3ad', initial: 'SN', label: 'chef' },
  snowy_plain: { file: null, color: '#b8bcc5', initial: 'SN', label: 'plain' },
  magpie_normal: { file: null, color: '#2c4a8a', initial: 'M', label: 'normal' },
  magpie_bitterballen: { file: null, color: '#a8702e', initial: 'M', label: 'covered' },
};

export const PORTRAIT_SIZE = 72;

export function portraitTextureKey(key) {
  return 'portrait_' + key;
}
