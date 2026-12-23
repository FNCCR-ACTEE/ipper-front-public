import type { Mock } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { MultiPolygon, Point } from 'geojson';
import { feature, featureCollection } from '@turf/turf';
import { Dispatcher } from '@ngrx/signals/events';
import { patchState, WritableStateSource } from '@ngrx/signals';
import { NotificationService } from '@shared/components/notification/notification.service';
import { ModalService } from '@shared/components/modal/modal.service';
import { ValidateRepartitionComponent } from '@shared/modals/validate-repartition/validate-repartition.component';
import { computed, signal } from '@angular/core';
import {
  AdresseBan,
  BUILDINGS_COLORS,
  Parcelle,
} from '@domains/sites/site-creation.models';
import { SiteFormSchema } from '@domains/sites/site-creation.schema';
import { BatimentFormSchema } from '@domains/batiment/batiment.schema';
import { BatimentFormUtils } from '@domains/batiment/batiment-form.utils';
import { OpStore } from '@domains/op/op.store';
import { RNB, RnbAdress } from '@domains/adresses/adresses.models';
import { ParcelleRnbsStore } from '@domains/adresses/parcelle-rnbs.store';
import { SiteGeometriesService } from './services/site-geometries.service';
import { CreateSiteFacade } from './create-site.facade';
import { CreateSiteStore } from './create-site.store';
import { CreateSiteFormService } from './create-site.form';
import { createSiteEvents } from './create-site.events';

describe('CreateSiteFacade', () => {
  let facade: CreateSiteFacade;
  let store: InstanceType<typeof CreateSiteStore>;
  let formService: CreateSiteFormService;
  let geometryService: SiteGeometriesService;
  let modalService: ModalService;
  let notificationService: NotificationService;
  const rnbsByParcelle = signal<Record<string, RNB[]>>({});
  const loadingParcelles = signal<string[]>([]);
  const parcelleRnbsStore = {
    rnbsByParcelle,
    isLoading: (references: readonly string[]) =>
      references.some((reference) => loadingParcelles().includes(reference)),
    loadForParcelles: vi.fn(),
  };

  const mockOp: string = 'op-1';

  /**
   * Helper function to create a test MultiPolygon
   */
  function createMultiPolygon(): MultiPolygon {
    return {
      type: 'MultiPolygon',
      coordinates: [
        [
          [
            [2.35, 48.85],
            [2.36, 48.85],
            [2.36, 48.86],
            [2.35, 48.86],
            [2.35, 48.85],
          ],
        ],
      ],
    };
  }

  /**
   * Helper function to create a test Point
   */
  function createPoint(): Point {
    return {
      type: 'Point',
      coordinates: [2.35, 48.85],
    };
  }

  /**
   * Helper function to create a test AdresseBan
   */
  function createAdresseBan(cleInteropBan: string): AdresseBan {
    return {
      cleInteropBan,
      numero: 10,
      rep: null,
      nomVoie: 'Rue de Test',
      codePostal: '75001',
      codeInsee: '75001',
      nomCommune: 'Paris',
      position: createPoint(),
    };
  }

  /**
   * Helper function to create a test Parcelle
   */
  function createParcelle(id: string, referenceCadastrale: string): Parcelle {
    return {
      id,
      referenceCadastrale,
      geom: createMultiPolygon(),
      adresseBan: [createAdresseBan(`ban-${id}`)],
    };
  }

  /**
   * Helper function to create a test RNB
   */
  function createRNB(rnbId: string): RNB {
    return {
      rnbId,
      adresses: [
        {
          cleInteropBan: `addr-${rnbId}`,
          numero: '10',
          rep: '',
          nomVoie: 'Rue Test',
          codePostal: '75001',
          codeInsee: '75001',
          nomCommune: 'Paris',
        },
      ],
      emprise: createMultiPolygon(),
      position: createPoint(),
    };
  }

  function toRnbAdress(adresse: AdresseBan): RnbAdress {
    return {
      cleInteropBan: adresse.cleInteropBan,
      codeInsee: adresse.codeInsee,
      nomCommune: adresse.nomCommune,
      codePostal: adresse.codePostal,
      nomVoie: adresse.nomVoie,
      numero: String(adresse.numero),
      rep: adresse.rep as string,
    };
  }

  function seedParcelleRnbs(reference: string, rnbs: RNB[]): void {
    rnbsByParcelle.update((current) => ({ ...current, [reference]: rnbs }));
    if (!store.parcellesEntities().includes(reference)) {
      store.addParcelle(createParcelle(reference, reference));
    }
  }

  function seedRnbFeatures(rnbIds: string[]): void {
    seedParcelleRnbs('parcelle-1', rnbIds.map(createRNB));
  }

  function addBatiment(rnbs: string[] = []): string {
    formService.updateBatiments((batiments) =>
      BatimentFormUtils.addBatiment(batiments, { rnbs }),
    );
    const batiments = formService.batiments();
    return batiments[batiments.length - 1].id;
  }

  function patchAdresseListPerRnb(adresseListPerRnb: Map<string, AdresseBan[]>): void {
    seedParcelleRnbs(
      'parcelle-seed',
      [...adresseListPerRnb].map(([rnbId, adresses]) => ({
        ...createRNB(rnbId),
        adresses: adresses.map(toRnbAdress),
      })),
    );
  }

  /**
   * Helper to seed the wizard step directly, bypassing incrementStep/decrementStep
   */
  function patchStep(step: number): void {
    patchState(store as unknown as WritableStateSource<{ step: number }>, { step });
  }

  beforeEach(() => {
    rnbsByParcelle.set({});
    loadingParcelles.set([]);
    parcelleRnbsStore.loadForParcelles.mockClear();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        CreateSiteStore,
        CreateSiteFacade,
        CreateSiteFormService,
        SiteFormSchema,
        BatimentFormSchema,
        SiteGeometriesService,
        { provide: ParcelleRnbsStore, useValue: parcelleRnbsStore },
        {
          provide: ModalService,
          useValue: {
            open: vi.fn().mockReturnValue(Promise.resolve(undefined)),
          },
        },
        {
          provide: NotificationService,
          useValue: {
            success: vi.fn(),
          },
        },
        {
          provide: OpStore,
          useValue: {
            selectedOpId: computed(() => mockOp as string | null),
            selectedOpData: computed(() => null),
          },
        },
      ],
    });

    facade = TestBed.inject(CreateSiteFacade);
    store = TestBed.inject(CreateSiteStore);
    formService = TestBed.inject(CreateSiteFormService);
    geometryService = TestBed.inject(SiteGeometriesService);
    modalService = TestBed.inject(ModalService);
    notificationService = TestBed.inject(NotificationService);
  });

  it('should be created', () => {
    expect(facade).toBeTruthy();
  });

  describe('Initialization', () => {
    it('should initialize with geometry service references', () => {
      expect(facade.rnbFeatureList()).toEqual(new Map());
      expect(facade.siteFeatureList()).toEqual(geometryService.siteFeatureList());
    });

    it('should initialize with form service reference', () => {
      expect(facade.form).toBe(formService.form);
    });

    it('should initialize signals with default values', () => {
      expect(facade.hoveredRnb()).toBeNull();
      expect(facade.selectedRnb()).toBeNull();
      expect(facade.selectedBatiment()).toBeNull();
      expect(store.adresseListPerRnb()).toEqual(new Map());
    });

    it('should get OP from store', () => {
      expect(facade.opId()).toEqual(mockOp);
    });
  });

  describe('RNB Selection', () => {
    it('should set hovered RNB', () => {
      facade.setHoveredRnb('rnb-1');

      expect(facade.hoveredRnb()).toBe('rnb-1');
    });

    it('should clear hovered RNB when set to null', () => {
      facade.setHoveredRnb('rnb-1');
      facade.setHoveredRnb(null);

      expect(facade.hoveredRnb()).toBeNull();
    });

    it('should set selected RNB', () => {
      facade.setSelectedRnb('rnb-1');

      expect(facade.selectedRnb()).toBe('rnb-1');
    });

    it('should clear selected RNB when set to null', () => {
      facade.setSelectedRnb('rnb-1');
      facade.setSelectedRnb(null);

      expect(facade.selectedRnb()).toBeNull();
    });
  });

  describe('Batiment Selection', () => {
    it('should set selected batiment', () => {
      facade.setSelectedBatiment('bat-5');

      expect(facade.selectedBatiment()).toBe('bat-5');
    });

    it('should clear selected batiment', () => {
      facade.setSelectedBatiment('bat-5');
      facade.clearSelectedBatiment();

      expect(facade.selectedBatiment()).toBeNull();
    });

    it('should handle dissociated key', () => {
      facade.setSelectedBatiment('dissociated');

      expect(facade.selectedBatiment()).toBe('dissociated');
    });
  });

  describe('canGoToNextBatiment / goToNextBatiment', () => {
    it('should be false when no batiment is selected', () => {
      addBatiment();

      expect(facade.canGoToNextBatiment()).toBe(false);
    });

    it('should be false when there is a single batiment', () => {
      const id = addBatiment();
      facade.setSelectedBatiment(id);

      expect(facade.canGoToNextBatiment()).toBe(false);
    });

    it('should be false for the "dissociated" selection', () => {
      addBatiment();
      addBatiment();
      facade.setSelectedBatiment('dissociated');

      expect(facade.canGoToNextBatiment()).toBe(false);
    });

    it('should be true when the selected batiment is not the last one', () => {
      const id1 = addBatiment();
      addBatiment();
      facade.setSelectedBatiment(id1);

      expect(facade.canGoToNextBatiment()).toBe(true);
    });

    it('should be false when the selected batiment is the last one', () => {
      addBatiment();
      const id2 = addBatiment();
      facade.setSelectedBatiment(id2);

      expect(facade.canGoToNextBatiment()).toBe(false);
    });

    it('should select the next batiment in the list', () => {
      const id1 = addBatiment();
      const id2 = addBatiment();
      facade.setSelectedBatiment(id1);

      facade.goToNextBatiment();

      expect(facade.selectedBatiment()).toBe(id2);
    });

    it('should do nothing when no batiment is selected', () => {
      addBatiment();

      facade.goToNextBatiment();

      expect(facade.selectedBatiment()).toBeNull();
    });

    it('should do nothing when the selected batiment is the last one', () => {
      addBatiment();
      const id2 = addBatiment();
      facade.setSelectedBatiment(id2);

      facade.goToNextBatiment();

      expect(facade.selectedBatiment()).toBe(id2);
    });
  });

  describe('removeParcelle', () => {
    it('should remove parcelle from form and geometries', () => {
      const parcelle = createParcelle('parcelle-1', 'REF001');
      store.addParcelle(parcelle);

      facade.removeParcelle('REF001');

      expect(geometryService.siteFeatureList().features.length).toBe(0);
      expect(store.parcellesEntities().length).toBe(0);
    });

    it('should reset adressePrincipale when removing a parcelle', () => {
      const parcelle = createParcelle('parcelle-1', 'REF001');
      store.addParcelle(parcelle);
      formService.form.adressePrincipale().value.set({
        source: 'suggeree',
        valeur: 'ban-1',
      });

      facade.removeParcelle('REF001');

      expect(formService.form.adressePrincipale().value()).toBeNull();
    });

    it('should drop the RNB of the removed parcelle only', () => {
      seedParcelleRnbs('REF001', [createRNB('rnb-1')]);
      seedParcelleRnbs('REF002', [createRNB('rnb-2')]);

      facade.removeParcelle('REF001');

      expect(store.adresseListPerRnb().has('rnb-1')).toBe(false);
      expect(store.adresseListPerRnb().has('rnb-2')).toBe(true);
      expect(facade.rnbFeatures().map((f) => f.properties.id)).toEqual(['rnb-2']);
    });

    it('should keep a RNB shared with another parcelle', () => {
      seedParcelleRnbs('REF001', [createRNB('rnb-1')]);
      seedParcelleRnbs('REF002', [createRNB('rnb-1')]);

      facade.removeParcelle('REF001');

      expect(store.adresseListPerRnb().has('rnb-1')).toBe(true);
      expect(facade.rnbFeatures().map((f) => f.properties.parcelleId)).toEqual([
        'REF002',
      ]);
    });
  });

  describe('checkForEmptyBatiment', () => {
    it('should call callback when all batiments have RNBs', () => {
      addBatiment(['rnb-1']);
      addBatiment(['rnb-2']);

      const callback = vi.fn();
      facade.checkForEmptyBatiment(callback);

      expect(callback).toHaveBeenCalled();
      expect(modalService.open).not.toHaveBeenCalled();
    });

    it('should open modal when batiment has no RNBs', () => {
      addBatiment([]);

      const callback = vi.fn();
      facade.checkForEmptyBatiment(callback);

      expect(callback).not.toHaveBeenCalled();
      expect(modalService.open).toHaveBeenCalledWith({
        type: 'open',
        component: ValidateRepartitionComponent,
        title: 'Erreur de configuration',
        size: 'small',
      });
    });

    it('should not call callback when some batiments are empty', () => {
      addBatiment(['rnb-1']);
      addBatiment([]);
      addBatiment(['rnb-2']);

      const callback = vi.fn();
      facade.checkForEmptyBatiment(callback);

      expect(callback).not.toHaveBeenCalled();
    });
  });

  describe('getFormattedAdresse', () => {
    it('should return formatted adresse (sans dash, conforme norme AFNOR)', () => {
      const adresse = createAdresseBan('ban-1');
      patchAdresseListPerRnb(new Map([['rnb-1', [adresse]]]));

      const formatted = facade.getFormattedAdresse('ban-1')();

      expect(formatted).toBe('10, Rue de Test 75001 Paris');
    });

    it('should return null when banId is null', () => {
      const formatted = facade.getFormattedAdresse(null)();

      expect(formatted).toBeNull();
    });

    it('should handle adresse with rep (avec espace avant le suffixe)', () => {
      const adresse: AdresseBan = {
        cleInteropBan: 'ban-1',
        numero: 10,
        rep: 'bis',
        nomVoie: 'Rue de Test',
        codePostal: '75001',
        codeInsee: '75001',
        nomCommune: 'Paris',
        position: createPoint(),
      };
      patchAdresseListPerRnb(new Map([['rnb-1', [adresse]]]));

      const formatted = facade.getFormattedAdresse('ban-1')();

      expect(formatted).toBe('10 bis, Rue de Test 75001 Paris');
    });
  });

  describe('rnbFeatureList', () => {
    it('should group the RNB features by batiment, in the form order', () => {
      seedRnbFeatures(['rnb-1', 'rnb-2', 'rnb-3']);
      const id1 = addBatiment(['rnb-2']);
      const id2 = addBatiment(['rnb-1']);

      const list = facade.rnbFeatureList();

      expect([...list.keys()]).toEqual([id1, id2, 'dissociated']);
      expect(list.get(id1)?.map((f) => f.properties.id)).toEqual(['rnb-2']);
      expect(list.get('dissociated')?.map((f) => f.properties.id)).toEqual(['rnb-3']);
    });

    it('should follow the form when a batiment is removed', () => {
      seedRnbFeatures(['rnb-1']);
      const id = addBatiment(['rnb-1']);

      formService.updateBatiments((batiments) =>
        BatimentFormUtils.deleteBatiment(batiments, id),
      );

      expect(facade.rnbFeatureList().has(id)).toBe(false);
      expect(facade.rnbFeatureList().get('dissociated')?.length).toBe(1);
    });
  });

  describe('buildingColors', () => {
    it('should give each batiment its own color, kept across changes', () => {
      const id1 = addBatiment();
      const id2 = addBatiment();
      const color2 = facade.buildingColors().get(id2);

      formService.updateBatiments((batiments) =>
        BatimentFormUtils.deleteBatiment(batiments, id1),
      );

      expect(color2).not.toBe(BUILDINGS_COLORS[0]);
      expect(facade.buildingColors().get(id2)).toBe(color2);
    });
  });

  describe('moveRnb', () => {
    it('should move RNB to target batiment', () => {
      const id1 = addBatiment(['rnb-1']);
      const id2 = addBatiment();

      facade.moveRnb('rnb-1', id2);

      const batiments = formService.batiments();
      expect(batiments.find((b) => b.id === id1)?.rnbs.length).toBe(0);
      expect(batiments.find((b) => b.id === id2)?.rnbs.length).toBe(1);
    });

    it('should move RNB to dissociated when layerKey is dissociated', () => {
      const id1 = addBatiment(['rnb-1']);

      facade.moveRnb('rnb-1', 'dissociated');

      expect(formService.batiments().find((b) => b.id === id1)?.rnbs.length).toBe(0);
    });
  });

  describe('createBatimentFromRnb', () => {
    it('should create a batiment and move the RNB into it', () => {
      const id1 = addBatiment(['rnb-1']);

      facade.createBatimentFromRnb('rnb-1');

      const batiments = formService.batiments();
      expect(batiments.length).toBe(2);
      expect(batiments.find((b) => b.id === id1)?.rnbs).toEqual([]);
      expect(batiments.find((b) => b.id !== id1)?.rnbs).toEqual(['rnb-1']);
    });
  });

  describe('resetRepartition', () => {
    it('should force the regrouping of the RNB', () => {
      vi.spyOn(store, 'splitRnbsIntoGroups').mockReturnValue(null);

      facade.resetRepartition();

      expect(store.splitRnbsIntoGroups).toHaveBeenCalledWith(true);
    });

    it('should replace the form batiments and select the first one', () => {
      addBatiment(['rnb-1', 'rnb-2']);
      vi.spyOn(store, 'splitRnbsIntoGroups').mockReturnValue([['rnb-1'], ['rnb-2']]);

      facade.resetRepartition();

      const batiments = formService.batiments();
      expect(batiments.map((b) => [b.nom, b.rnbs])).toEqual([
        ['Bâtiment 1', ['rnb-1']],
        ['Bâtiment 2', ['rnb-2']],
      ]);
      expect(facade.selectedBatiment()).toBe(batiments[0].id);
    });
  });

  describe('step transitions', () => {
    it('should hydrate batiments when arriving on the repartition step', async () => {
      vi.spyOn(store, 'splitRnbsIntoGroups');
      patchStep(1);

      await facade.goToNextStep();

      expect(facade.step()).toBe(2);
      expect(store.splitRnbsIntoGroups).toHaveBeenCalled();
    });

    it('should hydrate batiments when coming back to the repartition step', () => {
      vi.spyOn(store, 'splitRnbsIntoGroups');
      patchStep(3);

      facade.goToPreviousStep();

      expect(facade.step()).toBe(2);
      expect(store.splitRnbsIntoGroups).toHaveBeenCalled();
    });

    it('should store the merged emprise on each batiment when leaving the repartition step', async () => {
      seedRnbFeatures(['rnb-1']);
      const id = addBatiment(['rnb-1']);
      vi.spyOn(facade, 'checkForEmptyBatiment').mockImplementation((cb) => cb());
      patchStep(2);

      await facade.goToNextStep();

      expect(facade.step()).toBe(3);
      expect(formService.batiments()[0].emprise).toEqual(
        facade.rnbFeatures()[0].geometry,
      );
      expect(facade.batimentFeatureList().get(id)).toHaveLength(1);
    });
  });

  describe('goToStepNumber', () => {
    it('should expose the step number shown in the stepper', () => {
      patchStep(4);

      expect(facade.stepNumber()).toBe(5);
    });

    it('should go back to a past step', () => {
      patchStep(4);

      facade.goToStepNumber(1);

      expect(facade.step()).toBe(0);
    });

    it('should not move forward when the target step is ahead', () => {
      patchStep(1);

      facade.goToStepNumber(4);

      expect(facade.step()).toBe(1);
    });

    it('should stay on the current step while the site is being created', () => {
      patchStep(4);
      store.setIsCreating(true);

      facade.goToStepNumber(1);

      expect(facade.step()).toBe(4);
    });

    it('should hydrate batiments when coming back to the repartition step', () => {
      vi.spyOn(store, 'splitRnbsIntoGroups');
      patchStep(4);

      facade.goToStepNumber(3);

      expect(facade.step()).toBe(2);
      expect(store.splitRnbsIntoGroups).toHaveBeenCalled();
    });
  });

  describe('addParcelle', () => {
    it('should add parcelle to geometries and store', () => {
      facade.addParcelle(createParcelle('parcelle-1', 'REF001'));

      expect(geometryService.siteFeatureList().features.length).toBe(1);
      expect(store.parcellesEntities().length).toBe(1);
      expect(notificationService.success).toHaveBeenCalled();
    });

    it('should load the RNB of the selected parcelles', () => {
      expect(parcelleRnbsStore.loadForParcelles).toHaveBeenCalledWith(
        store.parcellesEntities,
      );
    });

    it('should expose the RNB of a parcelle added before they were loaded', () => {
      facade.addParcelle(createParcelle('parcelle-1', 'REF001'));
      expect(facade.rnbFeatures()).toEqual([]);

      rnbsByParcelle.set({ REF001: [createRNB('rnb-1')] });

      expect(facade.rnbFeatures().map((f) => f.properties.id)).toEqual(['rnb-1']);
      expect(store.adresseListPerRnb().has('rnb-1')).toBe(true);
    });

    it('should keep a single entry for a RNB shared by two parcelles', () => {
      seedParcelleRnbs('REF001', [createRNB('rnb-1')]);
      seedParcelleRnbs('REF002', [createRNB('rnb-1')]);

      expect(facade.rnbFeatures().length).toBe(1);
      expect(store.adresseListPerRnb().get('rnb-1')?.length).toBe(1);
    });
  });

  describe('isStepValid', () => {
    it('should block the parcelles step while their RNB are loading', () => {
      facade.addParcelle(createParcelle('parcelle-1', 'REF001'));
      loadingParcelles.set(['REF001']);

      expect(facade.isStepValid()).toBe(false);

      loadingParcelles.set([]);

      expect(facade.isStepValid()).toBe(true);
    });
  });

  describe('Computed Signals', () => {
    it('should compute site name from form values', () => {
      formService.form.nom().value.set('Test Site');

      expect(facade.siteName()).toBe('Test Site');
    });

    it('should compute site address from form values', () => {
      const adresse = createAdresseBan('ban-1');
      patchAdresseListPerRnb(new Map([['rnb-1', [adresse]]]));
      formService.form.adressePrincipale().value.set({
        source: 'suggeree',
        valeur: 'ban-1',
      });

      expect(facade.siteAdress()).toContain('Rue de Test');
    });

    it('should return empty adresse list when no RNB selected', () => {
      const adresseList = facade.adressesForRnb();

      expect(adresseList).toEqual([]);
    });

    it('should return adresse list for selected RNB', () => {
      const adresse = createAdresseBan('ban-1');
      patchAdresseListPerRnb(new Map([['rnb-1', [adresse]]]));
      facade.setSelectedRnb('rnb-1');

      const adresseList = facade.adressesForRnb();

      expect(adresseList).toEqual([adresse]);
    });
  });

  describe('allAdressOptions', () => {
    it('should return unique address options', () => {
      const adresse1 = createAdresseBan('ban-1');
      const adresse2 = createAdresseBan('ban-2');
      patchAdresseListPerRnb(
        new Map([
          ['rnb-1', [adresse1]],
          ['rnb-2', [adresse2]],
        ]),
      );

      const options = facade.allAdressOptions();

      expect(options.length).toBe(2);
    });

    it('should deduplicate addresses with same cleInteropBan', () => {
      const adresse1 = createAdresseBan('ban-1');
      const adresse2 = createAdresseBan('ban-1');
      patchAdresseListPerRnb(
        new Map([
          ['rnb-1', [adresse1]],
          ['rnb-2', [adresse2]],
        ]),
      );

      const options = facade.allAdressOptions();

      expect(options.length).toBe(1);
    });
  });

  describe('batimentAdresseOptions', () => {
    it('should expose suggestion options for the selected building', () => {
      const id = addBatiment(['rnb-1']);
      facade.setSelectedBatiment(id);

      expect(Array.isArray(facade.batimentAdresseOptions())).toBe(true);
      expect(facade.batimentAdresseSuggestionsEmpty()).toBe(false);
    });

    it('should not treat suggestions as empty when no building is selected', () => {
      facade.clearSelectedBatiment();

      expect(facade.batimentAdresseOptions()).toEqual([]);
      expect(facade.batimentAdresseSuggestionsEmpty()).toBe(false);
    });

    it('should not load suggestions for a dissociated building', () => {
      facade.setSelectedBatiment('dissociated');

      expect(facade.batimentAdresseOptions()).toEqual([]);
      expect(facade.batimentAdresseSuggestionsEmpty()).toBe(false);
    });
  });

  describe('formatBatimentAdresse', () => {
    it('should return the manual address as entered', () => {
      expect(
        facade.formatBatimentAdresse({
          source: 'manuelle',
          valeur: '12 rue des Lilas',
        }),
      ).toBe('12 rue des Lilas');
    });

    it('should return null when no address is selected', () => {
      expect(facade.formatBatimentAdresse(null)).toBeNull();
    });

    it('should fall back to the RNB address list for a suggested ban id', () => {
      const adresse = createAdresseBan('ban-1');
      patchAdresseListPerRnb(new Map([['rnb-1', [adresse]]]));

      expect(facade.formatBatimentAdresse({ source: 'suggeree', valeur: 'ban-1' })).toBe(
        '10, Rue de Test 75001 Paris',
      );
    });
  });

  describe('isAbandoned', () => {
    it('should not be abandoned before the user touches anything', () => {
      expect(facade.isAbandoned()).toBe(false);
    });

    it('should be abandoned once the localisation search is used', () => {
      facade.markLocalisationStarted();

      expect(facade.isAbandoned()).toBe(true);
    });

    it('should be abandoned once a parcelle is selected on the map', () => {
      store.addParcelle(createParcelle('parcelle-1', 'REF001'));

      expect(facade.isAbandoned()).toBe(true);
    });

    it('should be abandoned once a field is filled in', () => {
      formService.form.nom().value.set('Mairie');
      formService.form.nom().markAsDirty();

      expect(facade.isAbandoned()).toBe(true);
    });

    it('should not be abandoned when the site was created', () => {
      store.addParcelle(createParcelle('parcelle-1', 'REF001'));
      store.setIsSuccess(true);

      expect(facade.isAbandoned()).toBe(false);
    });
  });

  describe('analytics', () => {
    let dispatchSpy: Mock;

    beforeEach(() => {
      dispatchSpy = vi.spyOn(TestBed.inject(Dispatcher), 'dispatch');
    });

    it('should track step1 once when localisation starts', () => {
      facade.markLocalisationStarted();
      facade.markLocalisationStarted();

      expect(dispatchSpy).toHaveBeenCalledTimes(1);
      expect(dispatchSpy).toHaveBeenCalledWith(createSiteEvents.step1());
    });

    it('should track step2 when opening the site identity step', async () => {
      await facade.goToNextStep();

      expect(dispatchSpy).toHaveBeenCalledWith(createSiteEvents.step2());
    });

    it('should track step3 when opening the buildings rationalisation step', async () => {
      geometryService.siteFeatureList.set(
        featureCollection([feature(createMultiPolygon(), { parcelleId: 'REF001' })]),
      );
      patchStep(1);

      await facade.goToNextStep();

      expect(dispatchSpy).toHaveBeenCalledWith(createSiteEvents.step3());
    });

    it('should track step4 when opening the buildings information step', async () => {
      patchStep(2);

      await facade.goToNextStep();

      expect(dispatchSpy).toHaveBeenCalledWith(createSiteEvents.step4());
    });

    it('should track step5 when opening the recap step', async () => {
      patchStep(3);

      await facade.goToNextStep();

      expect(dispatchSpy).toHaveBeenCalledWith(createSiteEvents.step5());
    });
  });
});
