import { provideZonelessChangeDetection, signal } from '@angular/core';
import {
  ComponentFixture,
  ComponentFixtureAutoDetect,
  TestBed,
} from '@angular/core/testing';
import { MonOrganismeFacade } from '../../mon-organisme.facade';
import { InformationsGeneralesCardComponent } from './informations-generales-card.component';

describe('InformationsGeneralesCardComponent', () => {
  let fixture: ComponentFixture<InformationsGeneralesCardComponent>;
  const hasNoAdministrator = signal(false);
  const facade = {
    siren: signal('213905234'),
    administratorsTitle: signal('Administrateur(s) (2)'),
    administratorNames: signal('Clémence White, Jacques Dupond'),
    hasNoAdministrator,
    proposeAdmin: vi.fn().mockName('MonOrganismeFacade.proposeAdmin'),
  };

  const texts = (selector: string): string[] =>
    Array.from<HTMLElement>(fixture.nativeElement.querySelectorAll(selector)).map(
      (el) => el.textContent?.replace(/\s+/g, ' ').trim() ?? '',
    );
  const proposeButton = (): HTMLButtonElement | null =>
    Array.from<HTMLButtonElement>(fixture.nativeElement.querySelectorAll('button')).find(
      (button) => button.textContent?.includes('Proposer un administrateur'),
    ) ?? null;

  beforeEach(async () => {
    hasNoAdministrator.set(false);
    facade.proposeAdmin.mockClear();

    TestBed.configureTestingModule({
      imports: [InformationsGeneralesCardComponent],
      providers: [
        provideZonelessChangeDetection(),
        { provide: ComponentFixtureAutoDetect, useValue: true },
        { provide: MonOrganismeFacade, useValue: facade },
      ],
    });
    fixture = TestBed.createComponent(InformationsGeneralesCardComponent);
    await fixture.whenStable();
  });

  it('should display the formatted SIREN and the administrators', () => {
    expect(texts('dt')).toEqual(['SIREN', 'Administrateur(s) (2)']);
    expect(texts('dd')).toEqual(['213 905 234', 'Clémence White, Jacques Dupond']);
    expect(proposeButton()).toBeNull();
  });

  it('should flag a missing administrator and offer to propose one', async () => {
    hasNoAdministrator.set(true);
    await fixture.whenStable();

    expect(texts('.infos-card__no-admin-label')).toEqual([
      'Aucun administrateur désigné',
    ]);

    proposeButton()?.click();

    expect(facade.proposeAdmin).toHaveBeenCalled();
  });
});
