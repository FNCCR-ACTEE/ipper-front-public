import { signal } from '@angular/core';
import {
  ComponentFixture,
  ComponentFixtureAutoDetect,
  TestBed,
} from '@angular/core/testing';
import { PdlDetailsFacade } from '@features/identite-pdl/identite-pdl.facade';
import { RattachementEclairagePdlComponent } from './rattachement-eclairage-pdl.component';

describe('RattachementEclairagePdlComponent', () => {
  let fixture: ComponentFixture<RattachementEclairagePdlComponent>;
  let armoireName: ReturnType<typeof signal<string | null>>;
  let armoireAdresse: ReturnType<typeof signal<string | null>>;
  let canEditRattachement: ReturnType<typeof signal<boolean>>;
  let editRattachement: ReturnType<typeof vi.fn>;
  let goToEclairagePublic: ReturnType<typeof vi.fn>;

  beforeEach(async () => {
    armoireName = signal<string | null>('Armoire Quai Mayaud');
    armoireAdresse = signal<string | null>(
      '12, Avenue du Général de Gaulle 49650 Brain-sur-Allonnes',
    );
    canEditRattachement = signal(true);
    editRattachement = vi.fn();
    goToEclairagePublic = vi.fn();

    await TestBed.configureTestingModule({
      imports: [RattachementEclairagePdlComponent],
      providers: [
        { provide: ComponentFixtureAutoDetect, useValue: true },
        {
          provide: PdlDetailsFacade,
          useValue: {
            armoireName,
            armoireAdresse,
            canEditRattachement,
            editRattachement,
            goToEclairagePublic,
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(RattachementEclairagePdlComponent);
    await fixture.whenStable();
  });

  const query = (selector: string): HTMLElement | null =>
    fixture.nativeElement.querySelector(selector);

  it('should show the armoire name and address', () => {
    expect(query('[data-test="armoire-name"]')?.textContent?.trim()).toBe(
      'Armoire Quai Mayaud',
    );
    expect(query('[data-test="armoire-adresse"]')?.textContent?.trim()).toBe(
      '12, Avenue du Général de Gaulle 49650 Brain-sur-Allonnes',
    );
    expect(query('.armoire-card__name--missing')).toBeNull();
    expect(query('.armoire-card__pin--missing')).toBeNull();
  });

  it('should show the missing name and location in red', async () => {
    armoireName.set(null);
    armoireAdresse.set(null);
    await fixture.whenStable();

    expect(query('[data-test="armoire-name"]')?.textContent?.trim()).toBe('Nom manquant');
    expect(query('[data-test="armoire-name"]')?.classList).toContain(
      'armoire-card__name--missing',
    );
    expect(query('[data-test="armoire-adresse"]')?.textContent?.trim()).toBe(
      'Localisation manquante',
    );
    expect(query('.armoire-card__pin--missing')).not.toBeNull();
  });

  it('should show the public lighting badge', () => {
    expect(query('actee-badge')?.textContent).toContain('Éclairage public');
  });

  it('should open the edition from the link', () => {
    query('[data-test="edit-rattachement"] button')?.click();

    expect(editRattachement).toHaveBeenCalledTimes(1);
  });

  it('should go to the public lighting page from the note', () => {
    query('[data-test="rattachement-go-to-eclairage-public"]')?.click();

    expect(goToEclairagePublic).toHaveBeenCalledTimes(1);
  });

  it('should hide the link for a read-only user', async () => {
    canEditRattachement.set(false);
    await fixture.whenStable();

    expect(query('[data-test="edit-rattachement"]')).toBeNull();
  });
});
