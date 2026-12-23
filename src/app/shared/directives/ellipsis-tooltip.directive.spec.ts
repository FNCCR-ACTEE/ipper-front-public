import { ChangeDetectionStrategy, Component, signal, viewChild } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { installJsdomLayout, uninstallJsdomLayout } from '@testing/jsdom-layout';
import { testProviders } from '@testing/ds-test-helpers';
import { TooltipDirective } from '@shared/directives/tooltip.directive';
import { EllipsisTooltipDirective } from '@shared/directives/ellipsis-tooltip.directive';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [EllipsisTooltipDirective],
  template: `
    <div [style.transform]="'scale(' + scale() + ')'">
      @if (rendered()) {
        @if (tabindex() !== undefined) {
          <div
            class="target"
            [acteeEllipsisTooltip]="content()"
            [tabindex]="tabindex()"
            [style.width]="width()"
            [style.padding]="padding()"
          >
            {{ innerText() }}
          </div>
        } @else {
          <div
            class="target"
            [acteeEllipsisTooltip]="content()"
            [style.width]="width()"
            [style.padding]="padding()"
          >
            {{ innerText() }}
          </div>
        }
      }
    </div>
  `,
  styles: `
    .target {
      box-sizing: content-box;
      font: 16px / 1.2 monospace;
    }
  `,
})
class TestHostComponent {
  readonly rendered = signal(true);
  readonly content = signal('Test content');
  readonly innerText = signal('Test content');
  readonly tabindex = signal<number | undefined>(undefined);
  /** `max-content` makes the element exactly as wide as its content, i.e. never cropped. */
  readonly width = signal('max-content');
  readonly padding = signal('0px');
  /** Scale of an ancestor, like a modal (0.9) during its opening animation. */
  readonly scale = signal(1);
  readonly directive = viewChild(EllipsisTooltipDirective);
}

/**
 * Tests
 */
describe('EllipsisTooltipDirective', () => {
  let fixture: ComponentFixture<TestHostComponent>;
  let hostComponent: TestHostComponent;
  let directive: EllipsisTooltipDirective;
  let nativeElement: HTMLElement;
  let tooltipDirective: TooltipDirective;

  // Cette directive ne decide quoi que ce soit qu'a partir d'une mesure de
  // texte, que jsdom ne sait pas faire. Voir test-utils/jsdom-layout.ts.
  beforeEach(() => installJsdomLayout());
  afterEach(() => uninstallJsdomLayout());

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TestHostComponent],
      providers: [...testProviders],
    }).compileComponents();

    fixture = TestBed.createComponent(TestHostComponent);
    hostComponent = fixture.componentInstance;
    await fixture.whenStable();

    queryDirective();
  });

  function queryDirective(): void {
    const debugElement = fixture.debugElement.query(
      By.directive(EllipsisTooltipDirective),
    );
    directive = hostComponent.directive()!;
    nativeElement = debugElement.nativeElement as HTMLElement;
    tooltipDirective = debugElement.injector.get(TooltipDirective);
  }

  /** Untransformed width of the content of the element, measured the same way the directive measures it. */
  function contentWidth(): number {
    const range = document.createRange();
    range.selectNodeContents(nativeElement);
    return range.getBoundingClientRect().width / hostComponent.scale();
  }

  /**
   * Sizes the element so that its content box is `overflow` pixels narrower than its content.
   * A negative value leaves the content extra room.
   */
  async function setOverflow(overflow: number): Promise<void> {
    hostComponent.width.set('max-content');
    await fixture.whenStable();

    hostComponent.width.set(`${contentWidth() - overflow}px`);
    await fixture.whenStable();
  }

  /** Changes the text of the element in place, without measuring. */
  async function setInnerText(text: string): Promise<void> {
    hostComponent.innerText.set(text);
    await fixture.whenStable();
  }

  /** Hovering is what the directive measures on, once rendered. */
  async function hover(): Promise<void> {
    nativeElement.dispatchEvent(new MouseEvent('mouseenter'));
    await fixture.whenStable();
  }

  /** Sizes the element, then hovers it. */
  async function overflowContentBy(overflow: number): Promise<void> {
    await setOverflow(overflow);
    await hover();
  }

  /** Destroys and re-creates the element, so that it is measured after render with the current inputs. */
  async function rerender(): Promise<void> {
    hostComponent.rendered.set(false);
    await fixture.whenStable();
    hostComponent.rendered.set(true);
    await fixture.whenStable();
    queryDirective();
  }

  it('should create', () => {
    expect(directive).toBeTruthy();
  });

  describe('Crop detection', () => {
    it('should not enable the tooltip when the content fits', async () => {
      await overflowContentBy(-4);

      expect(tooltipDirective.disabled()).toBe(true);
    });

    it('should enable the tooltip as soon as the content overflows', async () => {
      await overflowContentBy(4);

      expect(tooltipDirective.disabled()).toBe(false);
    });

    it('should enable the tooltip when the content overflows by a fraction of a pixel', async () => {
      await overflowContentBy(0.4);

      expect(tooltipDirective.disabled()).toBe(false);
    });

    it('should enable the tooltip when the content of a padded element overflows by a few pixels', async () => {
      // Padding used to hide an equivalent amount of overflow, since offsetWidth includes it while
      // scrollWidth does not: a padded listbox item showed an ellipsis but no tooltip.
      hostComponent.padding.set('12px');
      await overflowContentBy(2);

      // Guards against a regression to the scrollWidth/offsetWidth comparison, which cannot see
      // this overflow at all: without it, this test would pass for the wrong reason.
      expect(nativeElement.scrollWidth).toBeLessThanOrEqual(nativeElement.offsetWidth);
      expect(tooltipDirective.disabled()).toBe(false);
    });

    it('should not enable the tooltip when a padded element has room for its content', async () => {
      hostComponent.padding.set('12px');
      await overflowContentBy(-2);

      expect(tooltipDirective.disabled()).toBe(true);
    });

    it('should keep the element focusable exactly when the tooltip is enabled', async () => {
      await overflowContentBy(4);
      expect(tooltipDirective.disabled()).toBe(false);
      expect(nativeElement.tabIndex).toBe(0);

      await overflowContentBy(-4);
      expect(tooltipDirective.disabled()).toBe(true);
      expect(nativeElement.tabIndex).toBe(-1);
    });
  });

  describe('Inside a scaled ancestor', () => {
    beforeEach(async () => {
      // Padding is what a scale used to skew: it was subtracted unscaled from a scaled width.
      hostComponent.scale.set(0.9);
      hostComponent.padding.set('12px');
      await fixture.whenStable();
    });

    it('should not enable the tooltip when the content fits', async () => {
      await overflowContentBy(-2);

      expect(tooltipDirective.disabled()).toBe(true);
    });

    it('should enable the tooltip when the content overflows', async () => {
      await overflowContentBy(2);

      expect(tooltipDirective.disabled()).toBe(false);
    });
  });

  describe('Measurement timing', () => {
    it('should measure after render, without any interaction', async () => {
      await setOverflow(4);
      await rerender();

      expect(tooltipDirective.disabled()).toBe(false);
      expect(nativeElement.tabIndex).toBe(0);
    });

    it('should not re-measure on resize until hovered', async () => {
      await overflowContentBy(-4);

      hostComponent.width.set('20px');
      await fixture.whenStable();
      expect(tooltipDirective.disabled()).toBe(true);

      await hover();
      expect(tooltipDirective.disabled()).toBe(false);
    });

    it('should re-measure on focus', async () => {
      hostComponent.tabindex.set(0);
      await fixture.whenStable();
      queryDirective();
      await setOverflow(-4);

      hostComponent.width.set('20px');
      await fixture.whenStable();
      nativeElement.dispatchEvent(new FocusEvent('focus'));
      await fixture.whenStable();

      expect(tooltipDirective.disabled()).toBe(false);
    });

    it('should take content changes into account on hover', async () => {
      // Fixed width: the element keeps its size when its content changes, like a listbox item does.
      await overflowContentBy(-4);

      await setInnerText('Test content that is now far too long for its element');
      await hover();
      expect(tooltipDirective.disabled()).toBe(false);

      await setInnerText('Short');
      await hover();
      expect(tooltipDirective.disabled()).toBe(true);
    });
  });

  describe('Tooltip', () => {
    describe('when [acteeEllipsisTooltip] is set to a value', () => {
      it('should use the explicit input value as tooltip content', async () => {
        hostComponent.content.set('Explicit content');
        await fixture.whenStable();

        expect(tooltipDirective.content()).toBe('Explicit content');
      });
    });

    describe('when [acteeEllipsisTooltip] is empty', () => {
      beforeEach(async () => {
        hostComponent.content.set('');
        await rerender();
      });

      it('should fall back to the element innerText as tooltip content', () => {
        expect(tooltipDirective.content()).toBe('Test content');
      });

      it('should update tooltip content from innerText on hover', async () => {
        await setInnerText('Second value');
        await hover();

        expect(tooltipDirective.content()).toBe('Second value');
      });
    });
  });

  describe('Focus', () => {
    describe('when no tabindex input is provided', () => {
      it('should make the element focusable (tabindex 0) when content is cropped', async () => {
        await overflowContentBy(4);

        expect(nativeElement.tabIndex).toBe(0);
      });

      it('should restore the base tabindex when content is not cropped', async () => {
        await overflowContentBy(-4);

        expect(nativeElement.tabIndex).toBe(-1);
      });
    });

    describe('when tabindex input is explicitly provided', () => {
      beforeEach(async () => {
        hostComponent.tabindex.set(2);
        await fixture.whenStable();
        queryDirective();
      });

      it('should use the explicit tabindex value when content is cropped', async () => {
        await overflowContentBy(4);

        expect(nativeElement.tabIndex).toBe(2);
      });

      it('should use the explicit tabindex value when content is not cropped', async () => {
        await overflowContentBy(-4);

        expect(nativeElement.tabIndex).toBe(2);
      });
    });
  });
});
