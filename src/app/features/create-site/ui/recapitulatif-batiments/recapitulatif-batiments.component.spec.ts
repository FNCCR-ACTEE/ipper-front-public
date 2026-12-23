import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { computed, signal } from '@angular/core';

import type { Usage } from '@shared/tools/usages.utils';
import type { Parcelle } from '@domains/sites/site-creation.models';
import { AuthenticationStore } from '@domains/authentication/authentication.store';
import { OpStore } from '@domains/op/op.store';
import { BUILDINGS_COLORS } from '@domains/sites/site-creation.models';
import { SiteFormSchema } from '@domains/sites/site-creation.schema';
import {
  BatimentFormSchema,
  INITIAL_BATIMENT_MODEL,
} from '@domains/batiment/batiment.schema';
import { RecapitulatifBatimentsComponent } from './recapitulatif-batiments.component';
import { CreateSiteStore } from '../../create-site.store';
import { CreateSiteFacade } from '../../create-site.facade';
import { CreateSiteFormService } from '../../create-site.form';
import { SiteGeometriesService } from '../../services/site-geometries.service';

function fakeParcelle(id: string): Parcelle {
  return {
    id,
    referenceCadastrale: id,
    geom: { type: 'MultiPolygon', coordinates: [] },
    adresseBan: [],
  };
}

describe('RecapitulatifBatimentsComponent', () => {
  let component: RecapitulatifBatimentsComponent;
  let fixture: ComponentFixture<RecapitulatifBatimentsComponent>;
  let facade: CreateSiteFacade;
  let formService: CreateSiteFormService;
  let store: InstanceType<typeof CreateSiteStore>;
  let batId1: string;
  let batId2: string;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RecapitulatifBatimentsComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: AuthenticationStore,
          useValue: { connectedUserId: signal(null) },
        },
        {
          provide: OpStore,
          useValue: {
            selectedOpId: computed(() => null as string | null),
            selectedOpData: computed(() => null),
          },
        },
        CreateSiteStore,
        CreateSiteFacade,
        CreateSiteFormService,
        SiteFormSchema,
        BatimentFormSchema,
        SiteGeometriesService,
      ],
    }).compileComponents();

    facade = TestBed.inject(CreateSiteFacade);
    formService = TestBed.inject(CreateSiteFormService);
    store = TestBed.inject(CreateSiteStore);

    // Setup test data
    formService.form.nom().value.set('Site de test');
    formService.form.usagePrincipal().value.set('logement_habitation' as Usage);
    formService.form.adressePrincipale().value.set({
      source: 'suggeree',
      valeur: 'ban-site',
    });
    store.addParcelle(fakeParcelle('ABC123'));
    store.addParcelle(fakeParcelle('DEF456'));
    batId1 = 'bat-1';
    batId2 = 'bat-2';
    formService.setBatiments([
      {
        ...INITIAL_BATIMENT_MODEL,
        id: batId1,
        nom: 'Bâtiment 1',
        adressePrincipale: { source: 'suggeree', valeur: 'ban-1' },
      },
      {
        ...INITIAL_BATIMENT_MODEL,
        id: batId2,
        nom: 'Bâtiment 2',
        adressePrincipale: { source: 'manuelle', valeur: '12 rue des Lilas' },
      },
    ]);

    fixture = TestBed.createComponent(RecapitulatifBatimentsComponent);
    component = fixture.componentInstance;
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  describe('formValues', () => {
    it('should expose formValues from CreateSiteFacade', () => {
      const formValues = component.formValues();
      expect(formValues).toBeDefined();
      expect(formValues?.batiments).toBeDefined();
    });
  });

  describe('siteAdresse', () => {
    it('should return formatted site address signal', () => {
      // siteAdresse is a signal - verify it's callable and returns a value
      const adresseSignal = component.siteAdresse;
      expect(typeof adresseSignal).toBe('function');
      const adresseValue = adresseSignal();
      expect(adresseValue).toBeDefined();
    });
  });

  describe('buildingAdresses', () => {
    it('should return addresses for all buildings', () => {
      const addresses = component.buildingAdresses();
      expect(Array.isArray(addresses)).toBe(true);
      expect(addresses?.length).toBe(2);
    });
  });

  describe('buildingColors', () => {
    it('should expose a distinct color per bâtiment from the form', () => {
      const colors = facade.buildingColors();
      expect(colors.get(batId1)).toBe(BUILDINGS_COLORS[0]);
      expect(colors.get(batId2)).toBe(BUILDINGS_COLORS[1]);
    });
  });

  describe('toggleBatiment', () => {
    it('should select batiment when none is selected', () => {
      facade.clearSelectedBatiment();
      component.toggleBatiment(batId1);
      expect(facade.selectedBatiment()).toBe(batId1);
    });

    it('should deselect batiment when same batiment is selected', () => {
      facade.setSelectedBatiment(batId1);
      component.toggleBatiment(batId1);
      expect(facade.selectedBatiment()).toBeNull();
    });

    it('should select different batiment when another is selected', () => {
      facade.setSelectedBatiment(batId1);
      component.toggleBatiment(batId2);
      expect(facade.selectedBatiment()).toBe(batId2);
    });
  });
});
