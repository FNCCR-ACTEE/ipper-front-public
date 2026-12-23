export type ElementPosition = 'top' | 'bottom' | 'left' | 'right';

export class ElementPositionning {
  public static setUpPosition(
    parentBoundingRect: DOMRect,
    childBoundingRect: DOMRect,
    forcedPosition?: ElementPosition,
  ): { left: string; top: string } {
    let x,
      y = 0;
    switch (forcedPosition) {
      case 'top':
        x =
          parentBoundingRect.left +
          parentBoundingRect.width / 2 -
          childBoundingRect.width / 2;
        y = parentBoundingRect.top - (childBoundingRect.height + 12);
        return {
          left: `${x}px`,
          top: `${y}px`,
        };

      case 'bottom':
        x =
          parentBoundingRect.left +
          parentBoundingRect.width / 2 -
          childBoundingRect.width / 2;
        y = parentBoundingRect.bottom + 12;
        return {
          left: `${x}px`,
          top: `${y}px`,
        };

      case 'left':
        x = parentBoundingRect.left - childBoundingRect.width - 12;
        y =
          parentBoundingRect.top +
          parentBoundingRect.height / 2 -
          childBoundingRect.height / 2;
        return {
          left: `${x}px`,
          top: `${y}px`,
        };

      case 'right':
        x = parentBoundingRect.left + parentBoundingRect.width + 12;
        y =
          parentBoundingRect.top +
          parentBoundingRect.height / 2 -
          childBoundingRect.height / 2;
        return {
          left: `${x}px`,
          top: `${y}px`,
        };

      default:
        return this.calculatePosition(parentBoundingRect, childBoundingRect);
    }
  }

  private static calculatePosition(
    parentBoundingRect: DOMRect,
    childBoundingRect: DOMRect,
  ): { left: string; top: string } {
    // On calcule la position par défaut (en bas au centre de l'élément parent)
    let x =
      parentBoundingRect.left +
      parentBoundingRect.width / 2 -
      childBoundingRect.width / 2;
    let y = parentBoundingRect.bottom + 12;
    // Si l'élément tient dans la page, on retourne le résultat
    if (
      x > 0 &&
      x + childBoundingRect.width < window.innerWidth &&
      y > 0 &&
      y + childBoundingRect.height < window.innerHeight
    ) {
      return { left: `${x}px`, top: `${y}px` };
    } else {
      if (x < 0) {
        x = 12;
      }
      if (x + childBoundingRect.width > window.innerWidth) {
        x = window.innerWidth - childBoundingRect.width - 12;
      }
      if (y < 0) {
        y = 12;
      }
      if (y + childBoundingRect.height > window.innerHeight) {
        y = parentBoundingRect.top - (childBoundingRect.height + 12);
      }
    }
    return { left: `${x}px`, top: `${y}px` };
  }
}
