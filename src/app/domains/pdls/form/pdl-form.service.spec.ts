import type { Mock } from 'vitest';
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
import { TypeEnergie } from '@domains/pdls/models/pdl-type-energie.model';
import { TYPE_DISTRIBUTION } from '@domains/pdls/models/pdl-type-distribution.model';
import { PdlsStore } from '@domains/pdls/pdls.store';
import { SiteStore } from '@domains/sites/sites.store';

import { EMPTY_PDL_FORM_MODEL } from './pdl-form.model';
import { PdlSignalFormService } from './pdl-form.service';

describe('PdlSignalFormService', () => {
  let service: PdlSignalFormService;
  let mockSetSelectedSiteIdList: Mock;
  let mockSelectedSiteIdList: ReturnType<typeof signal<string[]>>;
  let mockEntityMap: ReturnType<
    typeof signal<
      Record<
        string,
        {
          nom: string | null;
        }
      >
    >
  >;
  let mockBatimentsEntityMap: ReturnType<
    typeof signal<
      Record<
        string,
        {
          batiments: {
            id: string;
            nom: string | null;
          }[];
        }
      >
    >
  >;
  let mockTypeEnergiesValue: ReturnType<typeof signal<TypeEnergie[]>>;
  let mockSelectedOpId: ReturnType<typeof signal<string | null>>;
  let mockSearchBanAdresses: Mock;

  const mockPdl: PointDeLivraison = {
    id: 'pdl-1',
    opId: 'op-1',
    typeEnergie: 'electricite',
    customIdentifier: 'CUSTOM-1',
    lastDataUpdate: null,
    position: { coordinates: [2.3522, 48.8566], type: 'Point' },
    description: 'Test description',
    estCommunicant: true,
    distributeur: null,
    unit: 'kwh',
    pdlIdentifier: '12345678901',
    marqueModele: 'Marque X',
    dateMiseEnService: '2024-01-15',
    volumeDeStockage: null,
    mandatStatus: MANDATE_TYPE.PENDING,
    typeRattachement: 'sites_batiments',
    armoire: null,
    descriptionEquipements: 'Desc équipements',
    contrat: {
      identifiant: 'CONTRAT-1',
      fournisseur: 'EDF',
      dateDebut: '2024-01-01',
      dateFin: '2025-01-01',
      puissanceSouscrite: 100,
      tarif: 'C5',
      optionTarifaire: 'Base',
      prestataireReseau: null,
      sousStationAssociee: null,
      consommationAnnuelleReference: null,
      profilConsommation: null,
    },
    distribution: {
      items: [
        {
          siteId: 'site-1',
          siteName: 'Site A',
          percentage: 60,
          batiments: [
            { batimentId: 'bat-1', batimentName: 'Bâtiment 1', percentage: null },
          ],
        },
      ],
    },
  };

  beforeEach(() => {
    mockSetSelectedSiteIdList = vi.fn();
    mockSelectedSiteIdList = signal([]);
    mockEntityMap = signal({});
    mockBatimentsEntityMap = signal({});
    mockTypeEnergiesValue = signal([]);
    mockSelectedOpId = signal<string | null>('op-1');
    mockSearchBanAdresses = vi.fn().mockResolvedValue([]);

    TestBed.configureTestingModule({
      providers: [
        PdlSignalFormService,
        { provide: OpStore, useValue: { selectedOpId: mockSelectedOpId } },
        { provide: SiteStore, useValue: { entityMap: mockEntityMap } },
        {
          provide: BatimentStore,
          useValue: {
            batimentsEntityMap: mockBatimentsEntityMap,
          },
        },
        {
          provide: PdlsStore,
          useValue: {
            typeEnergiesValue: mockTypeEnergiesValue,
            setSelectedSiteIdList: mockSetSelectedSiteIdList,
            selectedSiteIdList: mockSelectedSiteIdList,
          },
        },
        {
          provide: AdressesStore,
          useValue: { searchBanAdresses: mockSearchBanAdresses },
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

  describe('initialisation', () => {
    it('should be created', () => {
      expect(service).toBeTruthy();
    });

    it('should initialize model with EMPTY_PDL_FORM_MODEL', () => {
      expect(service.model()).toEqual(EMPTY_PDL_FORM_MODEL);
    });

    it('should initialize repartitionType to site', () => {
      expect(service.repartitionType()).toBe('site');
    });
  });

  describe('setReadOnly', () => {
    it('should make the form readonly when set to true', () => {
      service.setReadOnly(true);
      expect(service.form.pdlIdentifier().readonly()).toBe(true);
    });

    it('should make the form editable again when set to false', () => {
      service.setReadOnly(true);
      service.setReadOnly(false);
      expect(service.form.pdlIdentifier().readonly()).toBe(false);
    });
  });

  describe('switchRepartitionType', () => {
    it('should change repartitionType to batiment', () => {
      service.switchRepartitionType('batiment');
      expect(service.repartitionType()).toBe('batiment');
    });

    it('should change repartitionType back to site', () => {
      service.switchRepartitionType('batiment');
      service.switchRepartitionType('site');
      expect(service.repartitionType()).toBe('site');
    });
  });

  describe('hydrate', () => {
    beforeEach(() => {
      service.hydrate(mockPdl);
    });

    it('should call setSelectedSiteIdList with site ids from distribution', () => {
      expect(mockSetSelectedSiteIdList).toHaveBeenCalledWith(['site-1']);
    });

    it('should set typeEnergie', () => {
      expect(service.model().typeEnergie).toBe('electricite');
    });

    it('should set pdlIdentifier', () => {
      expect(service.model().pdlIdentifier).toBe('12345678901');
    });

    it('should set communicant', () => {
      expect(service.model().estCommunicant).toBe(true);
    });

    it('should set customIdentifier', () => {
      expect(service.model().customIdentifier).toBe('CUSTOM-1');
    });

    it('should set unit', () => {
      expect(service.model().unit).toBe('kwh');
    });

    it('should set marqueModele', () => {
      expect(service.model().marqueModele).toBe('Marque X');
    });

    it('should set descriptionEquipements', () => {
      expect(service.model().descriptionEquipements).toBe('Desc équipements');
    });

    it('should parse dateMiseEnService string to a Date instance', () => {
      expect(service.model().dateMiseEnService).toBeInstanceOf(Date);
    });

    it('should set null dateMiseEnService when pdl has none', () => {
      service.hydrate({ ...mockPdl, dateMiseEnService: null });
      expect(service.model().dateMiseEnService).toBeNull();
    });

    it('should parse contrat.dateDebut to a Date instance', () => {
      expect(service.model().contrat.dateDebut).toBeInstanceOf(Date);
    });

    it('should parse contrat.dateFin to a Date instance', () => {
      expect(service.model().contrat.dateFin).toBeInstanceOf(Date);
    });

    it('should set null contrat dates when pdl has none', () => {
      service.hydrate({
        ...mockPdl,
        contrat: { ...mockPdl.contrat, dateDebut: null, dateFin: null },
      });
      expect(service.model().contrat.dateDebut).toBeNull();
      expect(service.model().contrat.dateFin).toBeNull();
    });

    it('should set contrat identifiant and fournisseur', () => {
      expect(service.model().contrat.identifiant).toBe('CONTRAT-1');
      expect(service.model().contrat.fournisseur).toBe('EDF');
    });

    it('should convert puissanceSouscrite number to string', () => {
      expect(service.model().contrat.puissanceSouscrite).toBe('100');
    });

    it('should display the [longitude, latitude] position as "latitude, longitude"', () => {
      expect(service.model().position).toBe('48.8566, 2.3522');
    });

    it('should set empty string position when pdl has none', () => {
      service.hydrate({ ...mockPdl, position: null });
      expect(service.model().position).toBe('');
    });

    it('should map distribution items with percentage as string', () => {
      const items = service.model().distribution.items;
      expect(items).toHaveLength(1);
      expect(items[0].siteId).toBe('site-1');
      expect(items[0].siteName).toBe('Site A');
      expect(items[0].percentage).toBe('60');
    });

    it('should set empty string for null/missing percentage in distribution items', () => {
      service.hydrate({
        ...mockPdl,
        distribution: {
          items: [
            {
              siteId: 'site-1',
              siteName: 'Site A',
              percentage: null,
              batiments: [],
            },
          ],
        },
      });
      expect(service.model().distribution.items[0].percentage).toBe('');
    });

    it('should call setSelectedSiteIdList with empty array when distribution has no items', () => {
      mockSetSelectedSiteIdList.mockClear();
      service.hydrate({ ...mockPdl, distribution: { items: [] } });
      expect(mockSetSelectedSiteIdList).toHaveBeenCalledWith([]);
    });

    it('should populate batiments from BatimentStore when API returns none (site repartition)', () => {
      mockBatimentsEntityMap.set({
        'site-1': {
          batiments: [
            { id: 'bat-1', nom: 'Bâtiment A' },
            { id: 'bat-2', nom: 'Bâtiment B' },
          ],
        },
      });
      service.hydrate({
        ...mockPdl,
        distribution: {
          items: [
            {
              siteId: 'site-1',
              siteName: 'Site A',
              percentage: 100,
              batiments: [],
            },
          ],
        },
      });
      expect(service.model().distribution.items[0].batiments).toEqual([
        { batimentId: 'bat-1', batimentName: 'Bâtiment A', percentage: '' },
        { batimentId: 'bat-2', batimentName: 'Bâtiment B', percentage: '' },
      ]);
    });

    it('should set repartitionType to site when a site percentage is defined', () => {
      service.hydrate({
        ...mockPdl,
        distribution: {
          items: [
            {
              siteId: 'site-1',
              siteName: 'Site A',
              percentage: 100,
              batiments: [],
            },
          ],
        },
      });
      expect(service.repartitionType()).toBe('site');
    });

    it('should set repartitionType to site when the site percentage is defined even if batiments are populated at 0%', () => {
      service.hydrate({
        ...mockPdl,
        distribution: {
          items: [
            {
              siteId: 'site-1',
              siteName: 'Site A',
              percentage: 50,
              batiments: [
                { batimentId: 'bat-1', batimentName: 'Bâtiment A', percentage: 0 },
                { batimentId: 'bat-2', batimentName: 'Bâtiment B', percentage: 0 },
              ],
            },
          ],
        },
      });
      expect(service.repartitionType()).toBe('site');
    });

    it('should set repartitionType to batiment when all site percentages are null', () => {
      service.hydrate({
        ...mockPdl,
        distribution: {
          items: [
            {
              siteId: 'site-1',
              siteName: 'Site A',
              percentage: null,
              batiments: [
                { batimentId: 'bat-1', batimentName: 'Bâtiment A', percentage: 60 },
                { batimentId: 'bat-2', batimentName: 'Bâtiment B', percentage: 40 },
              ],
            },
          ],
        },
      });
      expect(service.repartitionType()).toBe('batiment');
    });
  });

  describe('hydrate – rattachement', () => {
    it('should keep a sites and buildings PDL with an empty armoire', () => {
      service.hydrate(mockPdl);

      expect(service.model().typeRattachement).toBe('sites_batiments');
      expect(service.model().armoire).toEqual({ nom: '', adresse: null });
    });

    it('should hydrate the armoire of a public lighting PDL', () => {
      const adresse = {
        cleInteropBan: '49328_1234_00023',
        numero: 23,
        rep: null,
        nomVoie: 'Rue d’Orléans',
        codePostal: '49400',
        codeInsee: '49328',
        nomCommune: 'Saumur',
        position: null,
      };
      service.hydrate({
        ...mockPdl,
        typeRattachement: 'armoire_eclairage',
        armoire: { id: 'armoire-1', nom: null, adressePrincipale: adresse },
        distribution: { items: [] },
      });

      expect(service.model().typeRattachement).toBe('armoire_eclairage');
      expect(service.model().armoire).toEqual({ nom: '', adresse });
    });
  });

  describe('setTypeRattachement', () => {
    it('should start without rattachement', () => {
      expect(service.model().typeRattachement).toBeNull();
    });

    it('should set the chosen rattachement', () => {
      service.setTypeRattachement('armoire_eclairage');

      expect(service.model().typeRattachement).toBe('armoire_eclairage');
    });

    it('should forget the rattachement when the energy changes', () => {
      service.setTypeRattachement('armoire_eclairage');

      service.setTypeEnergie('gaz_naturel');

      expect(service.model().typeRattachement).toBeNull();
    });
  });

  describe('armoireAdresseSuggestions', () => {
    it('should expose no suggestion before any search', () => {
      expect(service.armoireAdresseSuggestions()).toEqual([]);
      expect(mockSearchBanAdresses).not.toHaveBeenCalled();
    });
  });

  describe('setTypeEnergie', () => {
    it('should update typeEnergie in the model', () => {
      service.setTypeEnergie('gaz_naturel');
      expect(service.model().typeEnergie).toBe('gaz_naturel');
    });

    it('should reset pdlIdentifier to an empty string', () => {
      service.model.update((m) => ({ ...m, pdlIdentifier: 'OLD_IDENTIFIER' }));
      service.setTypeEnergie('gaz_naturel');
      expect(service.model().pdlIdentifier).toBe('');
    });

    it('should reset communicant to true', () => {
      service.model.update((m) => ({ ...m, estCommunicant: false }));
      service.setTypeEnergie('gaz_naturel');
      expect(service.model().estCommunicant).toBe(true);
    });

    it('should preselect the catalog default unit for gaz réseau', () => {
      mockTypeEnergiesValue.set([
        {
          id: '1',
          code: 'gaz_naturel',
          label: 'Gaz naturel',
          defaultUnit: 'kwh',
        } as TypeEnergie,
      ]);
      service.setTypeEnergie('gaz_naturel');
      expect(service.model().unit).toBe('kwh');
    });

    it('should set unit to the defaultUnit from typeEnergieInfo', () => {
      mockTypeEnergiesValue.set([
        { id: '1', code: 'pellets', label: 'Pellets', defaultUnit: 'kg' } as TypeEnergie,
      ]);
      service.setTypeEnergie('pellets');
      expect(service.model().unit).toBe('kg');
    });

    it('should set unit to null when typeEnergieInfo has no defaultUnit', () => {
      mockTypeEnergiesValue.set([
        {
          id: '1',
          code: 'electricite',
          label: 'Electricité',
          defaultUnit: null,
        } as TypeEnergie,
      ]);
      service.setTypeEnergie('electricite');
      expect(service.model().unit).toBeNull();
    });

    it('should set unit to null when typeEnergie is not found in store', () => {
      service.setTypeEnergie('electricite');
      expect(service.model().unit).toBeNull();
    });

    it('should reset auto-filled and manually entered fields while preserving distribution', () => {
      service.model.update((m) => ({
        ...m,
        marqueModele: 'Old Marque',
        description: 'Old description',
        customIdentifier: 'CUSTOM-OLD',
        volumeDeStockage: '42',
        descriptionEquipements: 'Old equipements',
        contrat: {
          ...m.contrat,
          puissanceSouscrite: '100',
          tarif: 'C5',
          identifiant: 'CONTRAT-OLD',
        },
        distribution: {
          items: [
            {
              siteId: 'site-1',
              siteName: 'Site A',
              percentage: '50',
              batiments: [],
            },
          ],
        },
      }));

      service.setTypeEnergie('gaz_naturel');

      expect(service.model().marqueModele).toBe(EMPTY_PDL_FORM_MODEL.marqueModele);
      expect(service.model().description).toBe(EMPTY_PDL_FORM_MODEL.description);
      expect(service.model().customIdentifier).toBe(
        EMPTY_PDL_FORM_MODEL.customIdentifier,
      );
      expect(service.model().volumeDeStockage).toBe(
        EMPTY_PDL_FORM_MODEL.volumeDeStockage,
      );
      expect(service.model().descriptionEquipements).toBe(
        EMPTY_PDL_FORM_MODEL.descriptionEquipements,
      );
      expect(service.model().contrat.puissanceSouscrite).toBe(
        EMPTY_PDL_FORM_MODEL.contrat.puissanceSouscrite,
      );
      expect(service.model().contrat.tarif).toBe(EMPTY_PDL_FORM_MODEL.contrat.tarif);
      expect(service.model().contrat.identifiant).toBe(
        EMPTY_PDL_FORM_MODEL.contrat.identifiant,
      );
      expect(service.model().distribution.items).toHaveLength(1);
      expect(service.model().distribution.items[0].siteId).toBe('site-1');
      expect(service.model().distribution.items[0].percentage).toBe('50');
    });
  });

  describe('prefillSingleSiteDistribution', () => {
    const siteItem = (siteId: string, percentage = '', batimentPercentage = '') => ({
      siteId,
      siteName: siteId,
      percentage,
      batiments: [
        {
          batimentId: `${siteId}-bat`,
          batimentName: 'Bât',
          percentage: batimentPercentage,
        },
      ],
    });

    const setItems = (items: ReturnType<typeof siteItem>[]) =>
      service.model.update((m) => ({ ...m, distribution: { items } }));

    it('should set 100 % on the only site when its percentage is empty', () => {
      setItems([siteItem('site-1')]);
      service.prefillSingleSiteDistribution();
      expect(service.model().distribution.items[0].percentage).toBe('100');
      expect(service.totalPercentage()).toBe(100);
    });

    it('should keep a percentage already entered', () => {
      setItems([siteItem('site-1', '60')]);
      service.prefillSingleSiteDistribution();
      expect(service.model().distribution.items[0].percentage).toBe('60');
    });

    it('should not prefill when several sites are selected', () => {
      setItems([siteItem('site-1'), siteItem('site-2')]);
      service.prefillSingleSiteDistribution();
      expect(service.model().distribution.items.map((i) => i.percentage)).toEqual([
        '',
        '',
      ]);
    });

    it('should not prefill in batiment repartition mode', () => {
      setItems([siteItem('site-1')]);
      service.switchRepartitionType('batiment');
      service.prefillSingleSiteDistribution();
      expect(service.model().distribution.items[0].percentage).toBe('');
    });

    it('should not prefill when a batiment repartition is already entered', () => {
      setItems([siteItem('site-1', '', '40')]);
      service.prefillSingleSiteDistribution();
      expect(service.model().distribution.items[0].percentage).toBe('');
    });
  });

  describe('addSiteToDistribution', () => {
    beforeEach(() => {
      mockEntityMap.set({ 'site-2': { nom: 'Site B' } });
      mockBatimentsEntityMap.set({
        'site-2': {
          batiments: [
            { id: 'bat-1', nom: 'Bâtiment A' },
            { id: 'bat-2', nom: 'Bâtiment B' },
          ],
        },
      });
    });

    it('should add a new site distribution item', () => {
      service.addSiteToDistribution('site-2');
      expect(service.model().distribution.items).toHaveLength(1);
    });

    it('should populate siteId and siteName from the store', () => {
      service.addSiteToDistribution('site-2');
      const item = service.model().distribution.items[0];
      expect(item.siteId).toBe('site-2');
      expect(item.siteName).toBe('Site B');
    });

    it('should initialize percentage as empty string', () => {
      service.addSiteToDistribution('site-2');
      expect(service.model().distribution.items[0].percentage).toBe('');
    });

    it('should populate batiments with empty percentages', () => {
      service.addSiteToDistribution('site-2');
      const batiments = service.model().distribution.items[0].batiments;
      expect(batiments).toHaveLength(2);
      expect(batiments[0]).toEqual({
        batimentId: 'bat-1',
        batimentName: 'Bâtiment A',
        percentage: '',
      });
      expect(batiments[1]).toEqual({
        batimentId: 'bat-2',
        batimentName: 'Bâtiment B',
        percentage: '',
      });
    });

    it('should add the siteId to the pdlsStore selectedSiteIdList', () => {
      mockSelectedSiteIdList.set(['site-1']);
      service.addSiteToDistribution('site-2');
      expect(mockSetSelectedSiteIdList).toHaveBeenCalledWith(['site-1', 'site-2']);
    });

    it('should use empty string for siteName when entityMap has no entry', () => {
      mockEntityMap.set({});
      service.addSiteToDistribution('unknown-site');
      expect(service.model().distribution.items[0].siteName).toBe('');
    });

    it('should set empty batiments when site has none in batimentsEntityMap', () => {
      mockBatimentsEntityMap.set({});
      service.addSiteToDistribution('site-2');
      expect(service.model().distribution.items[0].batiments).toEqual([]);
    });

    it('should use empty string for batimentName when nom is null', () => {
      mockBatimentsEntityMap.set({
        'site-2': { batiments: [{ id: 'bat-1', nom: null }] },
      });
      service.addSiteToDistribution('site-2');
      expect(service.model().distribution.items[0].batiments[0].batimentName).toBe('');
    });
  });

  describe('removeSiteFromDistribution', () => {
    beforeEach(() => {
      service.model.update((m) => ({
        ...m,
        distribution: {
          items: [
            { siteId: 'site-1', siteName: 'Site A', percentage: '50', batiments: [] },
            { siteId: 'site-2', siteName: 'Site B', percentage: '50', batiments: [] },
          ],
        },
      }));
      mockSelectedSiteIdList.set(['site-1', 'site-2']);
    });

    it('should remove the item with the given siteId', () => {
      service.removeSiteFromDistribution('site-1');
      expect(service.model().distribution.items).toHaveLength(1);
      expect(service.model().distribution.items[0].siteId).toBe('site-2');
    });

    it('should update the pdlsStore selectedSiteIdList', () => {
      service.removeSiteFromDistribution('site-1');
      expect(mockSetSelectedSiteIdList).toHaveBeenCalledWith(['site-2']);
    });

    it('should do nothing when siteId is not in distribution', () => {
      service.removeSiteFromDistribution('site-99');
      expect(service.model().distribution.items).toHaveLength(2);
    });
  });

  describe('updateBatimentPercentage', () => {
    beforeEach(() => {
      service.model.update((m) => ({
        ...m,
        distribution: {
          items: [
            {
              siteId: 'site-1',
              siteName: 'Site A',
              percentage: '',
              batiments: [
                { batimentId: 'bat-1', batimentName: 'Bat A', percentage: '' },
                { batimentId: 'bat-2', batimentName: 'Bat B', percentage: '' },
              ],
            },
          ],
        },
      }));
    });

    it('should update the percentage of the matching batiment', () => {
      service.updateBatimentPercentage('bat-1', '40');
      expect(service.model().distribution.items[0].batiments[0].percentage).toBe('40');
    });

    it('should not affect other batiments', () => {
      service.updateBatimentPercentage('bat-1', '40');
      expect(service.model().distribution.items[0].batiments[1].percentage).toBe('');
    });

    it('should work across multiple sites', () => {
      service.model.update((m) => ({
        ...m,
        distribution: {
          items: [
            ...m.distribution.items,
            {
              siteId: 'site-2',
              siteName: 'Site B',
              percentage: '',
              batiments: [{ batimentId: 'bat-3', batimentName: 'Bat C', percentage: '' }],
            },
          ],
        },
      }));
      service.updateBatimentPercentage('bat-3', '25');
      expect(service.model().distribution.items[1].batiments[0].percentage).toBe('25');
      expect(service.model().distribution.items[0].batiments[0].percentage).toBe('');
    });
  });

  describe('reset', () => {
    beforeEach(() => {
      service.hydrate(mockPdl);
    });

    it('should reset the model to EMPTY_PDL_FORM_MODEL when fromSite is false', () => {
      service.reset(false);
      expect(service.model()).toEqual(EMPTY_PDL_FORM_MODEL);
    });

    it('should call setSelectedSiteIdList([]) when fromSite is false', () => {
      mockSetSelectedSiteIdList.mockClear();
      service.reset(false);
      expect(mockSetSelectedSiteIdList).toHaveBeenCalledWith([]);
    });

    it('should NOT call setSelectedSiteIdList when fromSite is true', () => {
      mockSelectedSiteIdList.set(['site-1']);
      mockSetSelectedSiteIdList.mockClear();
      service.reset(true);
      expect(mockSetSelectedSiteIdList).not.toHaveBeenCalled();
    });

    it('should reset to EMPTY_PDL_FORM_MODEL when fromSite is true and selectedSiteIdList is empty', () => {
      mockSelectedSiteIdList.set([]);
      service.reset(true);
      expect(service.model()).toEqual(EMPTY_PDL_FORM_MODEL);
    });

    it('should preserve distribution items from selectedSiteIdList when fromSite is true', () => {
      mockSelectedSiteIdList.set(['site-1']);
      service.reset(true);
      expect(service.model().distribution.items).toHaveLength(1);
      expect(service.model().distribution.items[0].siteId).toBe('site-1');
    });

    it('should reset typeEnergie and pdlIdentifier when fromSite is true', () => {
      mockSelectedSiteIdList.set(['site-1']);
      service.reset(true);
      expect(service.model().typeEnergie).toBe('');
      expect(service.model().pdlIdentifier).toBe('');
    });

    it('should build distribution items using site names from entityMap', () => {
      mockEntityMap.set({ 'site-1': { nom: 'Site A' } });
      mockSelectedSiteIdList.set(['site-1']);
      service.reset(true);
      expect(service.model().distribution.items[0].siteName).toBe('Site A');
    });
  });

  describe('prefillFromVerification', () => {
    it('should set pdlIdentifier from the value when called without data', () => {
      service.prefillFromVerification('PDL123');
      expect(service.model().pdlIdentifier).toBe('PDL123');
    });

    it('should leave other prefilled fields untouched when called without data', () => {
      service.model.update((m) => ({
        ...m,
        estCommunicant: false,
        marqueModele: 'PRESET_MODEL',
      }));
      service.prefillFromVerification('PDL123');
      expect(service.model().estCommunicant).toBe(false);
      expect(service.model().marqueModele).toBe('PRESET_MODEL');
    });

    it('should set pdlIdentifier and data-derived fields when called with data', () => {
      service.prefillFromVerification('PDL123', {
        estCommunicant: true,
        marqueModele: 'Linky',
        description: 'Compteur communicant',
        puissanceSouscrite: 36,
        tarif: 'C5',
        adresseInstallation: {
          escalierEtageAppartement: '',
          batiment: '',
          numeroEtNomVoie: '1 rue de la Paix',
          lieuDit: '',
          codePostal: '75000',
          commune: 'Paris',
        },
      });
      expect(service.model().pdlIdentifier).toBe('PDL123');
      expect(service.model().estCommunicant).toBe(true);
      expect(service.model().marqueModele).toBe('Linky');
      expect(service.model().description).toBe('Compteur communicant');
      expect(service.model().contrat.puissanceSouscrite).toBe('36');
      expect(service.model().contrat.tarif).toBe('C5');
    });
  });

  describe('clearPrefilledFields', () => {
    beforeEach(() => {
      service.prefillFromVerification('PDL123', {
        estCommunicant: true,
        marqueModele: 'Linky',
        description: 'desc',
        puissanceSouscrite: 36,
        tarif: 'C5',
        adresseInstallation: {
          escalierEtageAppartement: '',
          batiment: '',
          numeroEtNomVoie: '',
          lieuDit: '',
          codePostal: '',
          commune: '',
        },
      });
    });

    it('should reset pdlIdentifier', () => {
      service.clearPrefilledFields();
      expect(service.model().pdlIdentifier).toBe('');
    });

    it('should reset communicant, marqueModele, description', () => {
      service.clearPrefilledFields();
      expect(service.model().estCommunicant).toBe(EMPTY_PDL_FORM_MODEL.estCommunicant);
      expect(service.model().marqueModele).toBe(EMPTY_PDL_FORM_MODEL.marqueModele);
      expect(service.model().description).toBe(EMPTY_PDL_FORM_MODEL.description);
    });

    it('should reset contrat puissanceSouscrite and tarif', () => {
      service.clearPrefilledFields();
      expect(service.model().contrat.puissanceSouscrite).toBe(
        EMPTY_PDL_FORM_MODEL.contrat.puissanceSouscrite,
      );
      expect(service.model().contrat.tarif).toBe(EMPTY_PDL_FORM_MODEL.contrat.tarif);
    });
  });

  describe('getPayload', () => {
    it('should return the opId from the store', () => {
      const payload = service.getPayload();
      expect(payload.opId).toBe('op-1');
    });

    it('should return an empty string as id', () => {
      const payload = service.getPayload();
      expect(payload.id).toBe('');
    });

    it('should send the "latitude, longitude" input as [longitude, latitude] coordinates', () => {
      service.model.update((m) => ({ ...m, position: '48.8566, 2.3522' }));
      const payload = service.getPayload();
      expect(payload.position).toEqual({ coordinates: [2.3522, 48.8566], type: 'Point' });
    });

    it('should return null position when model position is empty', () => {
      const payload = service.getPayload();
      expect(payload.position).toBeNull();
    });

    it('should format contrat.dateDebut to ISO date string', () => {
      service.model.update((m) => ({
        ...m,
        contrat: { ...m.contrat, dateDebut: new Date(2024, 0, 15) },
      }));
      const payload = service.getPayload();
      expect(payload.contrat?.dateDebut).toBe('2024-01-15');
    });

    it('should format contrat.dateFin to ISO date string', () => {
      service.model.update((m) => ({
        ...m,
        contrat: { ...m.contrat, dateFin: new Date(2025, 11, 31) },
      }));
      const payload = service.getPayload();
      expect(payload.contrat?.dateFin).toBe('2025-12-31');
    });

    it('should format dateMiseEnService to ISO date string', () => {
      service.model.update((m) => ({ ...m, dateMiseEnService: new Date(2023, 5, 1) }));
      const payload = service.getPayload();
      expect(payload.dateMiseEnService).toBe('2023-06-01');
    });

    it('should return null for null contrat dates', () => {
      const payload = service.getPayload();
      expect(payload.contrat?.dateDebut).toBeNull();
      expect(payload.contrat?.dateFin).toBeNull();
    });

    it('should return null for null dateMiseEnService', () => {
      const payload = service.getPayload();
      expect(payload.dateMiseEnService).toBeNull();
    });

    it('should set mandatStatus to PENDING when communicant is true', () => {
      service.model.update((m) => ({ ...m, estCommunicant: true }));
      const payload = service.getPayload();
      expect(payload.mandatStatus).toBe(MANDATE_TYPE.PENDING);
    });

    it('should set mandatStatus to NOT_APPLICABLE when communicant is false', () => {
      service.model.update((m) => ({ ...m, estCommunicant: false }));
      const payload = service.getPayload();
      expect(payload.mandatStatus).toBe(MANDATE_TYPE.NOT_APPLICABLE);
    });

    it('should fallback to empty string for unit when unit is null', () => {
      service.model.update((m) => ({ ...m, unit: null }));
      const payload = service.getPayload();
      expect(payload.unit).toBe('');
    });

    it('should convert puissanceSouscrite string to number', () => {
      service.model.update((m) => ({
        ...m,
        contrat: { ...m.contrat, puissanceSouscrite: '36' },
      }));
      const payload = service.getPayload();
      expect(payload.contrat?.puissanceSouscrite).toBe(36);
    });

    it('should return null for empty puissanceSouscrite', () => {
      const payload = service.getPayload();
      expect(payload.contrat?.puissanceSouscrite).toBeNull();
    });

    it('should convert volumeDeStockage string to number', () => {
      service.model.update((m) => ({ ...m, volumeDeStockage: '500' }));
      const payload = service.getPayload();
      expect(payload.volumeDeStockage).toBe(500);
    });

    it('should return null for empty volumeDeStockage', () => {
      const payload = service.getPayload();
      expect(payload.volumeDeStockage).toBeNull();
    });

    it('should return site distribution items with percentage as number when repartitionType is site', () => {
      service.model.update((m) => ({
        ...m,
        distribution: {
          items: [
            { siteId: 'site-1', siteName: 'Site A', percentage: '50', batiments: [] },
          ],
        },
      }));
      const payload = service.getPayload();
      expect(payload.distribution.items[0].percentage).toBe(50);
    });

    it('should set null site percentage when repartitionType is batiment', () => {
      service.switchRepartitionType('batiment');
      service.model.update((m) => ({
        ...m,
        distribution: {
          items: [
            { siteId: 'site-1', siteName: 'Site A', percentage: '50', batiments: [] },
          ],
        },
      }));
      const payload = service.getPayload();
      expect(payload.distribution.items[0].percentage).toBeNull();
    });

    it('should return batiment percentages as numbers when repartitionType is batiment', () => {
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
              ],
            },
          ],
        },
      }));
      const payload = service.getPayload();
      expect(payload.distribution.items[0].batiments[0].percentage).toBe(30);
    });

    it('should return empty batiments when repartitionType is site', () => {
      service.model.update((m) => ({
        ...m,
        distribution: {
          items: [
            {
              siteId: 'site-1',
              siteName: 'Site A',
              percentage: '50',
              batiments: [
                { batimentId: 'bat-1', batimentName: 'Bat A', percentage: '30' },
              ],
            },
          ],
        },
      }));
      const payload = service.getPayload();
      expect(payload.distribution.items[0].batiments).toEqual([]);
    });

    describe('typeRattachement', () => {
      const siteDistribution = {
        items: [
          { siteId: 'site-1', siteName: 'Site A', percentage: '100', batiments: [] },
        ],
      };

      it('should send a sites and buildings PDL when no rattachement was chosen', () => {
        service.model.update((m) => ({ ...m, typeEnergie: 'gaz_naturel' }));

        expect(service.getPayload().typeRattachement).toBe('sites_batiments');
      });

      it('should send a sites and buildings PDL with its distribution and no armoire', () => {
        service.model.update((m) => ({
          ...m,
          typeEnergie: 'electricite',
          distribution: siteDistribution,
          armoire: { nom: 'Ignorée', adresse: null },
        }));

        const payload = service.getPayload();

        expect(payload.typeRattachement).toBe('sites_batiments');
        expect(payload.armoire).toBeNull();
        expect(payload.distribution.items).toHaveLength(1);
      });

      it('should send a public lighting PDL without distribution nor armoire when both fields are empty', () => {
        service.model.update((m) => ({
          ...m,
          typeEnergie: 'electricite',
          typeRattachement: 'armoire_eclairage',
          distribution: siteDistribution,
        }));

        const payload = service.getPayload();

        expect(payload.typeRattachement).toBe('armoire_eclairage');
        expect(payload.distribution).toEqual({ items: [] });
        expect(payload.armoire).toBeNull();
      });

      it('should send the armoire of a public lighting PDL', () => {
        service.model.update((m) => ({
          ...m,
          typeEnergie: 'electricite',
          typeRattachement: 'armoire_eclairage',
          armoire: {
            nom: ' Armoire de la plage ',
            adresse: {
              cleInteropBan: '49328_1234_00023',
              numero: 23,
              rep: null,
              nomVoie: 'Rue d’Orléans',
              codePostal: '49400',
              codeInsee: '49328',
              nomCommune: 'Saumur',
              position: null,
            },
          },
        }));

        expect(service.getPayload().armoire).toEqual({
          nom: 'Armoire de la plage',
          adressePrincipale: '49328_1234_00023',
        });
      });
    });

    describe('for a water meter', () => {
      beforeEach(() => {
        mockTypeEnergiesValue.set([
          {
            code: 'eau',
            typeReseau: TYPE_DISTRIBUTION.EAU,
            defaultUnit: 'm3',
          } as TypeEnergie,
        ]);
        service.setTypeEnergie('eau');
      });

      it('sends no contract and keeps the m³ unit', () => {
        const payload = service.getPayload();
        expect(payload.contrat).toBeNull();
        expect(payload.unit).toBe('m3');
      });

      it('sends the water operator when filled', () => {
        service.model.update((m) => ({ ...m, distributeurEau: 'Veolia' }));
        expect(service.getPayload().distributeurEau).toBe('Veolia');
      });

      it('sends a null water operator when left empty', () => {
        expect(service.getPayload().distributeurEau).toBeNull();
      });
    });

    it('sends no water operator for another energy', () => {
      service.model.update((m) => ({ ...m, distributeurEau: 'Veolia' }));
      const payload = service.getPayload();
      expect(payload.distributeurEau).toBeNull();
      expect(payload.contrat).not.toBeNull();
    });
  });

  describe('missedPercentage', () => {
    describe('when repartitionType is site', () => {
      it('should be 0 when distribution has no items', () => {
        expect(service.missedPercentage()).toBe(0);
      });

      it('should be 0 when all sites have a positive percentage', () => {
        service.model.update((m) => ({
          ...m,
          distribution: {
            items: [
              { siteId: 'site-1', siteName: 'Site A', percentage: '50', batiments: [] },
              { siteId: 'site-2', siteName: 'Site B', percentage: '50', batiments: [] },
            ],
          },
        }));
        expect(service.missedPercentage()).toBe(0);
      });

      it('should count sites with empty percentage', () => {
        service.model.update((m) => ({
          ...m,
          distribution: {
            items: [
              { siteId: 'site-1', siteName: 'Site A', percentage: '', batiments: [] },
              { siteId: 'site-2', siteName: 'Site B', percentage: '50', batiments: [] },
            ],
          },
        }));
        expect(service.missedPercentage()).toBe(1);
      });

      it('should count sites with a "0" percentage', () => {
        service.model.update((m) => ({
          ...m,
          distribution: {
            items: [
              { siteId: 'site-1', siteName: 'Site A', percentage: '0', batiments: [] },
              { siteId: 'site-2', siteName: 'Site B', percentage: '50', batiments: [] },
            ],
          },
        }));
        expect(service.missedPercentage()).toBe(1);
      });
    });

    describe('when repartitionType is batiment', () => {
      beforeEach(() => {
        service.switchRepartitionType('batiment');
      });

      it('should be 0 when every site has at least one batiment with a positive percentage', () => {
        service.model.update((m) => ({
          ...m,
          distribution: {
            items: [
              {
                siteId: 'site-1',
                siteName: 'Site A',
                percentage: '',
                batiments: [
                  { batimentId: 'bat-1', batimentName: 'Bat A', percentage: '50' },
                  { batimentId: 'bat-2', batimentName: 'Bat B', percentage: '' },
                ],
              },
            ],
          },
        }));
        expect(service.missedPercentage()).toBe(0);
      });

      it('should count sites where all batiments have empty percentage', () => {
        service.model.update((m) => ({
          ...m,
          distribution: {
            items: [
              {
                siteId: 'site-1',
                siteName: 'Site A',
                percentage: '',
                batiments: [
                  { batimentId: 'bat-1', batimentName: 'Bat A', percentage: '' },
                  { batimentId: 'bat-2', batimentName: 'Bat B', percentage: '' },
                ],
              },
            ],
          },
        }));
        expect(service.missedPercentage()).toBe(1);
      });

      it('should count sites where all batiments have "0" percentage', () => {
        service.model.update((m) => ({
          ...m,
          distribution: {
            items: [
              {
                siteId: 'site-1',
                siteName: 'Site A',
                percentage: '',
                batiments: [
                  { batimentId: 'bat-1', batimentName: 'Bat A', percentage: '0' },
                  { batimentId: 'bat-2', batimentName: 'Bat B', percentage: '0' },
                ],
              },
            ],
          },
        }));
        expect(service.missedPercentage()).toBe(1);
      });

      it('should not count sites with a mix of "0" and positive percentages', () => {
        service.model.update((m) => ({
          ...m,
          distribution: {
            items: [
              {
                siteId: 'site-1',
                siteName: 'Site A',
                percentage: '',
                batiments: [
                  { batimentId: 'bat-1', batimentName: 'Bat A', percentage: '0' },
                  { batimentId: 'bat-2', batimentName: 'Bat B', percentage: '50' },
                ],
              },
            ],
          },
        }));
        expect(service.missedPercentage()).toBe(0);
      });
    });
  });

  describe('typeEnergieInfo', () => {
    it('should return undefined when typeEnergie is empty', () => {
      expect(service.typeEnergieInfo()).toBeUndefined();
    });

    it('should return the matching TypeEnergie from the store', () => {
      const mockTypeEnergie = {
        id: '1',
        code: 'electricite',
        label: 'Electricité',
      } as TypeEnergie;
      mockTypeEnergiesValue.set([mockTypeEnergie]);
      service.model.update((m) => ({ ...m, typeEnergie: 'electricite' }));
      expect(service.typeEnergieInfo()).toEqual(mockTypeEnergie);
    });

    it('should return undefined when typeEnergie is not found in the store', () => {
      mockTypeEnergiesValue.set([
        { id: '1', code: 'pellets', label: 'Pellets' } as TypeEnergie,
      ]);
      service.model.update((m) => ({ ...m, typeEnergie: 'electricite' }));
      expect(service.typeEnergieInfo()).toBeUndefined();
    });
  });

  describe('isCheckingIdentifier', () => {
    it('should be false when no HTTP validation is pending', () => {
      expect(service.isCheckingIdentifier()).toBe(false);
    });
  });
});
