export const AVATAR_PALETTE = [
  'rgb(153, 216, 3, 0.6)',
  'rgb(244, 183, 1, 0.6)',
  'rgb(6, 4, 96, 0.6)',
  'rgb(227, 90, 0, 0.6)',
  'rgb(144, 80, 2, 0.6)',
  'rgb(2, 152, 230, 0.6)',
  'rgb(251, 28, 1, 0.6)',
  'rgb(2, 127, 2, 0.6)',
  'rgb(23, 20, 0, 0.6)',
  'rgb(204, 119, 2, 0.6)',
  'rgb(2, 78, 195, 0.6)',
  'rgb(2, 148, 102, 0.6)',
  'rgb(139, 0, 88, 0.6)',
  'rgb(2, 171, 183, 0.6)',
  'rgb(7, 131, 79, 0.6)',
];

export function avatarColor(name: string | undefined): string {
  if (!name) return AVATAR_PALETTE[0];

  const hash = name.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);

  return AVATAR_PALETTE[hash % AVATAR_PALETTE.length];
}
