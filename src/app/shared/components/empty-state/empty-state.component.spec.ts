import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Component, signal } from '@angular/core';
import { testProviders } from '@testing/ds-test-helpers';

import { HaloTheme } from '@shared/types/halo-theme.types';
import { EmptyStateComponent } from './empty-state.component';

@Component({
  selector: 'ipper-test-empty-state-host',
  imports: [EmptyStateComponent],
  template: `
    <ipper-empty-state
      image="images/empty-state.png"
      [theme]="theme()"
      [canWrite]="canWrite()"
    >
      <h2 ipperEmptyStateTitle>Titre</h2>
      <p ipperEmptyStateDescription>Description</p>
      <button ipperEmptyStateCta type="button">Ajouter</button>
    </ipper-empty-state>
  `,
})
class TestHostComponent {
  readonly canWrite = signal(false);
  readonly theme = signal<HaloTheme>('pdl');
}

@Component({
  selector: 'ipper-test-empty-state-default-host',
  imports: [EmptyStateComponent],
  template: `
    <ipper-empty-state image="images/empty-state.png" canWrite>
      <h2 ipperEmptyStateTitle>Titre</h2>
      <p ipperEmptyStateDescription>Description</p>
    </ipper-empty-state>
  `,
})
class TestDefaultHostComponent {}

describe('EmptyStateComponent', () => {
  let fixture: ComponentFixture<TestHostComponent>;
  let host: TestHostComponent;

  const query = <T extends Element = HTMLElement>(selector: string): T | null =>
    fixture.nativeElement.querySelector(selector);
  const emptyState = (): HTMLElement => query('ipper-empty-state')!;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TestHostComponent, TestDefaultHostComponent],
      providers: [...testProviders],
    }).compileComponents();

    fixture = TestBed.createComponent(TestHostComponent);
    host = fixture.componentInstance;
    await fixture.whenStable();
  });

  describe('image', () => {
    it('should render the given image', () => {
      expect(query('.empty-state-image img')?.getAttribute('src')).toContain(
        'images/empty-state.png',
      );
    });

    it('should mark the image as decorative', () => {
      expect(query('.empty-state-image img')?.getAttribute('alt')).toBe('');
    });
  });

  describe('content projection', () => {
    it('should always project the title', () => {
      expect(query('.empty-state-title [ipperEmptyStateTitle]')?.textContent).toBe(
        'Titre',
      );
    });

    it('should hide description and CTA when canWrite is false', () => {
      expect(query('[ipperEmptyStateDescription]')).toBeNull();
      expect(query('[ipperEmptyStateCta]')).toBeNull();
      expect(query('.empty-state-description')).toBeNull();
      expect(query('.empty-state-cta')).toBeNull();
    });

    it('should show description and CTA in their slots when canWrite is true', async () => {
      host.canWrite.set(true);
      await fixture.whenStable();

      expect(
        query('.empty-state-description [ipperEmptyStateDescription]')?.textContent,
      ).toBe('Description');
      expect(query('.empty-state-cta [ipperEmptyStateCta]')?.textContent).toBe('Ajouter');
    });

    it('should hide description and CTA again when canWrite goes back to false', async () => {
      host.canWrite.set(true);
      await fixture.whenStable();
      host.canWrite.set(false);
      await fixture.whenStable();

      expect(query('[ipperEmptyStateDescription]')).toBeNull();
      expect(query('[ipperEmptyStateCta]')).toBeNull();
    });

    it('should accept canWrite as a bare attribute', async () => {
      const defaultFixture = TestBed.createComponent(TestDefaultHostComponent);
      await defaultFixture.whenStable();

      expect(
        defaultFixture.nativeElement.querySelector('[ipperEmptyStateDescription]')
          ?.textContent,
      ).toBe('Description');
    });
  });

  describe('theme', () => {
    it.each<HaloTheme>(['account', 'pdl', 'delete', 'vehicles'])(
      'should apply the %s theme class',
      async (theme) => {
        host.theme.set(theme);
        await fixture.whenStable();

        expect(emptyState().classList).toContain(`empty-state--${theme}`);
      },
    );

    it('should keep a single theme class when the theme changes', async () => {
      host.theme.set('account');
      await fixture.whenStable();

      expect(emptyState().classList).toContain('empty-state--account');
      expect(emptyState().classList).not.toContain('empty-state--pdl');
    });

    it('should use the pdl theme by default', async () => {
      const defaultFixture = TestBed.createComponent(TestDefaultHostComponent);
      await defaultFixture.whenStable();

      expect(
        defaultFixture.nativeElement.querySelector('ipper-empty-state').classList,
      ).toContain('empty-state--pdl');
    });

    it('should hide the decorative halos from assistive technologies', () => {
      const halos = fixture.nativeElement.querySelectorAll('.empty-state-halo');

      expect(halos.length).toBe(3);
      halos.forEach((halo: HTMLElement) =>
        expect(halo.getAttribute('aria-hidden')).toBe('true'),
      );
    });
  });
});
