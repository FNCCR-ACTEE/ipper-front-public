import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { AdressesStore } from '@domains/adresses/adresses.store';
import { BatimentStore } from '@domains/batiment/batiment.store';
import { OpStore } from '@domains/op/op.store';
import { MANDATE_TYPE, PointDeLivraison } from '@domains/pdls/models/pdls.model';
import { PdlsApiService } from '@domains/pdls/pdls.api';
import { PdlsStore } from '@domains/pdls/pdls.store';
import { SiteStore } from '@domains/sites/sites.store';
import { getMessageError } from '@shared/tools/error-messages';

import { PdlSignalFormService } from './pdl-form.service';

describe('PdlSignalFormService – schema rules', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  let service: PdlSignalFormService;
  let mockSelectedOpId: ReturnType<typeof signal<string | null>>;

  const minimalPdl: PointDeLivraison = {
    id: 'pdl-1',
    opId: 'op-1',
    typeEnergie: 'electricite',
    customIdentifier: '',
    lastDataUpdate: null,
    position: null,
    description: '',
    estCommunicant: false,
    distributeur: null,
    unit: 'kwh',
    pdlIdentifier: '12345678901',
    marqueModele: '',
    dateMiseEnService: null,
    volumeDeStockage: null,
    mandatStatus: MANDATE_TYPE.NOT_APPLICABLE,
    typeRattachement: 'sites_batiments',
    armoire: null,
    descriptionEquipements: '',
    distribution: { items: [] },
    contrat: {
      identifiant: '',
      fournisseur: '',
      dateDebut: null,
      dateFin: null,
      puissanceSouscrite: null,
      tarif: '',
      optionTarifaire: '',
      prestataireReseau: null,
      sousStationAssociee: null,
      consommationAnnuelleReference: null,
      profilConsommation: null,
    },
  };

  beforeEach(() => {
    mockSelectedOpId = signal<string | null>(null);
    TestBed.configureTestingModule({
      providers: [
        PdlSignalFormService,
        { provide: OpStore, useValue: { selectedOpId: mockSelectedOpId } },
        { provide: SiteStore, useValue: { entityMap: signal({}) } },
        { provide: BatimentStore, useValue: { batimentsEntityMap: signal({}) } },
        { provide: AdressesStore, useValue: { searchBanAdresses: vi.fn() } },
        {
          provide: PdlsStore,
          useValue: {
            typeEnergiesValue: signal([]),
            setSelectedSiteIdList: vi.fn(),
            selectedSiteIdList: signal([]),
          },
        },
        {
          provide: PdlsApiService,
          useValue: { verifyPdlIdentifier: vi.fn() },
        },
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });

    service = TestBed.inject(PdlSignalFormService);
  });

  afterEach(() => {
    TestBed.inject(HttpTestingController).verify();
  });

  const withType = (typeEnergie: string): void => {
    service.model.update((m) => ({ ...m, typeEnergie }));
  };

  describe('pdlIdentifier – hidden', () => {
    describe('in update mode (after hydrate)', () => {
      beforeEach(() => {
        service.hydrate(minimalPdl);
      });

      it('should NOT be hidden for electricite (visible & readonly)', () => {
        expect(service.form.pdlIdentifier().hidden()).toBe(false);
      });

      it('should NOT be hidden for gaz_naturel (visible & readonly)', () => {
        service.model.update((m) => ({ ...m, typeEnergie: 'gaz_naturel' }));
        expect(service.form.pdlIdentifier().hidden()).toBe(false);
      });

      it('should NOT be hidden for non-network types', () => {
        service.model.update((m) => ({ ...m, typeEnergie: 'pellets' }));
        expect(service.form.pdlIdentifier().hidden()).toBe(false);
      });
    });
  });

  describe('pdlIdentifier – readonly', () => {
    describe('in create mode (default)', () => {
      it('should not be readonly for electricite', () => {
        withType('electricite');
        expect(service.form.pdlIdentifier().readonly()).toBe(false);
      });

      it('should not be readonly for gaz_naturel', () => {
        withType('gaz_naturel');
        expect(service.form.pdlIdentifier().readonly()).toBe(false);
      });

      it('should not be readonly for non-network types', () => {
        withType('pellets');
        expect(service.form.pdlIdentifier().readonly()).toBe(false);
      });
    });

    describe('in update mode (after hydrate)', () => {
      beforeEach(() => {
        service.hydrate(minimalPdl);
      });

      it('should be readonly for electricite', () => {
        expect(service.form.pdlIdentifier().readonly()).toBe(true);
      });

      it('should be readonly for gaz_naturel', () => {
        service.model.update((m) => ({ ...m, typeEnergie: 'gaz_naturel' }));
        expect(service.form.pdlIdentifier().readonly()).toBe(true);
      });

      it('should not be readonly for non-network types', () => {
        service.model.update((m) => ({ ...m, typeEnergie: 'pellets' }));
        expect(service.form.pdlIdentifier().readonly()).toBe(false);
      });
    });
  });

  describe('pdlIdentifier – async unicity check (check-identifier)', () => {
    let httpTesting: HttpTestingController;

    // Type réseau electricité => readonly en update, mais le numéro est éditable
    // pour un type non réseau (ex: rcu).
    const editablePdl: PointDeLivraison = {
      ...minimalPdl,
      typeEnergie: 'rcu',
      pdlIdentifier: 'ORIGINAL-123',
    };

    beforeEach(() => {
      httpTesting = TestBed.inject(HttpTestingController);
      mockSelectedOpId.set('op-1');
      service.hydrate(editablePdl);
    });

    const editIdentifier = async (value: string): Promise<void> => {
      const field = service.form.pdlIdentifier();
      field.markAsDirty();
      field.value.set(value);
      await vi.advanceTimersByTimeAsync(300); // laisse passer le debounce
      TestBed.tick(); // flush les effets => déclenche le httpResource
    };

    it('should be editable (not readonly) for a non-network type in update mode', () => {
      expect(service.form.pdlIdentifier().readonly()).toBe(false);
    });

    it('should NOT call check-identifier when the value is unchanged from the original', async () => {
      await editIdentifier(editablePdl.pdlIdentifier ?? '');
      const matches = httpTesting.match((req) =>
        req.url.includes('pdls/check-identifier'),
      );
      expect(matches.length).toBe(0);
    });

    it('should call check-identifier when the value differs from the original', async () => {
      await editIdentifier('NEW-456');
      const req = httpTesting.expectOne((r) => r.url.includes('pdls/check-identifier'));
      expect(req.request.params.get('pdlIdentifier')).toBe('NEW-456');
      req.flush({ valid: true, checks: { formatValid: true, unique: true } });
    });

    it('should NOT call check-identifier again once the value is reset to the original', async () => {
      await editIdentifier('NEW-456');
      const req = httpTesting.expectOne((r) => r.url.includes('pdls/check-identifier'));
      req.flush({ valid: true, checks: { formatValid: true, unique: true } });

      service.form.pdlIdentifier().value.set(editablePdl.pdlIdentifier ?? '');
      await vi.advanceTimersByTimeAsync(300);
      TestBed.tick();
      const matches = httpTesting.match((r) => r.url.includes('pdls/check-identifier'));
      expect(matches.length).toBe(0);
    });
  });

  describe('pdlIdentifier – required', () => {
    it('should always require typeEnergie', () => {
      expect(service.form.typeEnergie().required()).toBe(true);
    });

    it('should require pdlIdentifier for non-network types', () => {
      withType('rcu');
      expect(service.form.pdlIdentifier().required()).toBe(true);
    });

    it('should require pdlIdentifier for network types', () => {
      withType('electricite');
      expect(service.form.pdlIdentifier().required()).toBe(true);
    });

    it('should require pdlIdentifier for network types', () => {
      withType('gaz_naturel');
      expect(service.form.pdlIdentifier().required()).toBe(true);
    });
  });

  describe('pdlIdentifier – format & length (réseau de distribution)', () => {
    const setIdentifier = (typeEnergie: string, pdlIdentifier: string): void => {
      service.model.update((m) => ({ ...m, typeEnergie, pdlIdentifier }));
    };

    const errorKinds = (): string[] =>
      service.form
        .pdlIdentifier()
        .errors()
        .map((e) => e.kind);

    it('should accept alphanumeric identifiers with hyphens for electricite', () => {
      setIdentifier('electricite', 'PDL-ABC-12');
      expect(errorKinds()).not.toContain('invalidPdlIdentifierFormat');
      expect(errorKinds()).not.toContain('minLength');
      expect(errorKinds()).not.toContain('maxLength');
    });

    it('should accept alphanumeric identifiers with hyphens for gaz_naturel', () => {
      setIdentifier('gaz_naturel', 'GRDF-12345');
      expect(errorKinds()).not.toContain('invalidPdlIdentifierFormat');
    });

    it('should reject spaces and punctuation for electricite', () => {
      setIdentifier('electricite', 'PDL 12345');
      expect(errorKinds()).toContain('invalidPdlIdentifierFormat');
    });

    it('should raise ER_006 when length < 5 for electricite', () => {
      setIdentifier('electricite', 'AB12');
      expect(errorKinds()).toContain('minLength');
    });

    it('should raise ER_007 when length > 30 for gaz_naturel', () => {
      setIdentifier('gaz_naturel', 'A'.repeat(31));
      expect(errorKinds()).toContain('maxLength');
    });

    it('should accept length 5 and 30 for electricite', () => {
      setIdentifier('electricite', 'ABC12');
      expect(errorKinds()).not.toContain('minLength');
      expect(errorKinds()).not.toContain('maxLength');

      setIdentifier('electricite', 'A'.repeat(30));
      expect(errorKinds()).not.toContain('minLength');
      expect(errorKinds()).not.toContain('maxLength');
    });
  });

  describe('eau (compteur d’eau)', () => {
    const setIdentifier = (pdlIdentifier: string): void => {
      service.model.update((m) => ({ ...m, typeEnergie: 'eau', pdlIdentifier }));
    };

    const identifierErrors = (): { kind: string; message?: string }[] =>
      service.form.pdlIdentifier().errors();

    it('requires the meter number only', () => {
      withType('eau');
      expect(service.form.pdlIdentifier().required()).toBe(true);
      expect(service.form.customIdentifier().required()).toBe(false);
      expect(service.form.distributeurEau().required()).toBe(false);
      expect(service.form.description().required()).toBe(false);
    });

    it('offers the internal identifier, the water operator and the description only', () => {
      withType('eau');
      const f = service.form;
      expect(f.customIdentifier().hidden()).toBe(false);
      expect(f.distributeurEau().hidden()).toBe(false);
      expect(f.description().hidden()).toBe(false);
      [
        f.estCommunicant(),
        f.unit(),
        f.volumeDeStockage(),
        f.marqueModele(),
        f.dateMiseEnService(),
        f.position(),
        f.descriptionEquipements(),
        f.contrat.identifiant(),
        f.contrat.fournisseur(),
        f.contrat.dateDebut(),
        f.contrat.dateFin(),
        f.contrat.puissanceSouscrite(),
        f.contrat.tarif(),
        f.contrat.optionTarifaire(),
        f.contrat.prestataireReseau(),
        f.contrat.sousStationAssociee(),
        f.contrat.consommationAnnuelleReference(),
        f.contrat.profilConsommation(),
      ].forEach((field) => expect(field.hidden()).toBe(true));
    });

    it('hides the water operator for another energy', () => {
      withType('electricite');
      expect(service.form.distributeurEau().hidden()).toBe(true);
      expect(service.form.position().hidden()).toBe(false);
      expect(service.form.contrat.fournisseur().hidden()).toBe(false);
    });

    it('accepts a number made of letters, digits and hyphens', () => {
      setIdentifier('CPT-EAU-001');
      expect(identifierErrors()).toEqual([]);
    });

    it('raises ER_038 on a forbidden character', () => {
      setIdentifier('CPT EAU 001');
      expect(identifierErrors()[0]).toEqual(
        expect.objectContaining({
          kind: 'invalidPdlIdentifierFormat',
          message: getMessageError('ER_038'),
        }),
      );
    });

    it('raises ER_006 under 5 characters', () => {
      setIdentifier('AB12');
      expect(identifierErrors()[0]).toEqual(
        expect.objectContaining({
          kind: 'minLength',
          message: getMessageError('ER_006', { min: 5 }),
        }),
      );
    });

    it('raises ER_007 over 30 characters', () => {
      setIdentifier('A'.repeat(31));
      expect(identifierErrors()[0]).toEqual(
        expect.objectContaining({
          kind: 'maxLength',
          message: getMessageError('ER_007', { max: 30 }),
        }),
      );
    });

    it('raises ER_007 on a water operator over 255 characters', () => {
      service.model.update((m) => ({
        ...m,
        typeEnergie: 'eau',
        distributeurEau: 'a'.repeat(256),
      }));
      expect(service.form.distributeurEau().errors()[0]?.message).toBe(
        getMessageError('ER_007', { max: 255 }),
      );
    });
  });

  describe('estCommunicant', () => {
    it('should be hidden when typeEnergie is empty', () => {
      expect(service.form.estCommunicant().hidden()).toBe(true);
    });

    it('should be visible for electricite', () => {
      withType('electricite');
      expect(service.form.estCommunicant().hidden()).toBe(false);
    });

    it('should be visible for gaz_naturel', () => {
      withType('gaz_naturel');
      expect(service.form.estCommunicant().hidden()).toBe(false);
    });

    it('should be hidden for rcu', () => {
      withType('rcu');
      expect(service.form.estCommunicant().hidden()).toBe(true);
    });

    it('should be hidden for rfu', () => {
      withType('rfu');
      expect(service.form.estCommunicant().hidden()).toBe(true);
    });

    it('should be hidden for pellets', () => {
      withType('pellets');
      expect(service.form.estCommunicant().hidden()).toBe(true);
    });
  });

  describe('unit', () => {
    const SELECTABLE_TYPES = [
      'gaz_naturel_liquefie',
      'propane',
      'butane',
      'plaquettes_industrie',
      'plaquettes_forestieres',
      'pellets',
      'bois_buches',
      'fioul_domestique',
    ];

    SELECTABLE_TYPES.forEach((type) => {
      it(`should be visible, required and editable for ${type}`, () => {
        withType(type);
        expect(service.form.unit().hidden()).toBe(false);
        expect(service.form.unit().required()).toBe(true);
        expect(service.form.unit().readonly()).toBe(false);
      });
    });

    it('should be readonly (not selectable) for electricite', () => {
      withType('electricite');
      expect(service.form.unit().readonly()).toBe(true);
    });

    it('should be selectable and optional for gaz_naturel', () => {
      withType('gaz_naturel');
      expect(service.form.unit().hidden()).toBe(false);
      expect(service.form.unit().readonly()).toBe(false);
      expect(service.form.unit().required()).toBe(false);
    });

    it('should be readonly (not selectable) for rcu', () => {
      withType('rcu');
      expect(service.form.unit().readonly()).toBe(true);
    });

    describe('in update mode (after hydrate)', () => {
      beforeEach(() => {
        service.hydrate({ ...minimalPdl, typeEnergie: 'pellets', unit: 'kg' });
      });

      it('should keep a selectable unit visible and locked', () => {
        expect(service.form.unit().hidden()).toBe(false);
        expect(service.form.unit().readonly()).toBe(true);
        expect(service.form.unit().value()).toBe('kg');
      });

      it('should keep gaz réseau unit locked', () => {
        service.model.update((m) => ({ ...m, typeEnergie: 'gaz_naturel', unit: 'kwh' }));
        expect(service.form.unit().readonly()).toBe(true);
      });
    });
  });

  describe('volumeDeStockage', () => {
    const VOLUME_TYPES = [
      'gaz_naturel_liquefie',
      'propane',
      'butane',
      'plaquettes_industrie',
      'plaquettes_forestieres',
      'pellets',
      'bois_buches',
      'fioul_domestique',
    ];

    VOLUME_TYPES.forEach((type) => {
      it(`should be visible for ${type}`, () => {
        withType(type);
        expect(service.form.volumeDeStockage().hidden()).toBe(false);
      });
    });

    it('should be hidden for electricite', () => {
      withType('electricite');
      expect(service.form.volumeDeStockage().hidden()).toBe(true);
    });

    it('should be hidden for gaz_naturel', () => {
      withType('gaz_naturel');
      expect(service.form.volumeDeStockage().hidden()).toBe(true);
    });

    it('should be hidden for rcu', () => {
      withType('rcu');
      expect(service.form.volumeDeStockage().hidden()).toBe(true);
    });
  });

  describe('device info (marqueModele and dateMiseEnService)', () => {
    const NO_DEVICE_TYPES = [
      'gaz_naturel_liquefie',
      'propane',
      'butane',
      'plaquettes_industrie',
      'plaquettes_forestieres',
      'pellets',
      'bois_buches',
      'fioul_domestique',
      'charbon_agglomeres_briquettes',
      'autres_combustibles_fossiles',
    ];

    NO_DEVICE_TYPES.forEach((type) => {
      it(`should hide marqueModele for ${type}`, () => {
        withType(type);
        expect(service.form.marqueModele().hidden()).toBe(true);
      });

      it(`should hide dateMiseEnService for ${type}`, () => {
        withType(type);
        expect(service.form.dateMiseEnService().hidden()).toBe(true);
      });
    });

    it('should show marqueModele for electricite', () => {
      withType('electricite');
      expect(service.form.marqueModele().hidden()).toBe(false);
    });

    it('should show dateMiseEnService for electricite', () => {
      withType('electricite');
      expect(service.form.dateMiseEnService().hidden()).toBe(false);
    });

    it('should show marqueModele for gaz_naturel', () => {
      withType('gaz_naturel');
      expect(service.form.marqueModele().hidden()).toBe(false);
    });

    it('should show dateMiseEnService for gaz_naturel', () => {
      withType('gaz_naturel');
      expect(service.form.dateMiseEnService().hidden()).toBe(false);
    });
  });

  describe('descriptionEquipements', () => {
    it('should be hidden when typeEnergie is empty', () => {
      expect(service.form.descriptionEquipements().hidden()).toBe(true);
    });

    it('should be visible for electricite', () => {
      withType('electricite');
      expect(service.form.descriptionEquipements().hidden()).toBe(false);
    });

    it('should be hidden for gaz_naturel', () => {
      withType('gaz_naturel');
      expect(service.form.descriptionEquipements().hidden()).toBe(true);
    });

    it('should be hidden for rcu', () => {
      withType('rcu');
      expect(service.form.descriptionEquipements().hidden()).toBe(true);
    });

    it('should be hidden for pellets', () => {
      withType('pellets');
      expect(service.form.descriptionEquipements().hidden()).toBe(true);
    });
  });

  describe('contrat.tarif', () => {
    it('should be visible for electricite', () => {
      withType('electricite');
      expect(service.form.contrat.tarif().hidden()).toBe(false);
    });

    it('should be hidden for gaz_naturel', () => {
      withType('gaz_naturel');
      expect(service.form.contrat.tarif().hidden()).toBe(true);
    });

    it('should be hidden for rcu', () => {
      withType('rcu');
      expect(service.form.contrat.tarif().hidden()).toBe(true);
    });

    it('should be hidden for rfu', () => {
      withType('rfu');
      expect(service.form.contrat.tarif().hidden()).toBe(true);
    });
  });

  describe('contrat.puissanceSouscrite', () => {
    it('should be visible for electricite', () => {
      withType('electricite');
      expect(service.form.contrat.puissanceSouscrite().hidden()).toBe(false);
    });

    it('should be visible for rcu', () => {
      withType('rcu');
      expect(service.form.contrat.puissanceSouscrite().hidden()).toBe(false);
    });

    it('should be visible for rfu', () => {
      withType('rfu');
      expect(service.form.contrat.puissanceSouscrite().hidden()).toBe(false);
    });

    it('should be hidden for gaz_naturel', () => {
      withType('gaz_naturel');
      expect(service.form.contrat.puissanceSouscrite().hidden()).toBe(true);
    });

    it('should be hidden for pellets', () => {
      withType('pellets');
      expect(service.form.contrat.puissanceSouscrite().hidden()).toBe(true);
    });
  });

  describe('contrat gaz_naturel-only fields', () => {
    it('should show consommationAnnuelleReference for gaz_naturel', () => {
      withType('gaz_naturel');
      expect(service.form.contrat.consommationAnnuelleReference().hidden()).toBe(false);
    });

    it('should hide consommationAnnuelleReference for electricite', () => {
      withType('electricite');
      expect(service.form.contrat.consommationAnnuelleReference().hidden()).toBe(true);
    });

    it('should show profilConsommation for gaz_naturel', () => {
      withType('gaz_naturel');
      expect(service.form.contrat.profilConsommation().hidden()).toBe(false);
    });

    it('should hide profilConsommation for electricite', () => {
      withType('electricite');
      expect(service.form.contrat.profilConsommation().hidden()).toBe(true);
    });

    it('should show optionTarifaire for gaz_naturel', () => {
      withType('gaz_naturel');
      expect(service.form.contrat.optionTarifaire().hidden()).toBe(false);
    });

    it('should hide optionTarifaire for electricite', () => {
      withType('electricite');
      expect(service.form.contrat.optionTarifaire().hidden()).toBe(true);
    });
  });

  describe('contrat rcu/rfu-only fields', () => {
    (['rcu', 'rfu'] as const).forEach((type) => {
      it(`should show prestataireReseau for ${type}`, () => {
        withType(type);
        expect(service.form.contrat.prestataireReseau().hidden()).toBe(false);
      });

      it(`should show sousStationAssociee for ${type}`, () => {
        withType(type);
        expect(service.form.contrat.sousStationAssociee().hidden()).toBe(false);
      });
    });

    it('should hide prestataireReseau for electricite', () => {
      withType('electricite');
      expect(service.form.contrat.prestataireReseau().hidden()).toBe(true);
    });

    it('should hide prestataireReseau for gaz_naturel', () => {
      withType('gaz_naturel');
      expect(service.form.contrat.prestataireReseau().hidden()).toBe(true);
    });

    it('should hide sousStationAssociee for electricite', () => {
      withType('electricite');
      expect(service.form.contrat.sousStationAssociee().hidden()).toBe(true);
    });
  });

  describe('contrat date order validation', () => {
    it('should error on dateDebut when it is after dateFin', () => {
      service.model.update((m) => ({
        ...m,
        contrat: {
          ...m.contrat,
          dateDebut: new Date('2024-06-01'),
          dateFin: new Date('2024-01-01'),
        },
      }));
      expect(service.form.contrat.dateDebut().invalid()).toBe(true);
    });

    it('should error on dateFin when it is before dateDebut', () => {
      service.model.update((m) => ({
        ...m,
        contrat: {
          ...m.contrat,
          dateDebut: new Date('2024-06-01'),
          dateFin: new Date('2024-01-01'),
        },
      }));
      expect(service.form.contrat.dateFin().invalid()).toBe(true);
    });

    it('should not raise a dateOrder error when dateDebut is before dateFin', () => {
      service.model.update((m) => ({
        ...m,
        contrat: {
          ...m.contrat,
          dateDebut: new Date('2024-01-01'),
          dateFin: new Date('2024-06-01'),
        },
      }));
      expect(
        service.form.contrat
          .dateDebut()
          .errors()
          .some((e) => e.kind === 'dateOrder'),
      ).toBe(false);
      expect(
        service.form.contrat
          .dateFin()
          .errors()
          .some((e) => e.kind === 'dateOrder'),
      ).toBe(false);
    });

    it('should not raise a dateOrder error when only dateDebut is set', () => {
      service.model.update((m) => ({
        ...m,
        contrat: { ...m.contrat, dateDebut: new Date('2024-01-01'), dateFin: null },
      }));
      expect(
        service.form.contrat
          .dateDebut()
          .errors()
          .some((e) => e.kind === 'dateOrder'),
      ).toBe(false);
    });

    it('should not raise a dateOrder error when only dateFin is set', () => {
      service.model.update((m) => ({
        ...m,
        contrat: { ...m.contrat, dateDebut: null, dateFin: new Date('2024-06-01') },
      }));
      expect(
        service.form.contrat
          .dateFin()
          .errors()
          .some((e) => e.kind === 'dateOrder'),
      ).toBe(false);
    });
  });

  describe('hasSiteRepartition', () => {
    it('should be false when distribution has no items', () => {
      expect(service.hasSiteRepartition()).toBe(false);
    });

    it('should be false when all items have an empty percentage', () => {
      service.model.update((m) => ({
        ...m,
        distribution: {
          items: [
            { siteId: 'site-1', siteName: 'Site A', percentage: '', batiments: [] },
          ],
        },
      }));
      expect(service.hasSiteRepartition()).toBe(false);
    });

    it('should be true when at least one item has a non-empty percentage', () => {
      service.model.update((m) => ({
        ...m,
        distribution: {
          items: [
            { siteId: 'site-1', siteName: 'Site A', percentage: '50', batiments: [] },
          ],
        },
      }));
      expect(service.hasSiteRepartition()).toBe(true);
    });
  });

  describe('distribution – batiment percentage allBatiZeroPercentage validation', () => {
    const setupBatimentModel = (batimentPercentages: string[]): void => {
      service.model.update((m) => ({
        ...m,
        distribution: {
          items: [
            {
              siteId: 'site-1',
              siteName: 'Site A',
              percentage: '',
              batiments: batimentPercentages.map((percentage, i) => ({
                batimentId: `bat-${i + 1}`,
                batimentName: `Bat ${i + 1}`,
                percentage,
              })),
            },
          ],
        },
      }));
    };

    beforeEach(() => {
      service.switchRepartitionType('batiment');
    });

    it('should have allBatiZeroPercentage error when all batiments have empty percentage', () => {
      setupBatimentModel(['', '']);
      const bat0 = service.form.distribution.items[0].batiments[0];
      expect(
        bat0
          .percentage()
          .errors()
          .some((e) => e.kind === 'allBatiZeroPercentage'),
      ).toBe(true);
    });

    it('should have allBatiZeroPercentage error when all batiments have "0" percentage', () => {
      setupBatimentModel(['0', '0']);
      const bat0 = service.form.distribution.items[0].batiments[0];
      expect(
        bat0
          .percentage()
          .errors()
          .some((e) => e.kind === 'allBatiZeroPercentage'),
      ).toBe(true);
    });

    it('should have allBatiZeroPercentage error on all batiments when none have a positive value', () => {
      setupBatimentModel(['', '']);
      const bat0 = service.form.distribution.items[0].batiments[0];
      const bat1 = service.form.distribution.items[0].batiments[1];
      expect(
        bat0
          .percentage()
          .errors()
          .some((e) => e.kind === 'allBatiZeroPercentage'),
      ).toBe(true);
      expect(
        bat1
          .percentage()
          .errors()
          .some((e) => e.kind === 'allBatiZeroPercentage'),
      ).toBe(true);
    });

    it('should not have allBatiZeroPercentage error on a batiment with a positive percentage', () => {
      setupBatimentModel(['50', '']);
      const bat0 = service.form.distribution.items[0].batiments[0];
      expect(
        bat0
          .percentage()
          .errors()
          .some((e) => e.kind === 'allBatiZeroPercentage'),
      ).toBe(false);
    });

    it('should not have allBatiZeroPercentage error on a 0 batiment when another in the same site has > 0', () => {
      setupBatimentModel(['50', '']);
      const bat1 = service.form.distribution.items[0].batiments[1];
      expect(
        bat1
          .percentage()
          .errors()
          .some((e) => e.kind === 'allBatiZeroPercentage'),
      ).toBe(false);
    });

    it('should not apply when repartitionType is site', () => {
      service.switchRepartitionType('site');
      setupBatimentModel(['', '']);
      const bat0 = service.form.distribution.items[0].batiments[0];
      expect(
        bat0
          .percentage()
          .errors()
          .some((e) => e.kind === 'allBatiZeroPercentage'),
      ).toBe(false);
    });
  });

  describe('distribution – repartition type isolation', () => {
    it('should not keep site errors when switching to a valid batiment repartition', () => {
      service.model.update((m) => ({
        ...m,
        distribution: {
          items: [
            {
              siteId: 'site-1',
              siteName: 'Site A',
              percentage: '60',
              batiments: [
                { batimentId: 'bat-1', batimentName: 'Bat A', percentage: '' },
                { batimentId: 'bat-2', batimentName: 'Bat B', percentage: '' },
              ],
            },
            {
              siteId: 'site-2',
              siteName: 'Site B',
              percentage: '50',
              batiments: [{ batimentId: 'bat-3', batimentName: 'Bat C', percentage: '' }],
            },
          ],
        },
      }));

      expect(service.form.distribution().valid()).toBe(false);

      service.switchRepartitionType('batiment');
      service.model.update((m) => ({
        ...m,
        distribution: {
          items: [
            {
              siteId: 'site-1',
              siteName: 'Site A',
              percentage: '',
              batiments: [
                { batimentId: 'bat-1', batimentName: 'Bat A', percentage: '30' },
                { batimentId: 'bat-2', batimentName: 'Bat B', percentage: '20' },
              ],
            },
            {
              siteId: 'site-2',
              siteName: 'Site B',
              percentage: '',
              batiments: [
                { batimentId: 'bat-3', batimentName: 'Bat C', percentage: '50' },
              ],
            },
          ],
        },
      }));

      expect(service.form.distribution().valid()).toBe(true);
      expect(service.totalPercentage()).toBe(100);
    });

    it('should not keep batiment errors when switching to a valid site repartition', () => {
      service.switchRepartitionType('batiment');
      service.model.update((m) => ({
        ...m,
        distribution: {
          items: [
            {
              siteId: 'site-1',
              siteName: 'Site A',
              percentage: '',
              batiments: [
                { batimentId: 'bat-1', batimentName: 'Bat A', percentage: '60' },
                { batimentId: 'bat-2', batimentName: 'Bat B', percentage: '50' },
              ],
            },
          ],
        },
      }));

      expect(service.form.distribution().valid()).toBe(false);

      service.switchRepartitionType('site');
      service.model.update((m) => ({
        ...m,
        distribution: {
          items: m.distribution.items.map((item) => ({
            ...item,
            percentage: '100',
            batiments: item.batiments.map((batiment) => ({
              ...batiment,
              percentage: '',
            })),
          })),
        },
      }));

      expect(service.form.distribution().valid()).toBe(true);
      expect(service.totalPercentage()).toBe(100);
    });
  });

  describe('totalPercentage', () => {
    it('should be 0 when distribution has no items', () => {
      expect(service.totalPercentage()).toBe(0);
    });

    it('should sum site percentages when repartitionType is site', () => {
      service.model.update((m) => ({
        ...m,
        distribution: {
          items: [
            { siteId: 'site-1', siteName: 'Site A', percentage: '40', batiments: [] },
            { siteId: 'site-2', siteName: 'Site B', percentage: '35', batiments: [] },
          ],
        },
      }));
      expect(service.totalPercentage()).toBe(75);
    });

    it('should sum batiment percentages when repartitionType is batiment', () => {
      service.switchRepartitionType('batiment');
      service.model.update((m) => ({
        ...m,
        distribution: {
          items: [
            {
              siteId: 'site-1',
              siteName: 'Site A',
              percentage: '',
              batiments: [
                { batimentId: 'bat-1', batimentName: 'Bat A', percentage: '30' },
                { batimentId: 'bat-2', batimentName: 'Bat B', percentage: '20' },
              ],
            },
            {
              siteId: 'site-2',
              siteName: 'Site B',
              percentage: '',
              batiments: [
                { batimentId: 'bat-3', batimentName: 'Bat C', percentage: '15' },
              ],
            },
          ],
        },
      }));
      expect(service.totalPercentage()).toBe(65);
    });

    it('should treat empty percentage strings as 0', () => {
      service.model.update((m) => ({
        ...m,
        distribution: {
          items: [
            { siteId: 'site-1', siteName: 'Site A', percentage: '', batiments: [] },
            { siteId: 'site-2', siteName: 'Site B', percentage: '60', batiments: [] },
          ],
        },
      }));
      expect(service.totalPercentage()).toBe(60);
    });
  });

  describe('typeRattachement and armoire', () => {
    const withEclairagePublic = (): void => {
      service.model.update((m) => ({
        ...m,
        typeEnergie: 'electricite',
        typeRattachement: 'armoire_eclairage',
      }));
    };

    it('should show the rattachement choice for electricite only', () => {
      withType('electricite');
      expect(service.form.typeRattachement().hidden()).toBe(false);

      withType('gaz_naturel');
      expect(service.form.typeRattachement().hidden()).toBe(true);
    });

    it('should hide the armoire for a sites and buildings PDL', () => {
      withType('electricite');
      expect(service.form.armoire().hidden()).toBe(true);
    });

    it('should show the armoire for a public lighting PDL', () => {
      withEclairagePublic();
      expect(service.form.armoire().hidden()).toBe(false);
    });

    it('should accept a public lighting PDL without armoire name nor address', () => {
      withEclairagePublic();
      expect(service.form.armoire().valid()).toBe(true);
    });

    it('should reject an armoire name longer than 255 characters', () => {
      withEclairagePublic();
      service.form.armoire.nom().value.set('a'.repeat(256));

      expect(service.form.armoire.nom().errors()[0]?.message).toBe(
        'Le champ ne peut pas dépasser 255 caractères.',
      );
    });

    it('should not validate the armoire name of a sites and buildings PDL', () => {
      withType('electricite');
      service.form.armoire.nom().value.set('a'.repeat(256));

      expect(service.form.armoire.nom().errors()).toEqual([]);
    });
  });
});
