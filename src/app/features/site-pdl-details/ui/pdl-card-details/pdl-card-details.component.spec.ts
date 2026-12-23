import {
  ComponentFixture,
  ComponentFixtureAutoDetect,
  TestBed,
} from '@angular/core/testing';
import { inputBinding, signal, WritableSignal } from '@angular/core';
import { PointDeLivraison } from '@domains/pdls/models/pdls.model';
import { TypeEnergie } from '@domains/pdls/models/pdl-type-energie.model';

import { PdlCardDetailsComponent } from './pdl-card-details.component';

describe('PdlCardDetailsComponent', () => {
  let component: PdlCardDetailsComponent;
  let fixture: ComponentFixture<PdlCardDetailsComponent>;
  let pdlSignal: WritableSignal<PointDeLivraison>;
  let typeEnergieInfoSignal: WritableSignal<TypeEnergie | undefined>;
  let selectedSiteIdSignal: WritableSignal<string | undefined>;

  const mockPdl: PointDeLivraison = {
    id: 'pdl-1',
    opId: 'op-pdl-1',
    typeEnergie: 'electricite',
    customIdentifier: 'CUSTOM-001',
    lastDataUpdate: '2025-07-30',
    description: 'PDL Test',
    position: null,
    contrat: {
      identifiant: null,
      fournisseur: null,
      dateDebut: null,
      dateFin: null,
      puissanceSouscrite: null,
      optionTarifaire: null,
      tarif: null,
      prestataireReseau: null,
      sousStationAssociee: null,
      consommationAnnuelleReference: null,
      profilConsommation: null,
    },
    distribution: {
      items: [
        {
          siteId: 'site-1',
          siteName: 'Site 1',
          percentage: 100,
          batiments: [
            { batimentId: 'bat-1', batimentName: 'Bâtiment 1', percentage: 60 },
            { batimentId: 'bat-2', batimentName: 'Salle des fêtes', percentage: 40 },
          ],
        },
      ],
    },
    unit: 'kwh',
    pdlIdentifier: 'PDL-001',
    marqueModele: null,
    dateMiseEnService: null,
    volumeDeStockage: null,
    estCommunicant: true,
    distributeur: null,
    mandatStatus: 'not_applicable',
    typeRattachement: 'sites_batiments',
    armoire: null,
  };

  const mockTypeEnergieElectricite: TypeEnergie = {
    id: 'electricite',
    category: 'electricite',
    canBeCommunicating: true,
    withPdlNumberVerification: true,
    code: 'electricite',
    label: 'Électricité',
    typeReseau: 'Réseau de distribution',
    iconName: 'electricty',
    units: [{ value: 'kwh', label: 'kWh' }],
    defaultUnit: 'kwh',
  };

  // ===== HELPERS =====

  const getSection = (labelledById: string): HTMLElement => {
    return fixture.nativeElement.querySelector(
      `section[aria-labelledby="${labelledById}"]`,
    ) as HTMLElement;
  };

  const getBadge = (): HTMLElement => {
    return fixture.nativeElement.querySelector('actee-badge') as HTMLElement;
  };

  // ===== SETUP =====

  beforeEach(async () => {
    pdlSignal = signal<PointDeLivraison>(mockPdl);
    typeEnergieInfoSignal = signal<TypeEnergie | undefined>(mockTypeEnergieElectricite);
    selectedSiteIdSignal = signal<string | undefined>('site-1');

    await TestBed.configureTestingModule({
      imports: [PdlCardDetailsComponent],
      providers: [{ provide: ComponentFixtureAutoDetect, useValue: true }],
    }).compileComponents();

    fixture = TestBed.createComponent(PdlCardDetailsComponent, {
      bindings: [
        inputBinding('pdl', () => pdlSignal()),
        inputBinding('selectedSiteId', () => selectedSiteIdSignal()),
        inputBinding('typeEnergieInfo', () => typeEnergieInfoSignal()),
      ],
    });
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  // ===== TESTS =====

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  describe('informations générales', () => {
    it('should display "Communicant" badge when pdl is communicant', () => {
      const badge = getBadge();

      expect(badge.textContent).toContain('Communicant');
    });

    it('should display "Non-communicant" badge when pdl is not communicant', async () => {
      pdlSignal.set({ ...mockPdl, estCommunicant: false });
      await fixture.whenStable();

      const badge = getBadge();

      expect(badge.textContent).toContain('Non-communicant');
    });

    it('should display PDL identifier', () => {
      const section = getSection('info-generales-title');

      expect(section.textContent).toContain('PDL-001');
    });

    it('should display custom identifier when available', () => {
      const section = getSection('info-generales-title');

      expect(section.textContent).toContain('CUSTOM-001');
    });

    it('should display the consumption unit', () => {
      const section = getSection('info-generales-title');

      expect(section.textContent).toContain('kWh');
    });

    it('should display m³ when the chosen unit is absent from the energy catalog', async () => {
      pdlSignal.set({ ...mockPdl, unit: 'm3' });
      typeEnergieInfoSignal.set({
        ...mockTypeEnergieElectricite,
        units: [{ value: 'kwh', label: 'kWh' }],
      });
      await fixture.whenStable();

      const section = getSection('info-generales-title');

      expect(section.textContent).toContain('m³');
    });
  });

  describe('compteur d’eau', () => {
    beforeEach(async () => {
      pdlSignal.set({
        ...mockPdl,
        typeEnergie: 'eau',
        unit: 'm3',
        estCommunicant: false,
        distributeurEau: 'Régie des eaux',
        description: 'Compteur général',
      });
      typeEnergieInfoSignal.set({
        ...mockTypeEnergieElectricite,
        id: 'eau',
        code: 'eau',
        label: 'Eau',
        category: 'eau',
        canBeCommunicating: false,
        typeReseau: 'Eau',
        units: [{ value: 'm3', label: 'm³' }],
      });
      await fixture.whenStable();
    });

    it('should display the identifiers, the water distributor and the description', () => {
      const section = getSection('info-generales-title');

      expect(section.textContent).toContain('PDL-001');
      expect(section.textContent).toContain('CUSTOM-001');
      expect(section.textContent).toContain('Distributeur d’eau');
      expect(section.textContent).toContain('Régie des eaux');
      expect(section.textContent).toContain('Compteur général');
    });

    it('should hide the meter type and the unit', () => {
      const section = getSection('info-generales-title');

      expect(section.textContent).not.toContain('Type de compteur');
      expect(section.textContent).not.toContain('Unité');
      expect(getBadge()).toBeNull();
    });
  });

  describe('répartition', () => {
    it('should display distribution list', () => {
      const section = getSection('repartition-title');

      expect(section.textContent).toContain('Bâtiment 1');
      expect(section.textContent).toContain('60%');
      expect(section.textContent).toContain('Salle des fêtes');
      expect(section.textContent).toContain('40%');
    });

    it('should display total percentage', () => {
      const section = getSection('repartition-title');

      expect(section.textContent).toContain('100%');
    });

    it('should display "Ensemble du site 100%" when no distribution', async () => {
      pdlSignal.set({
        ...mockPdl,
        distribution: { items: [] },
      });
      await fixture.whenStable();

      const section = getSection('repartition-title');

      expect(section.textContent).toContain('Ensemble du site');
      expect(section.textContent).toContain('100%');
    });
  });
});
