import { Component, signal, viewChild } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { testProviders } from '@testing/ds-test-helpers';
import { installJsdomLayout, uninstallJsdomLayout } from '@testing/jsdom-layout';
import { LinkComponent } from '@shared/components/link/link.component';

/**
 * `LinkComponent` a un selecteur purement attributaire
 * (`a[acteeLink], button[acteeLink]`). Il doit donc etre teste a travers un
 * composant hote : `TestBed.createComponent(LinkComponent)` synthetiserait un
 * hote `<div>`, sur lequel ni le `tagName` ni `handleClick` (qui ne fait
 * `preventDefault` que sur un `<a>`) ne peuvent se comporter correctement.
 *
 * La directive compose `EllipsisTooltipDirective`, qui mesure son contenu :
 * d'ou l'installation du modele de layout jsdom.
 */
@Component({
  template: `<a
    href="#"
    acteeLink
    [variant]="variant()"
    [disabled]="isDisabled()"
    [attr.aria-label]="ariaLabel()"
    >Label</a
  >`,
  imports: [LinkComponent],
})
class AnchorHostComponent {
  readonly variant = signal<'primary' | 'secondary' | 'tertiary'>('primary');
  readonly isDisabled = signal(false);
  readonly ariaLabel = signal<string | null>(null);
  readonly link = viewChild.required(LinkComponent);
}

@Component({
  template: `<button acteeLink [disabled]="isDisabled()">Label</button>`,
  imports: [LinkComponent],
})
class ButtonHostComponent {
  readonly isDisabled = signal(false);
  readonly link = viewChild.required(LinkComponent);
}

describe('LinkComponent', () => {
  beforeEach(() => installJsdomLayout());
  afterEach(() => uninstallJsdomLayout());

  describe('Anchor host', () => {
    let fixture: ComponentFixture<AnchorHostComponent>;
    let host: AnchorHostComponent;
    let anchorEl: HTMLAnchorElement;

    beforeEach(async () => {
      await TestBed.configureTestingModule({
        imports: [AnchorHostComponent],
        providers: [...testProviders],
      }).compileComponents();

      fixture = TestBed.createComponent(AnchorHostComponent);
      host = fixture.componentInstance;
      await fixture.whenStable();
      anchorEl = fixture.nativeElement.querySelector('a') as HTMLAnchorElement;
    });

    it('should create', () => {
      expect(host.link()).toBeTruthy();
    });

    it('should be an anchor element', () => {
      expect(anchorEl.tagName).toBe('A');
    });

    describe('Variant', () => {
      it('should have primary variant by default', () => {
        expect(host.link().variant()).toBe('primary');
        expect(anchorEl.classList.contains('actee-link--primary')).toBe(true);
      });

      it('should apply secondary variant class', async () => {
        host.variant.set('secondary');
        await fixture.whenStable();

        expect(host.link().variant()).toBe('secondary');
        expect(anchorEl.classList.contains('actee-link--secondary')).toBe(true);
      });

      it('should apply tertiary variant class', async () => {
        host.variant.set('tertiary');
        await fixture.whenStable();

        expect(host.link().variant()).toBe('tertiary');
        expect(anchorEl.classList.contains('actee-link--tertiary')).toBe(true);
      });
    });

    describe('Disabled state', () => {
      it('should not be disabled by default', () => {
        expect(host.link().disabled()).toBe(false);
        expect(anchorEl.getAttribute('aria-disabled')).toBeNull();
      });

      it('should set aria-disabled when disabled input is true', async () => {
        host.isDisabled.set(true);
        await fixture.whenStable();

        expect(host.link().disabled()).toBe(true);
        expect(anchorEl.getAttribute('aria-disabled')).toBe('true');
      });

      it('should prevent default click when disabled', async () => {
        host.isDisabled.set(true);
        await fixture.whenStable();

        const event = new MouseEvent('click', { bubbles: true, cancelable: true });
        vi.spyOn(event, 'preventDefault').mockImplementation(() => undefined);

        anchorEl.dispatchEvent(event);

        expect(event.preventDefault).toHaveBeenCalled();
      });

      it('should not prevent default click when enabled', () => {
        const event = new MouseEvent('click', { bubbles: true, cancelable: true });
        vi.spyOn(event, 'preventDefault').mockImplementation(() => undefined);

        anchorEl.dispatchEvent(event);

        expect(event.preventDefault).not.toHaveBeenCalled();
      });
    });

    describe('Accessibility', () => {
      // `LinkComponent` n'expose pas d'entree `ariaLabel` : l'auteur pose
      // `aria-label` sur l'hote. Ce test verifie que les host bindings du
      // composant ne l'ecrasent pas.
      it('should leave an author-provided aria-label untouched', async () => {
        host.ariaLabel.set('Custom label');
        await fixture.whenStable();

        expect(anchorEl.getAttribute('aria-label')).toBe('Custom label');
      });

      it('should not set aria-label when not provided', () => {
        expect(anchorEl.getAttribute('aria-label')).toBeNull();
      });

      it('should set aria-disabled when disabled', async () => {
        host.isDisabled.set(true);
        await fixture.whenStable();

        expect(anchorEl.getAttribute('aria-disabled')).toBe('true');
      });

      it('should not set aria-disabled when not disabled', () => {
        expect(anchorEl.getAttribute('aria-disabled')).toBeNull();
      });
    });

    describe('CSS Classes', () => {
      it('should apply base class', () => {
        expect(anchorEl.classList.contains('actee-link')).toBe(true);
      });

      it('should update classes reactively when variant changes', async () => {
        host.variant.set('primary');
        await fixture.whenStable();
        expect(anchorEl.classList.contains('actee-link--primary')).toBe(true);

        host.variant.set('tertiary');
        await fixture.whenStable();
        expect(anchorEl.classList.contains('actee-link--tertiary')).toBe(true);
        expect(anchorEl.classList.contains('actee-link--primary')).toBe(false);
      });
    });
  });

  describe('Button host', () => {
    let fixture: ComponentFixture<ButtonHostComponent>;
    let host: ButtonHostComponent;
    let buttonEl: HTMLButtonElement;

    beforeEach(async () => {
      await TestBed.configureTestingModule({
        imports: [ButtonHostComponent],
        providers: [...testProviders],
      }).compileComponents();

      fixture = TestBed.createComponent(ButtonHostComponent);
      host = fixture.componentInstance;
      await fixture.whenStable();
      buttonEl = fixture.nativeElement.querySelector('button') as HTMLButtonElement;
    });

    it('should apply actee-link class to button', () => {
      expect(buttonEl.classList.contains('actee-link')).toBe(true);
    });

    it('should apply variant class to button', () => {
      expect(buttonEl.classList.contains('actee-link--primary')).toBe(true);
    });

    it('should set native disabled attribute when disabled input is true', async () => {
      host.isDisabled.set(true);
      await fixture.whenStable();

      expect(buttonEl.disabled).toBe(true);
    });

    it('should not set native disabled attribute when enabled', () => {
      expect(buttonEl.disabled).toBe(false);
    });

    // `handleClick` ne neutralise le clic que sur un `<a>` : un `<button
    // disabled>` ne declenche de toute facon pas d'evenement.
    it('should not call preventDefault on button click when enabled', () => {
      const event = new MouseEvent('click', { bubbles: true, cancelable: true });
      vi.spyOn(event, 'preventDefault').mockImplementation(() => undefined);

      buttonEl.dispatchEvent(event);

      expect(event.preventDefault).not.toHaveBeenCalled();
    });
  });
});
