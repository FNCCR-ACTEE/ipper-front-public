import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { testProviders } from '@testing/ds-test-helpers';
import {
  ButtonColor,
  ButtonSize,
  ButtonVariant,
} from '@shared/components/buttons/button/button.component';
import {
  ButtonDirective,
  ButtonType,
} from '@shared/components/buttons/button/button.directive';

@Component({
  template: `
    @if (asAnchor()) {
      <a
        href="#"
        acteeButton
        [variant]="variant()"
        [size]="size()"
        [color]="color()"
        [type]="type()"
        [disabled]="disabled()"
        [loading]="loading()"
        [active]="active()"
        [iconOnly]="iconOnly()"
        >Label</a
      >
    } @else {
      <button
        acteeButton
        [variant]="variant()"
        [size]="size()"
        [color]="color()"
        [type]="type()"
        [disabled]="disabled()"
        [loading]="loading()"
        [active]="active()"
        [iconOnly]="iconOnly()"
      >
        Label
      </button>
    }
  `,
  imports: [ButtonDirective],
})
class HostComponent {
  readonly asAnchor = signal(false);
  readonly variant = signal<ButtonVariant>('primary');
  readonly size = signal<ButtonSize>('medium');
  readonly color = signal<ButtonColor>('default');
  readonly type = signal<ButtonType>('button');
  readonly disabled = signal(false);
  readonly loading = signal(false);
  readonly active = signal(false);
  readonly iconOnly = signal(false);
}

describe('ButtonDirective', () => {
  let fixture: ComponentFixture<HostComponent>;
  let host: HostComponent;

  const hostEl = () => fixture.nativeElement.querySelector('button, a') as HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HostComponent],
      providers: [...testProviders],
    }).compileComponents();

    fixture = TestBed.createComponent(HostComponent);
    host = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();
  });

  it('should create the directive', () => {
    expect(fixture.debugElement.query(By.directive(ButtonDirective))).toBeTruthy();
  });

  it('should render on a native button by default', () => {
    expect(hostEl().tagName).toBe('BUTTON');
  });

  describe('CSS classes', () => {
    it('should apply base + default primary/medium classes', () => {
      const el = hostEl();
      expect(el.classList.contains('actee-button')).toBe(true);
      expect(el.classList.contains('actee-button--primary')).toBe(true);
      expect(el.classList.contains('actee-button--medium')).toBe(true);
    });

    it('should apply variant class', async () => {
      host.variant.set('secondary');
      fixture.detectChanges();
      await fixture.whenStable();
      expect(hostEl().classList.contains('actee-button--secondary')).toBe(true);
    });

    it('should apply size class', async () => {
      host.size.set('small');
      fixture.detectChanges();
      await fixture.whenStable();
      expect(hostEl().classList.contains('actee-button--small')).toBe(true);
    });

    it('should apply color class only when not default', async () => {
      expect(hostEl().classList.contains('actee-button--contrast')).toBe(false);

      host.color.set('contrast');
      fixture.detectChanges();
      await fixture.whenStable();
      expect(hostEl().classList.contains('actee-button--contrast')).toBe(true);
    });

    it('should apply active / loading / icon-only classes', async () => {
      host.active.set(true);
      host.loading.set(true);
      host.iconOnly.set(true);
      fixture.detectChanges();
      await fixture.whenStable();

      const el = hostEl();
      expect(el.classList.contains('actee-button--active')).toBe(true);
      expect(el.classList.contains('actee-button--loading')).toBe(true);
      expect(el.classList.contains('actee-button--icon-only')).toBe(true);
    });

    it('should update classes reactively when variant changes', async () => {
      host.variant.set('tertiary');
      fixture.detectChanges();
      await fixture.whenStable();
      const el = hostEl();
      expect(el.classList.contains('actee-button--tertiary')).toBe(true);
      expect(el.classList.contains('actee-button--primary')).toBe(false);
    });
  });

  describe('type attribute', () => {
    it('should default to type="button"', () => {
      expect(hostEl().getAttribute('type')).toBe('button');
    });

    it('should mirror the type input', async () => {
      host.type.set('submit');
      fixture.detectChanges();
      await fixture.whenStable();
      expect(hostEl().getAttribute('type')).toBe('submit');
    });
  });

  describe('disabled / loading state', () => {
    it('should not be disabled by default', () => {
      const el = hostEl() as HTMLButtonElement;
      expect(el.disabled).toBe(false);
      expect(el.getAttribute('aria-disabled')).toBeNull();
      expect(el.getAttribute('aria-busy')).toBeNull();
    });

    it('should set native disabled + aria-disabled when disabled', async () => {
      host.disabled.set(true);
      fixture.detectChanges();
      await fixture.whenStable();

      const el = hostEl() as HTMLButtonElement;
      expect(el.disabled).toBe(true);
      expect(el.getAttribute('aria-disabled')).toBe('true');
    });

    it('should set disabled + aria-busy when loading', async () => {
      host.loading.set(true);
      fixture.detectChanges();
      await fixture.whenStable();

      const el = hostEl() as HTMLButtonElement;
      expect(el.disabled).toBe(true);
      expect(el.getAttribute('aria-busy')).toBe('true');
    });
  });

  describe('Anchor host', () => {
    beforeEach(async () => {
      host.asAnchor.set(true);
      fixture.detectChanges();
      await fixture.whenStable();
    });

    it('should render on a native anchor and apply button classes', () => {
      const el = hostEl();
      expect(el.tagName).toBe('A');
      expect(el.classList.contains('actee-button')).toBe(true);
      expect(el.classList.contains('actee-button--primary')).toBe(true);
    });

    it('should prevent default click when disabled', async () => {
      host.disabled.set(true);
      fixture.detectChanges();
      await fixture.whenStable();

      const event = new MouseEvent('click', { bubbles: true, cancelable: true });
      vi.spyOn(event, 'preventDefault').mockImplementation(() => undefined);
      hostEl().dispatchEvent(event);

      expect(event.preventDefault).toHaveBeenCalled();
    });

    it('should prevent default click when loading', async () => {
      host.loading.set(true);
      fixture.detectChanges();
      await fixture.whenStable();

      const event = new MouseEvent('click', { bubbles: true, cancelable: true });
      vi.spyOn(event, 'preventDefault').mockImplementation(() => undefined);
      hostEl().dispatchEvent(event);

      expect(event.preventDefault).toHaveBeenCalled();
    });

    it('should not prevent default click when enabled', () => {
      const event = new MouseEvent('click', { bubbles: true, cancelable: true });
      vi.spyOn(event, 'preventDefault').mockImplementation(() => undefined);
      hostEl().dispatchEvent(event);

      expect(event.preventDefault).not.toHaveBeenCalled();
    });
  });
});
