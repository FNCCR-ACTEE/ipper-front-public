import { computed, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { NotificationService } from '@shared/components/notification/notification.service';
import { SiteTableStore } from '@features/site-table/site-table.store';
import type { BatimentListPerSiteMap } from '@domains/batiment/batiment.model';
import { BatimentStore } from '@domains/batiment/batiment.store';
import { SirenLookupService } from '@domains/op/siren-lookup.service';
import { SiteStore } from '@domains/sites/sites.store';
import { ModalService } from '@shared/components/modal/modal.service';
import { CheckSiteWarningComponent } from '@shared/modals/check-site-warning/check-site-warning.component';
import { ConfirmDeleteSitesComponent } from '@shared/modals/confirm-delete-sites/confirm-delete-sites.component';
import { ErrorDetails } from '@shared/modals/check-site-warning/check-site-warning.model';
import { getMessageError } from '@shared/tools/error-messages';
import { CellErrorModalComponent } from './modals/cell-error/cell-error-modal.component';
import { RowFieldValue } from './site-table-edit-form.model';
import { SiteTableEditFormService } from './site-table-edit-form.service';
import { CellKey, SiteTableEditRow, SiteTableMode } from './site-table-edit.model';
import {
  BATIMENTS_LOAD_ERROR_MESSAGE,
  CELL_ERROR_MODAL_TITLE,
  CHECK_SITE_WARNING_MODAL_TITLE,
  DELETE_SITES_ERROR_MESSAGE,
  SiteTableEditFacade,
} from './site-table-edit.facade';
import { buildEditRow } from './site-table-edit.mock';
import { SiteTableEditStore } from './site-table-edit.store';

describe('SiteTableEditFacade', () => {
  const setup = () => {
    const mode = signal<SiteTableMode>('lecture');
    const siteTableStore = {
      mode,
      isEditMode: computed(() => mode() === 'edition'),
      canWrite: signal(true),
      canDelete: signal(true),
      isInlineEditEnabled: signal(true),
      enterEditMode: vi.fn(() => mode.set('edition')),
      exitEditMode: vi.fn(() => mode.set('lecture')),
      sortValue: signal({ active: null, direction: 'desc' }),
      sortTogglesActive: signal(true),
      setSorting: vi.fn(),
      deleteSorting: vi.fn(),
    };
    const editStore = {
      isBatimentsLoading: signal(false),
      batimentsLoadError: signal<Error | undefined>(undefined),
      editRows: signal<SiteTableEditRow[]>([]),
      batimentsEntityMap: signal<BatimentListPerSiteMap>({}),
      isSaving: signal(false),
      lastSavedAt: signal<Date | null>(null),
      minutesSinceLastSave: signal(null),
      focusRequest: signal(null),
      showBanner: signal(false),
      showEditTable: signal(false),
      reset: vi.fn(),
      requestFocus: vi.fn(),
      consumeFocusRequest: vi.fn(),
      markSaved: vi.fn(),
      selectedSiteIdSet: signal(new Set<string>()),
      selectedSitesCount: signal(0),
      selectedSitesHavePdl: signal(false),
      toggleSiteSelection: vi.fn(),
      clearSelection: vi.fn(),
    };

    const notification = { error: vi.fn(), success: vi.fn() };
    const siteStore = {
      update: vi.fn(),
      verifier: vi.fn(),
      batchDeleteSites: vi.fn(),
      entityMap: signal<Record<string, { nom: string }>>({}),
    };
    const batimentStore = { update: vi.fn() };
    const sirenLookup = { resolve: vi.fn(), resolved: vi.fn() };
    const modalService = {
      open: vi.fn().mockResolvedValue(undefined),
      close: vi.fn(),
      data: signal<unknown>(undefined),
    };

    TestBed.configureTestingModule({
      providers: [
        { provide: SiteTableStore, useValue: siteTableStore },
        { provide: SiteTableEditStore, useValue: editStore },
        { provide: NotificationService, useValue: notification },
        { provide: SiteStore, useValue: siteStore },
        { provide: BatimentStore, useValue: batimentStore },
        { provide: SirenLookupService, useValue: sirenLookup },
        { provide: ModalService, useValue: modalService },
        SiteTableEditFormService,
        SiteTableEditFacade,
      ],
    });

    return {
      facade: TestBed.inject(SiteTableEditFacade),
      siteTableStore,
      editStore,
      notification,
      siteStore,
      batimentStore,
      sirenLookup,
      modalService,
    };
  };

  describe('canEdit', () => {
    it('should be true with write permission on a located view', () => {
      const { facade } = setup();

      expect(facade.canEdit()).toBe(true);
    });

    it('should be false without write permission', () => {
      const { facade, siteTableStore } = setup();

      siteTableStore.canWrite.set(false);

      expect(facade.canEdit()).toBe(false);
    });

    it('should be false when the inline edition feature flag is off', () => {
      // GIVEN write permission on a located view but the flag off
      const { facade, siteTableStore } = setup();
      siteTableStore.isInlineEditEnabled.set(false);

      // WHEN / THEN edition is not available
      expect(facade.canEdit()).toBe(false);
    });
  });

  describe('enterEditMode', () => {
    it('should enter edition when editing is allowed', () => {
      const { facade, siteTableStore } = setup();

      facade.enterEditMode();

      expect(siteTableStore.enterEditMode).toHaveBeenCalledOnce();
      expect(facade.isEditMode()).toBe(true);
    });

    it('should refuse edition without write permission', () => {
      const { facade, siteTableStore } = setup();

      siteTableStore.canWrite.set(false);
      facade.enterEditMode();

      expect(siteTableStore.enterEditMode).not.toHaveBeenCalled();
      expect(facade.mode()).toBe('lecture');
    });

    it('should refuse edition when the inline edition feature flag is off', () => {
      // GIVEN the flag is off
      const { facade, siteTableStore } = setup();
      siteTableStore.isInlineEditEnabled.set(false);

      // WHEN entering edition is requested
      facade.enterEditMode();

      // THEN the store is never switched to edition
      expect(siteTableStore.enterEditMode).not.toHaveBeenCalled();
      expect(facade.mode()).toBe('lecture');
    });

    it('should not enter edition twice', () => {
      const { facade, siteTableStore } = setup();

      facade.enterEditMode();
      facade.enterEditMode();

      expect(siteTableStore.enterEditMode).toHaveBeenCalledOnce();
    });
  });

  describe('exitEditMode', () => {
    it('should go back to lecture and reset the save indicator', async () => {
      const { facade, siteTableStore, editStore } = setup();

      facade.enterEditMode();
      const left = facade.exitEditMode();

      expect(siteTableStore.exitEditMode).toHaveBeenCalledOnce();
      expect(editStore.reset).toHaveBeenCalledOnce();
      expect(facade.mode()).toBe('lecture');
      await expect(left).resolves.toBe(true);
    });

    it('should do nothing and allow leaving when already in lecture', async () => {
      const { facade, siteTableStore, editStore } = setup();

      await expect(facade.exitEditMode()).resolves.toBe(true);

      expect(siteTableStore.exitEditMode).not.toHaveBeenCalled();
      expect(editStore.reset).not.toHaveBeenCalled();
    });
  });

  describe('setMode', () => {
    it('should dispatch to enterEditMode and exitEditMode', () => {
      const { facade, siteTableStore } = setup();

      facade.setMode('edition');
      expect(siteTableStore.enterEditMode).toHaveBeenCalledOnce();

      facade.setMode('lecture');
      expect(siteTableStore.exitEditMode).toHaveBeenCalledOnce();
    });
  });

  describe('site selection', () => {
    it('should expose the selection of the edit store', () => {
      const { facade, editStore } = setup();
      editStore.selectedSiteIdSet.set(new Set(['site-1']));

      expect(facade.isSiteSelected('site-1')).toBe(true);
      expect(facade.isSiteSelected('site-2')).toBe(false);

      facade.toggleSiteSelection('site-2');
      expect(editStore.toggleSiteSelection).toHaveBeenCalledWith('site-2');
    });

    it('should flag a selection above the batch delete limit', () => {
      const { facade, editStore } = setup();

      editStore.selectedSitesCount.set(200);
      expect(facade.tooManySelectedSites()).toBe(false);

      editStore.selectedSitesCount.set(201);
      expect(facade.tooManySelectedSites()).toBe(true);
    });
  });

  describe('deleteSelectedSites', () => {
    const setupWithSelection = (siteIds: string[], hasPdl = false) => {
      const context = setup();
      context.editStore.selectedSiteIdSet.set(new Set(siteIds));
      context.editStore.selectedSitesCount.set(siteIds.length);
      context.editStore.selectedSitesHavePdl.set(hasPdl);
      context.siteStore.entityMap.set({
        'site-1': { nom: 'Tennis Pierre Dupont' },
        'site-2': { nom: 'Mairie' },
        'site-3': { nom: 'École' },
      });
      return context;
    };

    it('should ask for confirmation with the number of sites and the PDL warning', async () => {
      const { facade, modalService } = setupWithSelection(['site-1', 'site-2'], true);

      await facade.deleteSelectedSites();

      expect(modalService.open).toHaveBeenCalledWith(
        expect.objectContaining({
          component: ConfirmDeleteSitesComponent,
          title: 'Suppression de 2 sites',
          data: { count: 2, hasPdl: true },
        }),
      );
    });

    it('should keep the selection and delete nothing when the confirmation is cancelled', async () => {
      const { facade, modalService, siteStore, editStore } = setupWithSelection([
        'site-1',
      ]);
      modalService.open.mockResolvedValue(false);

      await facade.deleteSelectedSites();

      expect(siteStore.batchDeleteSites).not.toHaveBeenCalled();
      expect(editStore.clearSelection).not.toHaveBeenCalled();
    });

    it('should notify the global success and clear the selection', async () => {
      const { facade, modalService, siteStore, editStore, notification } =
        setupWithSelection(['site-1', 'site-2']);
      modalService.open.mockResolvedValue(true);
      siteStore.batchDeleteSites.mockResolvedValue({
        status: 'success',
        value: {
          total: 2,
          sitesSupprimes: 2,
          sitesEnEchec: 0,
          resultats: [
            { siteId: 'site-1', statut: 'success', raison: null },
            { siteId: 'site-2', statut: 'success', raison: null },
          ],
        },
      });

      await facade.deleteSelectedSites();

      expect(siteStore.batchDeleteSites).toHaveBeenCalledWith(['site-1', 'site-2']);
      expect(notification.success).toHaveBeenCalledExactlyOnceWith({
        description: '2 sites ont bien été supprimés',
      });
      expect(notification.error).not.toHaveBeenCalled();
      expect(editStore.clearSelection).toHaveBeenCalledOnce();
    });

    it('should notify one error per site that could not be deleted', async () => {
      const { facade, modalService, siteStore, notification } = setupWithSelection([
        'site-1',
        'site-2',
        'site-3',
      ]);
      modalService.open.mockResolvedValue(true);
      siteStore.batchDeleteSites.mockResolvedValue({
        status: 'success',
        value: {
          total: 3,
          sitesSupprimes: 1,
          sitesEnEchec: 2,
          resultats: [
            { siteId: 'site-1', statut: 'success', raison: null },
            { siteId: 'site-2', statut: 'failure', raison: 'Ressource introuvable.' },
            { siteId: 'site-3', statut: 'failure', raison: null },
          ],
        },
      });

      await facade.deleteSelectedSites();

      expect(notification.success).toHaveBeenCalledExactlyOnceWith({
        description: 'Le site a bien été supprimé',
      });
      expect(notification.error.mock.calls).toEqual([
        [{ label: 'Mairie', description: 'Ressource introuvable.' }],
        [{ label: 'École', description: DELETE_SITES_ERROR_MESSAGE }],
      ]);
    });

    it('should not notify any success when every site failed', async () => {
      const { facade, modalService, siteStore, notification } = setupWithSelection([
        'site-1',
      ]);
      modalService.open.mockResolvedValue(true);
      siteStore.batchDeleteSites.mockResolvedValue({
        status: 'success',
        value: {
          total: 1,
          sitesSupprimes: 0,
          sitesEnEchec: 1,
          resultats: [
            { siteId: 'site-1', statut: 'failure', raison: 'Ressource introuvable.' },
          ],
        },
      });

      await facade.deleteSelectedSites();

      expect(notification.success).not.toHaveBeenCalled();
      expect(notification.error).toHaveBeenCalledOnce();
    });

    it('should notify a generic error and keep the selection when the request fails', async () => {
      const { facade, modalService, siteStore, editStore, notification } =
        setupWithSelection(['site-1']);
      modalService.open.mockResolvedValue(true);
      siteStore.batchDeleteSites.mockResolvedValue({
        status: 'error',
        error: new HttpErrorResponse({ status: 403 }),
      });

      await facade.deleteSelectedSites();

      expect(notification.error).toHaveBeenCalledExactlyOnceWith({
        description: DELETE_SITES_ERROR_MESSAGE,
      });
      expect(editStore.clearSelection).not.toHaveBeenCalled();
    });

    it('should not duplicate the toast already shown by the interceptor', async () => {
      const { facade, modalService, siteStore, notification } = setupWithSelection([
        'site-1',
      ]);
      modalService.open.mockResolvedValue(true);
      siteStore.batchDeleteSites.mockResolvedValue({
        status: 'error',
        error: new HttpErrorResponse({ status: 500 }),
      });

      await facade.deleteSelectedSites();

      expect(notification.error).not.toHaveBeenCalled();
    });

    it('should not open the confirmation above the batch delete limit', async () => {
      const { facade, modalService, editStore } = setupWithSelection(['site-1']);
      editStore.selectedSitesCount.set(201);

      await facade.deleteSelectedSites();

      expect(modalService.open).not.toHaveBeenCalled();
    });
  });

  describe('verifierSite', () => {
    const MISSING_DATA: ErrorDetails = {
      detail: {
        batiments: [
          {
            batimentId: 'bat-1',
            batimentNom: 'Bâtiment Tennis',
            champsManquants: [{ code: 'USAGE', libelle: 'Usage' }],
          },
        ],
      },
    };

    it('should verify the site without any modal nor toast', async () => {
      const { facade, siteStore, modalService, notification } = setup();
      siteStore.verifier.mockResolvedValue({ status: 'success', value: {} });

      await facade.verifierSite('site-1');

      expect(siteStore.verifier).toHaveBeenCalledWith('site-1');
      expect(modalService.open).not.toHaveBeenCalled();
      expect(notification.error).not.toHaveBeenCalled();
    });

    it('should mark the edition as saved once the site is verified', async () => {
      const { facade, siteStore, editStore } = setup();
      siteStore.verifier.mockResolvedValue({ status: 'success', value: {} });

      await facade.verifierSite('site-1');

      expect(editStore.markSaved).toHaveBeenCalledOnce();
    });

    it('should not mark the edition as saved when the verification fails', async () => {
      const { facade, siteStore, editStore } = setup();
      siteStore.verifier.mockResolvedValue({
        status: 'error',
        error: new HttpErrorResponse({ status: 422, error: MISSING_DATA }),
      });

      await facade.verifierSite('site-1');

      expect(editStore.markSaved).not.toHaveBeenCalled();
    });

    it('should list the missing data in the site warning modal when the site is incomplete', async () => {
      const { facade, siteStore, modalService, notification } = setup();
      siteStore.verifier.mockResolvedValue({
        status: 'error',
        error: new HttpErrorResponse({ status: 422, error: MISSING_DATA }),
      });

      await facade.verifierSite('site-1');

      expect(modalService.open).toHaveBeenCalledWith(
        expect.objectContaining({
          component: CheckSiteWarningComponent,
          title: CHECK_SITE_WARNING_MODAL_TITLE,
          data: { details: MISSING_DATA, ctaLabel: "J'ai compris" },
        }),
      );
      expect(notification.error).not.toHaveBeenCalled();
    });

    it('should show an error toast on an unexpected error', async () => {
      const { facade, siteStore, modalService, notification } = setup();
      siteStore.verifier.mockResolvedValue({
        status: 'error',
        error: new HttpErrorResponse({ status: 400 }),
      });

      await facade.verifierSite('site-1');

      expect(modalService.open).not.toHaveBeenCalled();
      expect(notification.error).toHaveBeenCalledWith({
        description: getMessageError('ER_001'),
      });
    });

    it('should leave the server error toast to the interceptor', async () => {
      const { facade, siteStore, notification } = setup();
      siteStore.verifier.mockResolvedValue({
        status: 'error',
        error: new HttpErrorResponse({ status: 500 }),
      });

      await facade.verifierSite('site-1');

      expect(notification.error).not.toHaveBeenCalled();
    });
  });

  describe('focus requests', () => {
    it('should delegate focus requests to the edit store', () => {
      const { facade, editStore } = setup();
      const cellKey = { rowId: 'bat-1', field: 'nom' as const };

      facade.requestFocus(cellKey);
      facade.consumeFocusRequest();

      expect(editStore.requestFocus).toHaveBeenCalledWith(cellKey);
      expect(editStore.consumeFocusRequest).toHaveBeenCalledOnce();
    });
  });

  describe('batiments load error', () => {
    it('should go back to lecture and notify when loading fails in edition', () => {
      const { facade, siteTableStore, editStore, notification } = setup();
      facade.enterEditMode();

      editStore.batimentsLoadError.set(new HttpErrorResponse({ status: 0 }));
      TestBed.tick();

      expect(siteTableStore.exitEditMode).toHaveBeenCalledOnce();
      expect(editStore.reset).toHaveBeenCalledOnce();
      expect(notification.error).toHaveBeenCalledExactlyOnceWith({
        description: BATIMENTS_LOAD_ERROR_MESSAGE,
      });
    });

    it('should not notify twice a server error already notified by the interceptor', () => {
      const { facade, siteTableStore, editStore, notification } = setup();
      facade.enterEditMode();

      editStore.batimentsLoadError.set(new HttpErrorResponse({ status: 500 }));
      TestBed.tick();

      expect(siteTableStore.exitEditMode).toHaveBeenCalledOnce();
      expect(notification.error).not.toHaveBeenCalled();
    });

    it('should ignore an error raised while in lecture', () => {
      const { siteTableStore, editStore, notification } = setup();

      editStore.batimentsLoadError.set(new HttpErrorResponse({ status: 0 }));
      TestBed.tick();

      expect(siteTableStore.exitEditMode).not.toHaveBeenCalled();
      expect(notification.error).not.toHaveBeenCalled();
    });
  });

  describe('setSorting', () => {
    it('should delegate an active sort to the table store', () => {
      const { facade, siteTableStore } = setup();

      facade.setSorting({ active: 'Commune', direction: 'asc' });

      expect(siteTableStore.setSorting).toHaveBeenCalledExactlyOnceWith({
        active: 'Commune',
        direction: 'asc',
      });
    });

    it('should clear the sort when no column is active', () => {
      const { facade, siteTableStore } = setup();

      facade.setSorting({ active: null, direction: 'desc' });

      expect(siteTableStore.deleteSorting).toHaveBeenCalledOnce();
    });
  });

  describe('cell edition', () => {
    const site = buildEditRow('site-1', { nom: 'Mairie' });
    const batiment = buildEditRow('bat-1', {
      nom: 'Annexe',
      isSubRow: true,
      siteId: 'site-1',
    });
    const siteNom: CellKey = { rowId: 'site-1', field: 'nom' };
    const batimentNom: CellKey = { rowId: 'bat-1', field: 'nom' };

    const setupEdition = () => {
      const context = setup();
      context.siteTableStore.mode.set('edition');
      context.editStore.editRows.set([site, batiment]);
      return context;
    };

    const type = (
      facade: SiteTableEditFacade,
      cellKey: CellKey,
      value: RowFieldValue,
    ) => {
      const field = facade.rowField(cellKey.rowId, cellKey.field)!();
      field.value.set(value);
      field.markAsDirty();
    };

    const httpError = (status: number, error: unknown = null) =>
      new HttpErrorResponse({ status, error });

    it('should derive the save state from the form and the store', () => {
      const { facade, editStore } = setupEdition();
      expect(facade.saveState()).toBe('idle');

      type(facade, siteNom, 'Mairie annexe');
      expect(facade.saveState()).toBe('dirty');

      editStore.isSaving.set(true);
      expect(facade.saveState()).toBe('saving');

      editStore.isSaving.set(false);
      facade.revertCell(siteNom);
      editStore.lastSavedAt.set(new Date());
      expect(facade.saveState()).toBe('saved');
    });

    it('should not save an invalid cell', async () => {
      const { facade, siteStore, batimentStore } = setupEdition();
      type(facade, siteNom, '');

      await facade.saveCell(siteNom);

      expect(siteStore.update).not.toHaveBeenCalled();
      expect(batimentStore.update).not.toHaveBeenCalled();
    });

    it('should only reset an unchanged cell', async () => {
      const { facade, siteStore } = setupEdition();
      type(facade, siteNom, '  Mairie ');

      await facade.saveCell(siteNom);

      const field = facade.rowField('site-1', 'nom')!();
      expect(siteStore.update).not.toHaveBeenCalled();
      expect(field.value()).toBe('Mairie');
      expect(field.dirty()).toBe(false);
      expect(facade.saveState()).toBe('idle');
    });

    it('should save a renamed site without notification and mark it saved', async () => {
      const { facade, siteStore, editStore, notification } = setupEdition();
      siteStore.update.mockResolvedValue({ status: 'success', value: site });
      type(facade, siteNom, ' Mairie annexe ');

      await facade.saveCell(siteNom);

      expect(siteStore.update).toHaveBeenCalledWith({
        id: 'site-1',
        nom: 'Mairie annexe',
      });
      expect(facade.rowField('site-1', 'nom')!().dirty()).toBe(false);
      expect(editStore.markSaved).toHaveBeenCalled();
      expect(notification.error).not.toHaveBeenCalled();
    });

    it('should save a renamed batiment through the batiment store', async () => {
      const { facade, siteStore, batimentStore } = setupEdition();
      batimentStore.update.mockResolvedValue({ status: 'success', value: batiment });
      type(facade, batimentNom, 'Annexe 2');

      await facade.saveCell(batimentNom);

      expect(batimentStore.update).toHaveBeenCalledWith({
        id: 'bat-1',
        nom: 'Annexe 2',
      });
      expect(siteStore.update).not.toHaveBeenCalled();
    });

    it('should save the usage chosen for a site', async () => {
      const { facade, siteStore } = setupEdition();
      siteStore.update.mockResolvedValue({ status: 'success', value: site });

      type(facade, { rowId: 'site-1', field: 'usagePrincipal' }, 'mairie');
      await facade.saveCell({ rowId: 'site-1', field: 'usagePrincipal' });

      expect(siteStore.update).toHaveBeenCalledWith({
        id: 'site-1',
        usagePrincipal: 'mairie',
      });
    });

    it('should reset the heated surface of a batiment neither heated nor cooled', async () => {
      const { facade, batimentStore } = setupEdition();
      batimentStore.update.mockResolvedValue({ status: 'success', value: batiment });
      const chauffe: CellKey = { rowId: 'bat-1', field: 'estChauffeRefroidi' };

      type(facade, chauffe, false);
      await facade.saveCell(chauffe);

      expect(batimentStore.update).toHaveBeenCalledWith({
        id: 'bat-1',
        estChauffeRefroidi: false,
        surfaceChauffee: 0,
      });
    });

    it('should not save a choice equal to the entity value', async () => {
      const { facade, batimentStore } = setupEdition();
      const chauffe: CellKey = { rowId: 'bat-1', field: 'estChauffeRefroidi' };

      type(facade, chauffe, null);
      await facade.saveCell(chauffe);

      expect(batimentStore.update).not.toHaveBeenCalled();
      expect(facade.rowField('bat-1', 'estChauffeRefroidi')!().dirty()).toBe(false);
    });

    it('should show a 422 message in the cell and leave the toast to the interceptor', async () => {
      const { facade, siteStore, notification } = setupEdition();
      siteStore.update.mockResolvedValue({
        status: 'error',
        error: httpError(422, { message: 'Nom déjà utilisé' }),
      });
      type(facade, siteNom, 'Doublon');

      await facade.saveCell(siteNom);

      const field = facade.rowField('site-1', 'nom')!();
      expect(field.value()).toBe('Doublon');
      expect(field.errors()[0].message).toBe('Nom déjà utilisé');
      expect(notification.error).not.toHaveBeenCalled();
    });

    it('should block leaving a cell refused by the server', async () => {
      const { facade, siteStore, modalService } = setupEdition();
      siteStore.update.mockResolvedValue({ status: 'error', error: httpError(422) });
      type(facade, siteNom, 'Doublon');
      await facade.saveCell(siteNom);

      await facade.onCellFocusOut(siteNom);

      expect(modalService.open).toHaveBeenCalledOnce();
      expect(facade.rowField('site-1', 'nom')!().errors()[0].message).toBe(
        getMessageError('ER_001'),
      );
    });

    it('should revert without notification a server error already notified', async () => {
      const { facade, siteStore, notification } = setupEdition();
      siteStore.update.mockResolvedValue({ status: 'error', error: httpError(500) });
      type(facade, siteNom, 'Mairie annexe');

      await facade.saveCell(siteNom);

      expect(facade.rowField('site-1', 'nom')!().value()).toBe('Mairie');
      expect(notification.error).not.toHaveBeenCalled();
    });

    it('should revert and notify any other error', async () => {
      const { facade, siteStore, notification } = setupEdition();
      siteStore.update.mockResolvedValue({ status: 'error', error: httpError(0) });
      type(facade, siteNom, 'Mairie annexe');

      await facade.saveCell(siteNom);

      expect(facade.rowField('site-1', 'nom')!().value()).toBe('Mairie');
      expect(notification.error).toHaveBeenCalledWith({
        description: getMessageError('ER_001'),
      });
    });

    it('should revert a cell to the entity value', () => {
      const { facade } = setupEdition();
      type(facade, siteNom, '');

      facade.revertCell(siteNom);

      expect(facade.rowField('site-1', 'nom')!().value()).toBe('Mairie');
      expect(facade.saveState()).toBe('idle');
    });

    it('should save a valid cell when it loses the focus', async () => {
      const { facade, siteStore } = setupEdition();
      siteStore.update.mockResolvedValue({ status: 'success', value: site });
      type(facade, siteNom, 'Mairie annexe');

      await facade.onCellFocusOut(siteNom);

      expect(siteStore.update).toHaveBeenCalledOnce();
    });

    it('should open the error modal only once and refocus the cell when it closes', async () => {
      const { facade, modalService, editStore } = setupEdition();
      let close!: () => void;
      modalService.open.mockReturnValue(
        new Promise<void>((resolve) => (close = resolve)),
      );
      type(facade, siteNom, '');

      const first = facade.onCellFocusOut(siteNom);
      const second = facade.onCellFocusOut(siteNom);
      await Promise.resolve();

      expect(modalService.open).toHaveBeenCalledOnce();
      expect(modalService.open).toHaveBeenCalledWith(
        expect.objectContaining({
          component: CellErrorModalComponent,
          title: CELL_ERROR_MODAL_TITLE,
          hideCloseButton: true,
          data: { fieldLabel: 'Nom' },
        }),
      );
      expect(facade.isCellErrorModalOpen()).toBe(true);
      expect(editStore.requestFocus).not.toHaveBeenCalled();

      close();
      await Promise.all([first, second]);

      expect(facade.isCellErrorModalOpen()).toBe(false);
      expect(editStore.requestFocus).toHaveBeenCalledWith(siteNom);
    });

    it('should not block an invalid cell the user has not modified', async () => {
      const { facade, siteTableStore, editStore, siteStore, modalService } = setup();
      siteTableStore.mode.set('edition');
      editStore.editRows.set([buildEditRow('site-1', { nom: 'a'.repeat(51) })]);

      await facade.onCellFocusOut(siteNom);
      facade.setMode('lecture');

      expect(modalService.open).not.toHaveBeenCalled();
      expect(siteStore.update).not.toHaveBeenCalled();
      expect(siteTableStore.exitEditMode).toHaveBeenCalled();
    });

    describe('numeric cells', () => {
      const heated = buildEditRow('bat-2', {
        nom: 'Gymnase',
        isSubRow: true,
        siteId: 'site-1',
        surface: 150,
        estChauffeRefroidi: true,
        surfaceChauffee: 100,
        anneeConstruction: 1998,
      });
      const surface: CellKey = { rowId: 'bat-2', field: 'surfacePlancher' };
      const surfaceChauffee: CellKey = { rowId: 'bat-2', field: 'surfaceChauffee' };
      const annee: CellKey = { rowId: 'bat-2', field: 'anneeConstruction' };
      const chauffe: CellKey = { rowId: 'bat-2', field: 'estChauffeRefroidi' };

      const setupNumeric = () => {
        const context = setupEdition();
        context.editStore.editRows.set([site, heated]);
        context.batimentStore.update.mockResolvedValue({
          status: 'success',
          value: heated,
        });
        return context;
      };

      it('should not save a number equal to the entity value once normalized', async () => {
        const { facade, batimentStore } = setupNumeric();
        type(facade, surface, ' 0150 ');

        await facade.saveCell(surface);

        const field = facade.rowField('bat-2', 'surfacePlancher')!();
        expect(batimentStore.update).not.toHaveBeenCalled();
        expect(field.value()).toBe('150');
        expect(field.dirty()).toBe(false);
      });

      it('should save a surface as a number', async () => {
        const { facade, batimentStore } = setupNumeric();
        type(facade, surface, '1250');

        await facade.saveCell(surface);

        expect(batimentStore.update).toHaveBeenCalledWith({
          id: 'bat-2',
          surfacePlancher: 1250,
        });
      });

      it('should save an emptied year as null', async () => {
        const { facade, batimentStore } = setupNumeric();
        type(facade, annee, '');

        await facade.saveCell(annee);

        expect(batimentStore.update).toHaveBeenCalledWith({
          id: 'bat-2',
          anneeConstruction: null,
        });
      });

      it('should block leaving a decimal surface', async () => {
        const { facade, batimentStore, modalService } = setupNumeric();
        type(facade, surface, '150.5');

        await facade.onCellFocusOut(surface);

        expect(modalService.open).toHaveBeenCalledOnce();
        expect(batimentStore.update).not.toHaveBeenCalled();
      });

      it('should block leaving a surface lowered below the heated surface', async () => {
        const { facade, batimentStore, modalService } = setupNumeric();
        type(facade, surface, '50');

        await facade.onCellFocusOut(surface);

        expect(facade.rowField('bat-2', 'surfacePlancher')!().errors()[0].message).toBe(
          getMessageError('ER_043'),
        );
        expect(modalService.open).toHaveBeenCalledOnce();
        expect(batimentStore.update).not.toHaveBeenCalled();
      });

      it('should clear a heated surface being typed when the batiment is no longer heated', async () => {
        const { facade, siteTableStore, editStore, batimentStore } = setupNumeric();
        batimentStore.update.mockImplementation(async () => {
          editStore.editRows.set([
            site,
            { ...heated, estChauffeRefroidi: false, surfaceChauffee: 0 },
          ]);
          return { status: 'success', value: heated };
        });
        type(facade, surfaceChauffee, '9.5');

        type(facade, chauffe, false);
        await facade.saveCell(chauffe);

        const field = facade.rowField('bat-2', 'surfaceChauffee')!();
        expect([field.value(), field.dirty(), field.hidden()]).toEqual([
          '0',
          false,
          true,
        ]);
        expect(facade.saveState()).toBe('idle');
        facade.setMode('lecture');
        expect(siteTableStore.exitEditMode).toHaveBeenCalled();
      });
    });

    describe('SIREN cells', () => {
      const owned = buildEditRow('bat-2', {
        nom: 'Gymnase',
        isSubRow: true,
        siteId: 'site-1',
        surface: 150,
        estChauffeRefroidi: false,
        sirenProprietaire: '219400801',
      });
      const sirenProprietaire: CellKey = { rowId: 'bat-2', field: 'sirenProprietaire' };

      const setupSiren = () => {
        vi.useFakeTimers();
        const context = setupEdition();
        context.editStore.editRows.set([site, owned]);
        context.sirenLookup.resolve.mockResolvedValue({ id: '237500079' });
        context.batimentStore.update.mockResolvedValue({
          status: 'success',
          value: owned,
        });
        return context;
      };

      const settleLookup = async () => {
        TestBed.tick();
        await vi.advanceTimersByTimeAsync(300);
        TestBed.tick();
      };

      afterEach(() => {
        vi.useRealTimers();
      });

      it('should give the organisation of a modified SIREN once it is checked', async () => {
        const { facade, sirenLookup } = setupSiren();
        sirenLookup.resolved.mockImplementation((siren: string) =>
          siren === '237500079'
            ? { id: '237500079', nom: 'Région Île-de-France' }
            : undefined,
        );
        type(facade, sirenProprietaire, '237500079');

        TestBed.tick();
        expect(facade.cellInfo(sirenProprietaire)).toBeUndefined();
        await settleLookup();

        expect(facade.cellInfo(sirenProprietaire)).toEqual({
          title: 'Région Île-de-France',
          detail: 'SIREN 237 500 079',
        });
        expect(facade.cellInfo({ rowId: 'bat-2', field: 'nom' })).toBeUndefined();
      });

      it('should give no organisation for an unmodified or invalid SIREN', async () => {
        const { facade, sirenLookup } = setupSiren();
        sirenLookup.resolved.mockReturnValue({ id: '219400801', nom: 'Commune' });

        expect(facade.cellInfo(sirenProprietaire)).toBeUndefined();
        type(facade, sirenProprietaire, '2194');
        expect(facade.cellInfo(sirenProprietaire)).toBeUndefined();
      });

      it('should wait for the SIREN lookup before saving it without spaces', async () => {
        const { facade, batimentStore, sirenLookup } = setupSiren();
        type(facade, sirenProprietaire, '237 500 079');

        const saving = facade.saveCell(sirenProprietaire);
        TestBed.tick();
        expect(batimentStore.update).not.toHaveBeenCalled();
        await settleLookup();
        await saving;

        expect(sirenLookup.resolve).toHaveBeenCalledExactlyOnceWith('237500079');
        expect(batimentStore.update).toHaveBeenCalledExactlyOnceWith({
          id: 'bat-2',
          sirenProprietaire: '237500079',
        });
      });

      it('should block leaving an unknown SIREN', async () => {
        const { facade, batimentStore, sirenLookup, modalService } = setupSiren();
        sirenLookup.resolve.mockRejectedValue(new Error('not found'));
        type(facade, sirenProprietaire, '123456789');

        const leaving = facade.onCellFocusOut(sirenProprietaire);
        await settleLookup();
        await leaving;

        expect(facade.rowField('bat-2', 'sirenProprietaire')!().errors()[0].message).toBe(
          getMessageError('ER_033'),
        );
        expect(modalService.open).toHaveBeenCalledOnce();
        expect(batimentStore.update).not.toHaveBeenCalled();
      });

      it('should save an emptied SIREN as null without lookup', async () => {
        const { facade, batimentStore, sirenLookup } = setupSiren();
        type(facade, sirenProprietaire, '');

        await facade.saveCell(sirenProprietaire);

        expect(sirenLookup.resolve).not.toHaveBeenCalled();
        expect(batimentStore.update).toHaveBeenCalledExactlyOnceWith({
          id: 'bat-2',
          sirenProprietaire: null,
        });
      });

      it('should show ER_033 in the cell when the server does not know the SIREN', async () => {
        const { facade, batimentStore } = setupSiren();
        batimentStore.update.mockResolvedValue({
          status: 'error',
          error: httpError(422, {
            name: 'SirenNotFoundError',
            message:
              "Le SIREN 237500079 est introuvable dans la base et auprès de l'API externe.",
          }),
        });
        type(facade, sirenProprietaire, '237500079');

        const saving = facade.saveCell(sirenProprietaire);
        await settleLookup();
        await saving;

        expect(facade.rowField('bat-2', 'sirenProprietaire')!().errors()[0].message).toBe(
          getMessageError('ER_033'),
        );
      });

      it('should wait for a pending SIREN lookup before going back to lecture', async () => {
        const { facade, siteTableStore, sirenLookup, modalService } = setupSiren();
        sirenLookup.resolve.mockRejectedValue(new Error('not found'));
        type(facade, sirenProprietaire, '123456789');
        TestBed.tick();

        facade.setMode('lecture');
        expect(siteTableStore.exitEditMode).not.toHaveBeenCalled();
        await settleLookup();
        await Promise.resolve();

        expect(siteTableStore.exitEditMode).not.toHaveBeenCalled();
        expect(facade.mode()).toBe('edition');
        expect(modalService.open).toHaveBeenCalledOnce();
      });

      it('should go back to lecture once a pending SIREN lookup succeeds', async () => {
        const { facade, siteTableStore } = setupSiren();
        type(facade, sirenProprietaire, '237500079');
        TestBed.tick();

        const left = facade.exitEditMode();
        await settleLookup();

        await expect(left).resolves.toBe(true);
        expect(siteTableStore.exitEditMode).toHaveBeenCalledOnce();
      });

      it('should refuse leaving once a pending SIREN lookup fails', async () => {
        const { facade, siteTableStore, sirenLookup, modalService } = setupSiren();
        sirenLookup.resolve.mockRejectedValue(new Error('not found'));
        type(facade, sirenProprietaire, '123456789');
        TestBed.tick();

        const left = facade.exitEditMode();
        await settleLookup();

        await expect(left).resolves.toBe(false);
        expect(siteTableStore.exitEditMode).not.toHaveBeenCalled();
        expect(modalService.open).toHaveBeenCalledOnce();
      });
    });

    describe('HPE cell', () => {
      const niveauHpe: CellKey = { rowId: 'bat-1', field: 'niveauHpe' };

      it('should save the chosen level as the hpe data of the fiche, without details', async () => {
        const { facade, batimentStore, editStore } = setupEdition();
        batimentStore.update.mockResolvedValue({ status: 'success', value: batiment });

        type(facade, niveauHpe, 'atteint');
        await facade.saveCell(niveauHpe);

        expect(batimentStore.update).toHaveBeenCalledExactlyOnceWith({
          id: 'bat-1',
          hpe: { niveauHpe: 'atteint', dateAtteinteHpe: null },
        });
        expect(editStore.markSaved).toHaveBeenCalledOnce();
      });

      it('should not save the level already set on the batiment', async () => {
        const { facade, batimentStore } = setupEdition();

        type(facade, niveauHpe, 'non_renseigne');
        await facade.saveCell(niveauHpe);

        expect(batimentStore.update).not.toHaveBeenCalled();
        expect(facade.rowField('bat-1', 'niveauHpe')!().dirty()).toBe(false);
      });
    });

    it('should refuse to go back to lecture while a cell is invalid', async () => {
      const { facade, siteTableStore, modalService } = setupEdition();
      type(facade, batimentNom, '');

      facade.setMode('lecture');
      await Promise.resolve();

      expect(siteTableStore.exitEditMode).not.toHaveBeenCalled();
      expect(facade.mode()).toBe('edition');
      expect(modalService.open).toHaveBeenCalledOnce();
    });

    it('should refuse leaving without waiting for the error modal to close', async () => {
      const { facade, modalService } = setupEdition();
      modalService.open.mockReturnValue(new Promise(() => undefined));
      type(facade, batimentNom, '');

      await expect(facade.exitEditMode()).resolves.toBe(false);
      expect(facade.mode()).toBe('edition');
    });
  });
});
