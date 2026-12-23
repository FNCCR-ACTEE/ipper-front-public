import { computeMiniFichePosition } from './sites-map.utils';

describe('computeMiniFichePosition', () => {
  const card = { width: 260, height: 200 };
  const viewport = { width: 1000, height: 600 };
  const anchorAt = (left: number, top: number, right: number, bottom: number) => ({
    left,
    top,
    right,
    bottom,
  });

  it('places the card on the right of the site, vertically centered', () => {
    expect(
      computeMiniFichePosition(anchorAt(300, 250, 400, 350), card, viewport),
    ).toEqual({
      x: 416,
      y: 200,
    });
  });

  it('clamps the vertical centering inside the viewport', () => {
    expect(computeMiniFichePosition(anchorAt(300, 0, 400, 60), card, viewport).y).toBe(
      16,
    );
  });

  it('falls back to the left when the right side lacks room', () => {
    expect(
      computeMiniFichePosition(anchorAt(700, 250, 900, 350), card, viewport),
    ).toEqual({
      x: 424,
      y: 200,
    });
  });

  it('falls back to centered above when neither side has room', () => {
    expect(
      computeMiniFichePosition(anchorAt(100, 350, 900, 450), card, viewport),
    ).toEqual({
      x: 370,
      y: 134,
    });
  });

  it('falls back to below when there is no room above either', () => {
    expect(computeMiniFichePosition(anchorAt(100, 50, 900, 150), card, viewport).y).toBe(
      166,
    );
  });
});
