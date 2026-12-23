import { Component } from '@angular/core';
import { ComponentFixtureAutoDetect, TestBed } from '@angular/core/testing';
import { ReadonlyCellComponent } from './readonly-cell.component';

@Component({
  imports: [ReadonlyCellComponent],
  template: `<ipper-readonly-cell tooltip="Liée au champ Adresse"
    >Allonnes</ipper-readonly-cell
  >`,
})
class HostComponent {}

describe('ReadonlyCellComponent', () => {
  it('should project the value and show the tooltip on hover', async () => {
    vi.useFakeTimers();
    TestBed.configureTestingModule({
      imports: [HostComponent],
      providers: [{ provide: ComponentFixtureAutoDetect, useValue: true }],
    });
    const fixture = TestBed.createComponent(HostComponent);
    const value: HTMLElement = fixture.nativeElement.querySelector(
      '.readonly-cell__value',
    );

    expect(value.textContent).toBe('Allonnes');

    // Zoneless (défaut Angular 22) : l'auto-detect n'est plus synchrone. On rend la vue pour
    // exécuter l'`afterNextRender` qui pose les listeners, puis l'effect qui planifie l'affichage.
    TestBed.tick();
    value.dispatchEvent(new MouseEvent('mouseenter'));
    TestBed.tick();
    vi.advanceTimersByTime(300);

    expect(document.querySelector('[role="tooltip"]')?.textContent).toContain(
      'Liée au champ Adresse',
    );
    vi.useRealTimers();
  });
});
