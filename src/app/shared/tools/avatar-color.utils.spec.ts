import { AVATAR_PALETTE, avatarColor } from './avatar-color.utils';

const alphaOf = (color: string): number =>
  Number(color.split(',').at(-1)?.replace(')', ''));

describe('avatarColor', () => {
  it('should return the first palette color without name', () => {
    expect(avatarColor(undefined)).toBe(AVATAR_PALETTE[0]);
    expect(avatarColor('')).toBe(AVATAR_PALETTE[0]);
  });

  it('should return a palette color based on the name', () => {
    expect(AVATAR_PALETTE).toContain(avatarColor('Pornic'));
  });

  it('should return the same color for the same name', () => {
    expect(avatarColor('TestOp')).toBe(avatarColor('TestOp'));
  });

  it('should return different colors for different names', () => {
    expect(avatarColor('Alpha')).not.toBe(avatarColor('Zeta'));
  });

  it('should only contain translucent colors', () => {
    AVATAR_PALETTE.forEach((color) => {
      expect(alphaOf(color)).toBeGreaterThan(0);
      expect(alphaOf(color)).toBeLessThan(1);
    });
  });
});
