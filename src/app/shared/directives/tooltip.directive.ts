import { DOCUMENT } from '@angular/common';
import {
  afterNextRender,
  DestroyRef,
  Directive,
  effect,
  ElementRef,
  inject,
  input,
  model,
  Renderer2,
  SecurityContext,
  signal,
} from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';
import {
  ActeePositionningService,
  ElementPosition,
} from '@shared/services/actee-positionning.service';

let nextTooltipId = 0;

@Directive({
  selector: '[acteeTooltip]',
  standalone: true,
})
export class TooltipDirective {
  readonly content = model.required<string>({ alias: 'acteeTooltip' });
  readonly title = input<string | undefined>(undefined, { alias: 'acteeTooltipTitle' });
  readonly disabled = model<boolean | ''>(false, { alias: 'acteeTooltipDisabled' });
  readonly positioning = input<ElementPosition | undefined>(undefined, {
    alias: 'acteeTooltipPositioning',
  });

  private readonly _element = inject(ElementRef<HTMLElement>);
  private readonly _renderer = inject(Renderer2);
  private readonly _document = inject(DOCUMENT);
  private readonly _sanitizer = inject(DomSanitizer);
  private readonly _destroyRef = inject(DestroyRef);
  private readonly _tooltipElement = signal<HTMLElement | null>(null);
  private readonly _isVisible = signal(false);
  private _showTimeout: ReturnType<typeof setTimeout> | null = null;
  private _hideTimeout: ReturnType<typeof setTimeout> | null = null;
  private readonly _tooltipId = `actee-tooltip-${nextTooltipId++}`;
  private readonly _isMouseOverParent = signal(false);
  private readonly _isMouseOverTooltip = signal(false);

  constructor() {
    effect(() => {
      if (!this.disabled() && (this._isMouseOverParent() || this._isMouseOverTooltip())) {
        this.scheduleShow();
      } else {
        this.scheduleHide();
      }
    });

    afterNextRender({
      write: () => {
        this.setupEventListeners();
      },
    });

    this._destroyRef.onDestroy(() => {
      this.cleanup();
    });
  }

  private setupEventListeners(): void {
    const parent = this._element.nativeElement;

    this._renderer.listen(parent, 'mouseenter', () => this._isMouseOverParent.set(true));
    this._renderer.listen(parent, 'mouseleave', () => this._isMouseOverParent.set(false));
    this._renderer.listen(parent, 'focus', () => {
      this._isMouseOverParent.set(true);
    });
    this._renderer.listen(parent, 'blur', () => {
      this._isMouseOverParent.set(false);
    });
    this._renderer.listen(parent, 'keydown', (event: KeyboardEvent) => {
      if (event.key === 'Escape' && this._isVisible()) {
        this._isMouseOverParent.set(false);
        this._isMouseOverTooltip.set(false);
      }
    });
  }

  private scheduleShow(): void {
    if (this._hideTimeout) {
      clearTimeout(this._hideTimeout);
      this._hideTimeout = null;
    }

    if (this._isVisible()) return;

    if (this._showTimeout) {
      clearTimeout(this._showTimeout);
    }

    this._showTimeout = setTimeout(() => {
      this.show();
    }, 300);
  }

  private scheduleHide(): void {
    if (this._showTimeout) {
      clearTimeout(this._showTimeout);
      this._showTimeout = null;
    }

    if (!this._isVisible()) return;

    if (this._hideTimeout) {
      clearTimeout(this._hideTimeout);
    }

    this._hideTimeout = setTimeout(() => {
      this.hide();
    }, 100);
  }

  private show(): void {
    if (this._isVisible()) return;

    const tooltip = this.createTooltipElement();
    this._tooltipElement.set(tooltip);
    this._prepareTopLayer(tooltip);
    this._renderer.appendChild(this._document.body, tooltip);
    this._showInTopLayer(tooltip);
    this._addTooltipIdToHostDescribeBy();

    requestAnimationFrame(() => {
      this.positionTooltip(tooltip);
    });

    this._isVisible.set(true);
  }

  private hide(): void {
    const tooltip = this._tooltipElement();
    if (tooltip) {
      this._hideFromTopLayer(tooltip);
      this._renderer.removeChild(this._document.body, tooltip);
      this._tooltipElement.set(null);
      this._removeTooltipIdFormHostDescribeBy();
    }

    this._isVisible.set(false);
  }

  /**
   * L'overlay CDK ouvre la liste dans la top layer (`popover="manual"`).
   * Un z-index, même supérieur, ne peut pas peindre au-dessus de cette couche.
   */
  private _prepareTopLayer(tooltip: HTMLElement): void {
    if (!('showPopover' in tooltip)) return;
    this._renderer.setAttribute(tooltip, 'popover', 'manual');
  }

  private _showInTopLayer(tooltip: HTMLElement): void {
    if (!tooltip.hasAttribute('popover')) return;
    try {
      tooltip.showPopover();
    } catch {
      // Déjà ouvert.
    }
  }

  private _hideFromTopLayer(tooltip: HTMLElement): void {
    if (!tooltip.matches(':popover-open')) return;
    tooltip.hidePopover();
  }

  private createTooltipElement(): HTMLElement {
    const tooltip = this._renderer.createElement('div');
    this._renderer.addClass(tooltip, 'actee-tooltip');
    this._renderer.setAttribute(tooltip, 'role', 'tooltip');
    this._renderer.setAttribute(tooltip, 'id', this._tooltipId);

    const arrow = this._renderer.createElement('div');
    this._renderer.addClass(arrow, 'actee-tooltip__arrow');
    this._renderer.appendChild(tooltip, arrow);

    const content = this._renderer.createElement('div');
    this._renderer.addClass(content, 'actee-tooltip__content');

    const titleValue = this.title();
    if (titleValue) {
      const titleEl = this._renderer.createElement('div');
      this._renderer.addClass(titleEl, 'actee-tooltip__title');
      const titleText = this._renderer.createText(titleValue);
      this._renderer.appendChild(titleEl, titleText);
      this._renderer.appendChild(content, titleEl);
    }

    const body = this._renderer.createElement('div');
    this._renderer.addClass(body, 'actee-tooltip__body');
    const rawContent = this.content();
    const safeHtml = this._sanitizer.sanitize(SecurityContext.HTML, rawContent) ?? '';
    this._renderer.setProperty(body, 'innerHTML', safeHtml);
    this._renderer.appendChild(content, body);

    this._renderer.appendChild(tooltip, content);

    this._renderer.listen(tooltip, 'mouseenter', () =>
      this._isMouseOverTooltip.set(true),
    );
    this._renderer.listen(tooltip, 'mouseleave', () =>
      this._isMouseOverTooltip.set(false),
    );

    return tooltip;
  }

  /**
   * The tooltip is referenced from the host only while it is in the DOM, so `aria-describedby` never points to a
   * missing element. Ids set by the consumer are preserved.
   */
  private _addTooltipIdToHostDescribeBy(): void {
    const ids = [...this._getHostDescribedByIdsWithoutTooltip(), this._tooltipId];
    this._renderer.setAttribute(
      this._element.nativeElement,
      'aria-describedby',
      ids.join(' '),
    );
  }

  private _removeTooltipIdFormHostDescribeBy(): void {
    const host = this._element.nativeElement as HTMLElement;
    const ids = this._getHostDescribedByIdsWithoutTooltip();
    if (ids.length) {
      this._renderer.setAttribute(host, 'aria-describedby', ids.join(' '));
    } else {
      this._renderer.removeAttribute(host, 'aria-describedby');
    }
  }

  private _getHostDescribedByIdsWithoutTooltip(): string[] {
    const host = this._element.nativeElement as HTMLElement;
    return (host.getAttribute('aria-describedby') ?? '')
      .split(' ')
      .filter((id) => id && id !== this._tooltipId);
  }

  private positionTooltip(tooltip: HTMLElement): void {
    const parentRect = this._element.nativeElement.getBoundingClientRect();
    const tooltipRect = tooltip.getBoundingClientRect();

    const position = ActeePositionningService.setUpPosition(
      parentRect,
      tooltipRect,
      this.positioning(),
    );

    this._renderer.setStyle(tooltip, 'left', position.left);
    this._renderer.setStyle(tooltip, 'top', position.top);
    this.updateArrowPosition(tooltip, position.finalPosition, parentRect);
  }

  private updateArrowPosition(
    tooltip: HTMLElement,
    finalPosition: ElementPosition,
    parentRect: DOMRect,
  ): void {
    const arrow = tooltip.querySelector('.actee-tooltip__arrow') as HTMLElement;
    if (!arrow) return;

    this._renderer.removeClass(arrow, 'actee-tooltip__arrow--top');
    this._renderer.removeClass(arrow, 'actee-tooltip__arrow--bottom');
    this._renderer.removeClass(arrow, 'actee-tooltip__arrow--left');
    this._renderer.removeClass(arrow, 'actee-tooltip__arrow--right');

    const parentCenterX = parentRect.left + parentRect.width / 2;
    const parentCenterY = parentRect.top + parentRect.height / 2;
    const tooltipLeft = parseFloat(tooltip.style.left);
    const tooltipTop = parseFloat(tooltip.style.top);
    const arrowOffset = 4;

    switch (finalPosition) {
      case 'top':
      case 'bottom': {
        this._renderer.addClass(
          arrow,
          finalPosition === 'top'
            ? 'actee-tooltip__arrow--bottom'
            : 'actee-tooltip__arrow--top',
        );
        const arrowLeft = parentCenterX - tooltipLeft - arrowOffset;
        this._renderer.setStyle(arrow, 'left', `${arrowLeft}px`);
        this._renderer.removeStyle(arrow, 'margin-left');
        break;
      }

      case 'left':
      case 'right': {
        this._renderer.addClass(
          arrow,
          finalPosition === 'left'
            ? 'actee-tooltip__arrow--right'
            : 'actee-tooltip__arrow--left',
        );
        const arrowTop = parentCenterY - tooltipTop - arrowOffset;
        this._renderer.setStyle(arrow, 'top', `${arrowTop}px`);
        this._renderer.removeStyle(arrow, 'margin-top');
        break;
      }
    }
  }

  private cleanup(): void {
    if (this._showTimeout) {
      clearTimeout(this._showTimeout);
    }
    if (this._hideTimeout) {
      clearTimeout(this._hideTimeout);
    }
    this.hide();
  }
}
