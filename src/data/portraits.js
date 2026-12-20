// Dialogue portraits.
//
// TO ADD OR REPLACE A PORTRAIT: put the original in art/raw/portraits/, add it to MAP in
// tools/process_portraits.py and run that script: it writes art/portraits/<key>.png (104x104).
// While `file` is null, a placeholder (coloured square + initial + label) is drawn in code.

export const PORTRAITS = {
  diana_normal: { file: 'art/portraits/diana_normal.png', color: '#f48fbd', initial: 'D', label: 'normal' },
  diana_angry: { file: 'art/portraits/diana_angry.png', color: '#d9466a', initial: 'D', label: 'angry' },
  diana_happy: { file: 'art/portraits/diana_happy.png', color: '#ffb8da', initial: 'D', label: 'happy' },
  stefan_normal: { file: 'art/portraits/stefan_normal.png', color: '#3f8f4f', initial: 'ST', label: 'normal' },
  stefan_taped: { file: 'art/portraits/stefan_taped.png', color: '#2e6b3b', initial: 'ST', label: 'taped' },
  snowy_chef: { file: 'art/portraits/snowy_chef.png', color: '#9ea3ad', initial: 'SN', label: 'chef' },
  snowy_bad_moustache: { file: 'art/portraits/snowy_bad_moustache.png', color: '#9ea3ad', initial: 'SN', label: 'disguise' },
  snowy_plain: { file: 'art/portraits/snowy_plain.png', color: '#b8bcc5', initial: 'SN', label: 'plain' },
  magpie_normal: { file: 'art/portraits/magpie_normal.png', color: '#2c4a8a', initial: 'M', label: 'normal' },
  magpie_angry: { file: 'art/portraits/magpie_angry.png', color: '#2c4a8a', initial: 'M', label: 'angry' },
  magpie_bitterballen: { file: 'art/portraits/magpie_bitterballen.png', color: '#a8702e', initial: 'M', label: 'covered' },
};

export const PORTRAIT_SIZE = 104; // taller than the dialogue box: the headshot sticks out above it

export function portraitTextureKey(key) {
  return 'portrait_' + key;
}
