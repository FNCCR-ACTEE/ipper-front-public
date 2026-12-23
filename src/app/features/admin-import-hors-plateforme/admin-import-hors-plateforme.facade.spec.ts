import type { Mock } from 'vitest';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { HttpErrorResponse, provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { form, FormSubmitOptions, submit } from '@angular/forms/signals';
import { NotificationService } from '@shared/components/notification/notification.service';
import {
  buildImportPayload,
  IMPORT_RESPONSE_FIXTURE,
} from '@domains/admin/declarations-op-enfants/declarations-op-enfants.fixture';
import { ImportHorsPlateformeResponse } from '@domains/admin/declarations-op-enfants/declarations-op-enfants.models';
import { AdminDeclarationsOpEnfantsStore } from '@domains/admin/declarations-op-enfants/declarations-op-enfants.store';
import { ImportHorsPlateformeFormService } from '@domains/admin/declarations-op-enfants/form/import-hors-plateforme-form.service';
import { DECLARATIONS_PERIMETRE_TABS } from '@features/declarations-perimetre/declarations-perimetre.model';
import { DeclarationsPerimetreTabsStore } from '@features/declarations-perimetre/declarations-perimetre-tabs.store';
import { AdminImportHorsPlateformeFacade } from './admin-import-hors-plateforme.facade';
import { AdminImportHorsPlateformeStore } from './admin-import-hors-plateforme.store';

describe('AdminImportHorsPlateformeFacade', () => {
  let facade: AdminImportHorsPlateformeFacade;
  let notificationMock: { success: Mock; error: Mock };
  let declarationsStoreMock: {
    lastImport: ReturnType<typeof signal<ImportHorsPlateformeResponse | null>>;
    importHorsPlateformeIsPending: ReturnType<typeof signal<boolean>>;
    importHorsPlateforme: Mock;
    clearLastImport: Mock;
  };
  let formServiceMock: {
    createForm: Mock;
    getPayload: Mock;
    reset: Mock;
    clearFiles: Mock;
  };

  beforeEach(() => {
    notificationMock = {
      success: vi.fn().mockName('NotificationService.success'),
      error: vi.fn().mockName('NotificationService.error'),
    };
    declarationsStoreMock = {
      lastImport: signal(null),
      importHorsPlateformeIsPending: signal(false),
      importHorsPlateforme: vi.fn().mockName('importHorsPlateforme'),
      clearLastImport: vi.fn().mockName('clearLastImport'),
    };
    formServiceMock = {
      // Formulaire toujours valide : les règles sont testées dans le form service.
      createForm: vi
        .fn((submission: FormSubmitOptions<{ opId: string }, unknown>) =>
          form(signal({ opId: '200000172' }), { submission }),
        )
        .mockName('createForm'),
      getPayload: vi.fn(() => buildImportPayload()).mockName('getPayload'),
      reset: vi.fn().mockName('reset'),
      clearFiles: vi.fn().mockName('clearFiles'),
    };

    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        AdminImportHorsPlateformeFacade,
        AdminImportHorsPlateformeStore,
        { provide: AdminDeclarationsOpEnfantsStore, useValue: declarationsStoreMock },
        { provide: ImportHorsPlateformeFormService, useValue: formServiceMock },
        { provide: NotificationService, useValue: notificationMock },
      ],
    });

    facade = TestBed.inject(AdminImportHorsPlateformeFacade);
  });

  it('should remember the import tab as the last visited one', () => {
    expect(TestBed.inject(DeclarationsPerimetreTabsStore).lastTab()).toBe(
      DECLARATIONS_PERIMETRE_TABS.IMPORT,
    );
  });

  it('should import the file, notify the new perimeter size and reset the form', async () => {
    declarationsStoreMock.importHorsPlateforme.mockResolvedValue({
      status: 'success',
      value: IMPORT_RESPONSE_FIXTURE,
    });

    await submit(facade.form);

    expect(declarationsStoreMock.importHorsPlateforme).toHaveBeenCalledWith(
      buildImportPayload(),
    );
    expect(notificationMock.success.mock.calls[0][0].description).toContain(
      'remplacé par 2 collectivités',
    );
    expect(formServiceMock.reset).toHaveBeenCalled();
  });

  it('should show the backend message when the import is refused', async () => {
    declarationsStoreMock.importHorsPlateforme.mockResolvedValue({
      status: 'error',
      error: new HttpErrorResponse({
        status: 422,
        error: { message: 'Aucune collectivité connue', name: 'E', status_code: 422 },
      }),
    });

    await submit(facade.form);

    expect(notificationMock.error).toHaveBeenCalledWith({
      label: "L'import du fichier a échoué.",
      description: 'Aucune collectivité connue',
    });
    expect(formServiceMock.reset).not.toHaveBeenCalled();
  });

  it('should fall back to the generic label when the error has no message', async () => {
    declarationsStoreMock.importHorsPlateforme.mockResolvedValue({
      status: 'error',
      error: new HttpErrorResponse({ status: 422, error: { detail: [] } }),
    });

    await submit(facade.form);

    expect(notificationMock.error).toHaveBeenCalledWith({
      label: "L'import du fichier a échoué.",
      description: undefined,
    });
  });

  it('should not call the API without payload', async () => {
    formServiceMock.getPayload.mockReturnValue(null);

    await submit(facade.form);

    expect(formServiceMock.getPayload).toHaveBeenCalled();
    expect(declarationsStoreMock.importHorsPlateforme).not.toHaveBeenCalled();
  });

  it('should expose the result rows with the motif labels', () => {
    declarationsStoreMock.lastImport.set(IMPORT_RESPONSE_FIXTURE);

    expect(facade.lignesRetenuesRows().map((row) => row.id)).toEqual([
      '200000158',
      '214900023',
    ]);
    expect(facade.lignesIgnoreesRows().map((row) => row.data.motifLabel)).toEqual([
      'Format incorrect (9 chiffres attendus)',
      'Collectivité introuvable',
    ]);
    expect(facade.doublons()).toEqual(['200000158']);
    expect(facade.opLabel()).toBe('200000172');
  });

  it('should clear the result and the form for a new import', () => {
    facade.newImport();

    expect(declarationsStoreMock.clearLastImport).toHaveBeenCalledTimes(1);
    expect(formServiceMock.reset).toHaveBeenCalled();
  });

  it('should remove the selected file', () => {
    facade.removeFile();

    expect(formServiceMock.clearFiles).toHaveBeenCalled();
  });
});
