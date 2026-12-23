import type { Mock } from 'vitest';
import {
  ComponentFixture,
  ComponentFixtureAutoDetect,
  TestBed,
} from '@angular/core/testing';
import { signal, WritableSignal } from '@angular/core';
import { BandeauConsentementComponent } from '@features/bandeau-consentement/ui/bandeau-consentement.component';
import { CreatePdlFacade } from '../../create-pdl.facade';
import { PdlCreationSuccessComponent } from './pdl-creation-success.component';

interface FacadeMock {
  selectedSiteId: WritableSignal<string | null>;
  isFromSite: WritableSignal<boolean>;
  isEnergyEligibleForConsent: WritableSignal<boolean>;
  pdlConsumptionType: WritableSignal<string>;
  isEclairagePublic: WritableSignal<boolean>;
  isWaterMeter: WritableSignal<boolean>;
  waterMeterSuccessDescription: WritableSignal<string>;
  pdlSuccessDescription: WritableSignal<string>;
  typeEnergieSelectedInfo: WritableSignal<{ label: string; iconName: string }>;
  pdlIdentifier: WritableSignal<string>;
  pdlName: WritableSignal<string>;
  armoireName: WritableSignal<string>;
  addConsumption: Mock;
  openCreatedPdl: Mock;
  resetPdlCreation: Mock;
  backToSite: Mock;
  backToPdlListClicked: Mock;
}

describe('PdlCreationSuccessComponent', () => {
  let fixture: ComponentFixture<PdlCreationSuccessComponent>;
  let facade: FacadeMock;

  const element = (): HTMLElement => fixture.nativeElement as HTMLElement;
  const buttonCard = (label: string): HTMLElement => {
    const card = Array.from(element().querySelectorAll('actee-button-card')).find(
      (candidate) => candidate.textContent?.includes(label),
    );
    if (!card) throw new Error(`No card "${label}"`);
    return card.querySelector('button') ?? (card as HTMLElement);
  };

  beforeEach(async () => {
    facade = {
      selectedSiteId: signal('site-1'),
      isFromSite: signal(false),
      isEnergyEligibleForConsent: signal(false),
      pdlConsumptionType: signal('consommation'),
      isEclairagePublic: signal(false),
      isWaterMeter: signal(true),
      waterMeterSuccessDescription: signal(
        'Le compteur d’eau CPT-1 est rattaché à 100 % au site Mairie.',
      ),
      pdlSuccessDescription: signal(
        'Le PDL CPT-1 est rattaché à 1 site. 100 % de sa consommation est répartie.',
      ),
      typeEnergieSelectedInfo: signal({ label: 'Eau', iconName: 'water' }),
      pdlIdentifier: signal('CPT-1'),
      pdlName: signal('Compteur Mairie centre'),
      armoireName: signal('Armoire Place de la Mairie'),
      addConsumption: vi.fn(),
      openCreatedPdl: vi.fn(),
      resetPdlCreation: vi.fn(),
      backToSite: vi.fn(),
      backToPdlListClicked: vi.fn(),
    };

    await TestBed.configureTestingModule({
      imports: [PdlCreationSuccessComponent],
      providers: [
        { provide: ComponentFixtureAutoDetect, useValue: true },
        { provide: CreatePdlFacade, useValue: facade },
      ],
    })
      .overrideComponent(PdlCreationSuccessComponent, {
        remove: { imports: [BandeauConsentementComponent] },
      })
      .compileComponents();

    fixture = TestBed.createComponent(PdlCreationSuccessComponent);
    await fixture.whenStable();
  });

  describe('for a water meter', () => {
    it('announces the attached water meter and its sites', () => {
      expect(element().textContent).toContain('Compteur d’eau rattaché avec succès');
      expect(
        element().querySelector('[data-test="succes-eau-description"]')?.textContent,
      ).toContain('Le compteur d’eau CPT-1 est rattaché à 100 % au site Mairie.');
    });

    it('offers the water actions only', () => {
      const text = element().textContent ?? '';
      expect(text).toContain('Ajouter une consommation');
      expect(text).toContain('Consulter la fiche du compteur d’eau');
      expect(text).toContain('Ajouter un autre point de livraison');
      expect(text).not.toContain('Retour au tableau des points de livraison');
    });

    it('recalls the meter by its name and identifier', () => {
      const summary = element().querySelector('ipper-pdl-energy-summary')?.textContent;
      expect(summary).toContain('Compteur Mairie centre');
      expect(summary).not.toContain('Eau');
      expect(summary).toContain('CPT-1');
    });

    it('lets the user add a consumption', () => {
      buttonCard('Ajouter une consommation').click();
      expect(facade.addConsumption).toHaveBeenCalledTimes(1);
    });

    it('opens the created meter page', () => {
      buttonCard('Consulter la fiche du compteur d’eau').click();
      expect(facade.openCreatedPdl).toHaveBeenCalledTimes(1);
    });
  });

  describe('for a public lighting meter', () => {
    beforeEach(async () => {
      facade.isWaterMeter.set(false);
      facade.isEclairagePublic.set(true);
      facade.typeEnergieSelectedInfo.set({
        label: 'Électricité',
        iconName: 'electricity',
      });
      facade.pdlIdentifier.set('30001796984178');
      await fixture.whenStable();
    });

    it('recalls the meter by its name and identifier', () => {
      const summary = element().querySelector('ipper-pdl-energy-summary')?.textContent;
      expect(summary).toContain('Compteur Mairie centre');
      expect(summary).not.toContain('Électricité');
      expect(summary).toContain('30001796984178');
    });
  });

  describe('for another energy', () => {
    beforeEach(async () => {
      facade.isWaterMeter.set(false);
      await fixture.whenStable();
    });

    it('keeps the generic success screen', () => {
      const text = element().textContent ?? '';
      expect(text).toContain('Point de livraison rattaché avec succès');
      expect(text).not.toContain('Compteur d’eau rattaché avec succès');
      expect(text).toContain('Retour au tableau des points de livraison');
    });

    it('describes the sites and the distributed share', () => {
      expect(
        element().querySelector('[data-test="succes-pdl-description"]')?.textContent,
      ).toContain(
        'Le PDL CPT-1 est rattaché à 1 site. 100 % de sa consommation est répartie.',
      );
    });

    it('recalls the meter by its name and identifier', () => {
      const summary = element().querySelector('ipper-pdl-energy-summary')?.textContent;
      expect(summary).toContain('Compteur Mairie centre');
      expect(summary).toContain('CPT-1');
    });

    it('shows only the identifier when the meter has no name', async () => {
      facade.pdlName.set('');
      await fixture.whenStable();

      const summary = element().querySelector('ipper-pdl-energy-summary')?.textContent;
      expect(summary?.trim()).toBe('CPT-1');
    });
  });
});
