import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TunnelLayoutService } from '@core/services/tunnel-layout.service';
import { testProviders } from '@testing/ds-test-helpers';

import { FooterTunnelDirective } from '../tunnel/footer-tunnel.directive';
import { TunnelModalHeaderComponent } from './tunnel-modal-header.component';
import { TunnelModalComponent, TunnelModalTheme } from './tunnel-modal.component';

@Component({
  selector: 'ipper-test-tunnel-modal-host',
  imports: [TunnelModalComponent, TunnelModalHeaderComponent, FooterTunnelDirective],
  template: `
    @if (visible()) {
      <ipper-tunnel-modal [theme]="theme()">
        <ipper-tunnel-modal-header heading="Ajouter un point de livraison">
          <button slot="actions" type="button">Quitter sans enregistrer</button>
          @if (withStepper()) {
            <ol slot="stepper" aria-label="Étapes"></ol>
          }
        </ipper-tunnel-modal-header>
        <p>Contenu de l'étape</p>
        <div ipperFooterTunnel>
          <button type="button">Suivant</button>
        </div>
      </ipper-tunnel-modal>
    }
  `,
})
class TestHostComponent {
  readonly visible = signal(true);
  readonly theme = signal<TunnelModalTheme>('pdl');
  readonly withStepper = signal(true);
}

@Component({
  selector: 'ipper-test-tunnel-modal-image-heading-host',
  imports: [TunnelModalComponent, TunnelModalHeaderComponent],
  template: `
    <ipper-tunnel-modal theme="account">
      <ipper-tunnel-modal-header heading="Texte ignoré">
        <img slot="heading" src="images/logo-ipper.svg" alt="IPPER" />
      </ipper-tunnel-modal-header>
    </ipper-tunnel-modal>
  `,
})
class ImageHeadingHostComponent {}

describe('TunnelModalComponent', () => {
  let fixture: ComponentFixture<TestHostComponent>;
  let host: TestHostComponent;
  let tunnelLayout: TunnelLayoutService;

  const modal = (): HTMLElement | null =>
    fixture.nativeElement.querySelector('ipper-tunnel-modal');

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TestHostComponent],
      providers: [...testProviders],
    }).compileComponents();

    tunnelLayout = TestBed.inject(TunnelLayoutService);
    fixture = TestBed.createComponent(TestHostComponent);
    host = fixture.componentInstance;
    await fixture.whenStable();
  });

  describe('theme', () => {
    it.each<TunnelModalTheme>(['account', 'pdl', 'delete'])(
      'should apply the %s theme class',
      async (theme) => {
        host.theme.set(theme);
        await fixture.whenStable();

        expect(modal()?.classList).toContain(`tunnel-modal--${theme}`);
      },
    );

    it('should keep a single theme class when the theme changes', async () => {
      host.theme.set('delete');
      await fixture.whenStable();

      expect(modal()?.classList).not.toContain('tunnel-modal--pdl');
      expect(modal()?.classList).toContain('tunnel-modal--delete');
    });
  });

  describe('content projection', () => {
    it('should display the header title as the page heading', () => {
      const heading = fixture.nativeElement.querySelector('h1');

      expect(heading?.textContent?.trim()).toBe('Ajouter un point de livraison');
    });

    it('should project the header actions', () => {
      const actions = fixture.nativeElement.querySelector('.tunnel-modal-header-actions');

      expect(actions?.textContent).toContain('Quitter sans enregistrer');
    });

    it('should project the stepper slot', () => {
      const stepperSlot = fixture.nativeElement.querySelector(
        '.tunnel-modal-header-stepper',
      );

      expect(stepperSlot?.querySelector('ol[aria-label="Étapes"]')).not.toBeNull();
    });

    it('should leave the stepper area empty when no stepper is given', async () => {
      host.withStepper.set(false);
      await fixture.whenStable();

      const stepperSlot = fixture.nativeElement.querySelector(
        '.tunnel-modal-header-stepper',
      );

      expect(stepperSlot?.children.length).toBe(0);
    });

    it('should expose the panel as the main landmark of the page', () => {
      const main = fixture.nativeElement.querySelector('main');

      expect(main?.classList).toContain('tunnel-modal-panel');
      expect(main?.querySelector('h1')).not.toBeNull();
    });

    it('should project the step content in the scrollable area', () => {
      const content = fixture.nativeElement.querySelector('.tunnel-modal-content');

      expect(content?.textContent).toContain("Contenu de l'étape");
    });

    it('should project the footer inside the panel, after the content', () => {
      const panel = fixture.nativeElement.querySelector('.tunnel-modal-panel');
      const footer = panel?.querySelector('[role="navigation"]');

      expect(footer?.textContent).toContain('Suivant');
      expect(panel?.lastElementChild).toBe(footer);
    });
  });

  describe('heading slot', () => {
    it('should display a projected image instead of the text heading', async () => {
      const imageFixture = TestBed.createComponent(ImageHeadingHostComponent);
      await imageFixture.whenStable();

      const heading: HTMLElement | null = imageFixture.nativeElement.querySelector('h1');

      expect(heading?.querySelector('img')?.getAttribute('alt')).toBe('IPPER');
      expect(heading?.textContent?.trim()).toBe('');
    });
  });

  describe('tunnel layout', () => {
    it('should register the tunnel layout when displayed', () => {
      expect(tunnelLayout.isTunnelActive()).toBe(true);
    });

    it('should unregister the tunnel layout when destroyed', async () => {
      host.visible.set(false);
      await fixture.whenStable();

      expect(tunnelLayout.isTunnelActive()).toBe(false);
    });
  });
});
