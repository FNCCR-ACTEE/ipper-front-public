export type ElementPosition = 'top' | 'bottom' | 'left' | 'right';

interface PositionCoordinates {
  x: number;
  y: number;
  finalPosition: ElementPosition;
}

export class ActeePositionningService {
  private static readonly PARENT_OFFSET = 12;
  private static readonly VIEWPORT_MARGIN = 8;

  /**
   * Calcule la position d'un élément enfant par rapport à un élément parent.
   */
  public static setUpPosition(
    parentBoundingRect: DOMRect,
    childBoundingRect: DOMRect,
    forcedPosition?: ElementPosition,
  ): { left: string; top: string; finalPosition: ElementPosition } {
    const position = forcedPosition || 'top';
    const coords = this.calculateInitialPosition(
      position,
      parentBoundingRect,
      childBoundingRect,
    );
    const adjustedCoords = this.adjustPositionToViewport(
      coords,
      childBoundingRect,
      parentBoundingRect,
    );

    return {
      left: `${adjustedCoords.x}px`,
      top: `${adjustedCoords.y}px`,
      finalPosition: adjustedCoords.finalPosition,
    };
  }

  /**
   * Calcule la position initiale selon la direction souhaitée
   */
  private static calculateInitialPosition(
    position: ElementPosition,
    parentRect: DOMRect,
    childRect: DOMRect,
  ): PositionCoordinates {
    const centerX = parentRect.left + parentRect.width / 2 - childRect.width / 2;
    const centerY = parentRect.top + parentRect.height / 2 - childRect.height / 2;

    switch (position) {
      case 'top':
        return {
          x: centerX,
          y: parentRect.top - childRect.height - this.PARENT_OFFSET,
          finalPosition: 'top',
        };

      case 'bottom':
        return {
          x: centerX,
          y: parentRect.bottom + this.PARENT_OFFSET,
          finalPosition: 'bottom',
        };

      case 'left':
        return {
          x: parentRect.left - childRect.width - this.PARENT_OFFSET,
          y: centerY,
          finalPosition: 'left',
        };

      case 'right':
        return {
          x: parentRect.right + this.PARENT_OFFSET,
          y: centerY,
          finalPosition: 'right',
        };
    }
  }

  /**
   * Ajuste la position pour s'assurer que l'enfant reste dans le viewport
   */
  private static adjustPositionToViewport(
    coords: PositionCoordinates,
    childRect: DOMRect,
    parentRect: DOMRect,
  ): PositionCoordinates {
    let { x, y } = coords;
    let finalPosition: ElementPosition = coords.finalPosition;

    if (y < 0) {
      y = parentRect.bottom + this.PARENT_OFFSET;
      finalPosition = 'bottom';
    } else if (y + childRect.height > window.innerHeight) {
      y = parentRect.top - childRect.height - this.PARENT_OFFSET;
      finalPosition = 'top';
    }

    if (y < 0 || y + childRect.height > window.innerHeight) {
      const rightX = parentRect.right + this.PARENT_OFFSET;
      const centerY = parentRect.top + parentRect.height / 2 - childRect.height / 2;

      if (rightX + childRect.width <= window.innerWidth - this.VIEWPORT_MARGIN) {
        x = rightX;
        y = centerY;
        finalPosition = 'right';
      } else {
        const leftX = parentRect.left - childRect.width - this.PARENT_OFFSET;

        if (leftX >= this.VIEWPORT_MARGIN) {
          x = leftX;
          y = centerY;
          finalPosition = 'left';
        } else {
          // Dernier recours : aucun cote ne tient. On annonce 'left', donc on
          // place aussi l'enfant a gauche (le clamp horizontal plus bas le
          // ramene dans le viewport) ; sans ca `finalPosition` mentait et la
          // fleche etait dessinee sur le mauvais bord.
          x = leftX;
          y = this.VIEWPORT_MARGIN;
          finalPosition = 'left';
        }
      }
    }

    if (x < 0) {
      x = this.VIEWPORT_MARGIN;
    } else if (x + childRect.width > window.innerWidth) {
      x = window.innerWidth - childRect.width - this.VIEWPORT_MARGIN;
    }

    return { x, y, finalPosition };
  }
}
