import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { Dispatcher } from '@ngrx/signals/events';
import { NavigationService } from '@core/navigation/navigation.service';
import { AdressesStore } from '@domains/adresses/adresses.store';
import { BatimentStore } from '@domains/batiment/batiment.store';
import { KpisStore } from '@domains/kpis/kpis.store';
import { OpStore } from '@domains/op/op.store';
import { PdlSignalFormService } from '@domains/pdls/form/pdl-form.service';
import { TYPE_DISTRIBUTION } from '@domains/pdls/models/pdl-type-distribution.model';
import {
  ENERGIE_CATEGORY,
  TypeEnergie,
} from '@domains/pdls/models/pdl-type-energie.model';
import { PdlsApiService } from '@domains/pdls/pdls.api';
import { PdlsStore } from '@domains/pdls/pdls.store';
import { SiteStore } from '@domains/sites/sites.store';
import { SaisieConsommationEauFacade } from '@features/saisie-consommation-eau/saisie-consommation-eau.facade';
import { CreatePdlFacade } from './create-pdl.facade';
import { CreatePdlStore } from './create-pdl.store';
import { PdlIdentifierCheckFormService } from './services/pdl-identifier-check-form.service';

const TYPE_ENERGIES: TypeEnergie[] = [
  {
    id: 'electricite',
    category: ENERGIE_CATEGORY.ELECTRICITE,
    canBeCommunicating: true,
    withPdlNumberVerification: true,
    code: 'electricite',
    label: 'Électricité',
    typeReseau: TYPE_DISTRIBUTION.RESEAU_DE_DISTRIBUTION,
    iconName: 'electricty',
    units: [{ value: 'kwh', label: 'kWh' }],
    defaultUnit: 'kwh',
  },
  {
    id: 'gaz',
    category: ENERGIE_CATEGORY.GAZ_NATUREL,
    canBeCommunicating: true,
    withPdlNumberVerification: false,
    code: 'gaz_naturel',
    label: 'Gaz naturel',
    typeReseau: TYPE_DISTRIBUTION.RESEAU_DE_DISTRIBUTION,
    iconName: 'gaz-generic',
    units: [{ value: 'm3', label: 'm³' }],
    defaultUnit: 'm3',
  },
  {
    id: 'bois_buches',
    category: ENERGIE_CATEGORY.BOIS,
    canBeCommunicating: false,
    withPdlNumberVerification: false,
    code: 'bois_buches',
    label: 'Bois - Bûches',
    typeReseau: TYPE_DISTRIBUTION.HORS_RESEAU,
    iconName: 'wood-logs',
    units: [{ value: 'stere', label: 'Stères' }],
    defaultUnit: 'stere',
  },
  {
    id: 'eau',
    category: ENERGIE_CATEGORY.EAU,
    canBeCommunicating: false,
    withPdlNumberVerification: false,
    code: 'eau',
    label: 'Eau',
    typeReseau: TYPE_DISTRIBUTION.EAU,
    iconName: 'water',
    units: [{ value: 'm3', label: 'm³' }],
    defaultUnit: 'm3',
  },
];

describe('CreatePdlFacade – rattachement', () => {
  let facade: CreatePdlFacade;
  let formService: PdlSignalFormService;
  const create = vi.fn();
  const openSaisieConsommationEau = vi.fn();

  beforeEach(() => {
    create.mockReset();
    openSaisieConsommationEau.mockReset();
    create.mockResolvedValue({ status: 'success', value: { id: 'pdl-42' } });

    TestBed.configureTestingModule({
      providers: [
        CreatePdlFacade,
        CreatePdlStore,
        PdlSignalFormService,
        {
          provide: PdlIdentifierCheckFormService,
          useValue: { form: {}, reset: vi.fn() },
        },
        {
          provide: PdlsStore,
          useValue: {
            typeEnergiesValue: signal(TYPE_ENERGIES),
            setSelectedSiteIdList: vi.fn(),
            selectedSiteIdList: signal([]),
            createIsPending: signal(false),
            create,
          },
        },
        { provide: PdlsApiService, useValue: { verifyPdlIdentifier: vi.fn() } },
        { provide: OpStore, useValue: { selectedOpId: signal('op-1') } },
        { provide: SiteStore, useValue: { entityMap: signal({}) } },
        { provide: BatimentStore, useValue: { batimentsEntityMap: signal({}) } },
        { provide: AdressesStore, useValue: { searchBanAdresses: vi.fn() } },
        { provide: KpisStore, useValue: {} },
        { provide: Router, useValue: { navigate: vi.fn() } },
        { provide: NavigationService, useValue: { navigate: vi.fn(), goTo: vi.fn() } },
        { provide: Dispatcher, useValue: { dispatch: vi.fn() } },
        {
          provide: SaisieConsommationEauFacade,
          useValue: { open: openSaisieConsommationEau },
        },
      ],
    });

    facade = TestBed.inject(CreatePdlFacade);
    formService = TestBed.inject(PdlSignalFormService);
  });

  const chooseEnergy = (code: string): void => {
    facade.setTypeEnergieSelected(code);
  };

  describe('on the energy step', () => {
    it('should show the rattachement choice after Électricité, still on step 1', () => {
      chooseEnergy('electricite');

      facade.goToNextStep();

      expect(facade.currentStep()).toBe(1);
      expect(facade.isRattachementChoiceShown()).toBe(true);
    });

    it('should go straight to step 2 for another energy', () => {
      chooseEnergy('gaz_naturel');

      facade.goToNextStep();

      expect(facade.currentStep()).toBe(2);
      expect(facade.isRattachementChoiceShown()).toBe(false);
    });

    it('should keep Suivant disabled until a rattachement is chosen', () => {
      chooseEnergy('electricite');
      facade.goToNextStep();

      expect(facade.isCurrentStepValid()).toBe(false);

      facade.setTypeRattachement('armoire_eclairage');

      expect(facade.isCurrentStepValid()).toBe(true);
    });

    it('should go to step 2 once the rattachement is chosen', () => {
      chooseEnergy('electricite');
      facade.goToNextStep();
      facade.setTypeRattachement('armoire_eclairage');

      facade.goToNextStep();

      expect(facade.currentStep()).toBe(2);
      expect(facade.isRattachementChoiceShown()).toBe(false);
    });

    it('should go back from the rattachement choice to the energy choice', () => {
      chooseEnergy('electricite');
      facade.goToNextStep();

      facade.goToPreviousStep();

      expect(facade.currentStep()).toBe(1);
      expect(facade.isRattachementChoiceShown()).toBe(false);
    });

    it('should come back from step 2 to the rattachement choice', () => {
      chooseEnergy('electricite');
      facade.goToNextStep();
      facade.setTypeRattachement('sites_batiments');
      facade.goToNextStep();

      facade.goToPreviousStep();

      expect(facade.currentStep()).toBe(1);
      expect(facade.isRattachementChoiceShown()).toBe(true);
    });
  });

  describe('steps', () => {
    it('should list four steps for a sites and buildings PDL', () => {
      chooseEnergy('electricite');
      facade.setTypeRattachement('sites_batiments');

      expect(facade.steps()).toHaveLength(4);
    });

    it('should list three steps for a public lighting PDL', () => {
      chooseEnergy('electricite');
      facade.setTypeRattachement('armoire_eclairage');

      expect(facade.isEclairagePublic()).toBe(true);
      expect(facade.steps().map((step) => step.label)).toEqual([
        'Type d’énergie',
        'Point de livraison',
        'Rattachement',
      ]);
    });
  });

  describe('armoire step', () => {
    beforeEach(() => {
      chooseEnergy('electricite');
      facade.setTypeRattachement('armoire_eclairage');
      formService.model.update((m) => ({ ...m, pdlIdentifier: '12345678901234' }));
      TestBed.inject(CreatePdlStore).setCurrentStep(3);
    });

    it('should allow Suivant with an empty name and address', () => {
      expect(facade.isCurrentStepValid()).toBe(true);
    });

    it('should block Suivant with an invalid armoire name', () => {
      facade.armoireForm.nom().value.set('a'.repeat(256));

      expect(facade.isCurrentStepValid()).toBe(false);
    });

    it('should create the public lighting PDL from the last step', async () => {
      facade.armoireForm.nom().value.set(' Armoire de la plage ');

      facade.goToNextStep();
      await vi.waitUntil(() => facade.isSuccess());

      expect(create).toHaveBeenCalledWith(
        expect.objectContaining({
          typeRattachement: 'armoire_eclairage',
          armoire: { nom: 'Armoire de la plage', adressePrincipale: null },
          distribution: { items: [] },
        }),
      );
      expect(facade.armoireName()).toBe('Armoire de la plage');
    });
  });

  describe('for a water meter', () => {
    beforeEach(() => {
      chooseEnergy('eau');
    });

    it('should go straight to the meter information step', () => {
      facade.goToNextStep();

      expect(facade.currentStep()).toBe(2);
      expect(facade.isRattachementChoiceShown()).toBe(false);
    });

    it('should title the form after the meter', () => {
      expect(facade.formHeaderTitle()).toBe('Informations du compteur');
    });

    it('should explain where to find the meter number', () => {
      expect(facade.getPdlIdentifierInfoMesage()).toContain(
        'visible sur le cadran ou sur la facture d’eau',
      );
    });

    it('should not open the delivered energy sub-type choice', () => {
      expect(facade.selectedCategory()).toBeUndefined();
    });

    it('should describe the attached site on success', () => {
      formService.model.update((m) => ({
        ...m,
        pdlIdentifier: 'CPT-EAU-001',
        distribution: {
          items: [
            { siteId: 'site-1', siteName: 'Mairie', percentage: '100', batiments: [] },
          ],
        },
      }));

      expect(facade.waterMeterSuccessDescription()).toContain(
        'Le compteur d’eau CPT-EAU-001 est rattaché à 100 % au site Mairie.',
      );
    });

    it('should open the water consumption entry of the created meter', async () => {
      await TestBed.inject(CreatePdlStore).createPdl(formService.getPayload());

      facade.addConsumption();

      expect(openSaisieConsommationEau).toHaveBeenCalledWith('pdl-42');
      expect(TestBed.inject(NavigationService).navigate).not.toHaveBeenCalled();
    });
  });

  describe('for a delivered energy', () => {
    beforeEach(() => {
      chooseEnergy('bois_buches');
    });

    it('should open the delivery entry of the created meter', async () => {
      await TestBed.inject(CreatePdlStore).createPdl(formService.getPayload());

      facade.addConsumption();

      expect(TestBed.inject(NavigationService).navigate).toHaveBeenCalledWith(
        ['pdl', 'pdl-42', 'consommations'],
        { openConsumption: 'pdl-42' },
      );
    });

    it('should keep its sub-type category', () => {
      expect(facade.selectedCategory()).toBe(ENERGIE_CATEGORY.BOIS);
    });

    it('should keep the delivery point form title', () => {
      expect(facade.formHeaderTitle()).toBe(
        'Saisissez les informations du point de livraison',
      );
    });
  });
});
