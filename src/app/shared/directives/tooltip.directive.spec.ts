import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { screen } from '@testing-library/angular';
import { testProviders } from '@testing/ds-test-helpers';
import { TooltipDirective } from '@shared/directives/tooltip.directive';

/** Delays of the directive, plus a margin. */
const SHOW_DELAY_MS = 350;
const HIDE_DELAY_MS = 150;

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TooltipDirective],
  template: `
    <button
      type="button"
      class="first"
      [acteeTooltip]="content()"
      [attr.aria-describedby]="describedBy()"
    >
      First
    </button>
    <button type="button" class="second" [acteeTooltip]="content()">Second</button>
  `,
})
class TestHostComponent {
  readonly content = signal('Same content');
  readonly describedBy = signal<string | null>(null);
}

describe('TooltipDirective', () => {
  let fixture: ComponentFixture<TestHostComponent>;
  let first: HTMLElement;
  let second: HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TestHostComponent],
      providers: [...testProviders],
    }).compileComponents();

    fixture = TestBed.createComponent(TestHostComponent);
    await fixture.whenStable();

    const root = fixture.nativeElement as HTMLElement;
    first = root.querySelector<HTMLElement>('.first')!;
    second = root.querySelector<HTMLElement>('.second')!;
  });

  afterEach(() => fixture.destroy());

  function wait(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  async function show(element: HTMLElement): Promise<void> {
    element.dispatchEvent(new MouseEvent('mouseenter'));
    await fixture.whenStable();
    await wait(SHOW_DELAY_MS);
  }

  async function hide(element: HTMLElement): Promise<void> {
    element.dispatchEvent(new MouseEvent('mouseleave'));
    await fixture.whenStable();
    await wait(HIDE_DELAY_MS);
  }

  describe('aria-describedby', () => {
    it('should not reference a tooltip that is not shown', () => {
      expect(first.hasAttribute('aria-describedby')).toBe(false);
    });

    it('should reference the tooltip while it is shown', async () => {
      await show(first);

      const id = first.getAttribute('aria-describedby');
      expect(id).toBeTruthy();
      expect(document.getElementById(id!)?.getAttribute('role')).toBe('tooltip');
    });

    it('should stop referencing the tooltip once hidden', async () => {
      await show(first);
      await hide(first);

      expect(first.hasAttribute('aria-describedby')).toBe(false);
    });

    it('should give a distinct id to each instance, even with the same content', async () => {
      await show(first);
      const firstId = first.getAttribute('aria-describedby');
      await hide(first);

      await show(second);
      const secondId = second.getAttribute('aria-describedby');

      expect(firstId).toBeTruthy();
      expect(secondId).toBeTruthy();
      expect(secondId).not.toBe(firstId);
    });

    it('should render the tooltip in the top layer when the popover API exists', async () => {
      await show(first);

      const tooltip = screen.getByRole('tooltip');
      if (!('showPopover' in HTMLElement.prototype)) return;

      expect(tooltip?.getAttribute('popover')).toBe('manual');
      expect(tooltip?.matches(':popover-open')).toBe(true);
    });

    it('should preserve ids set by the consumer', async () => {
      fixture.componentInstance.describedBy.set('consumer-hint');
      await fixture.whenStable();

      await show(first);
      expect(first.getAttribute('aria-describedby')?.split(' ')).toContain(
        'consumer-hint',
      );
      expect(first.getAttribute('aria-describedby')?.split(' ').length).toBe(2);

      await hide(first);
      expect(first.getAttribute('aria-describedby')).toBe('consumer-hint');
    });
  });
});
