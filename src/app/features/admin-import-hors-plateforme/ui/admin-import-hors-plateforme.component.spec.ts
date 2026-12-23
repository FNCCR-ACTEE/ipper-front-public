import type { Mock } from 'vitest';
import { ApplicationRef, provideZonelessChangeDetection, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { fireEvent, render, screen } from '@testing-library/angular';
import { NotificationService } from '@shared/components/notification/notification.service';
import { IMPORT_RESPONSE_FIXTURE } from '@domains/admin/declarations-op-enfants/declarations-op-enfants.fixture';
import { ImportHorsPlateformeResponse } from '@domains/admin/declarations-op-enfants/declarations-op-enfants.models';
import { AdminDeclarationsOpEnfantsStore } from '@domains/admin/declarations-op-enfants/declarations-op-enfants.store';
import { AdminImportHorsPlateformeComponent } from './admin-import-hors-plateforme.component';

const whenStable = () => TestBed.inject(ApplicationRef).whenStable();

describe('AdminImportHorsPlateformeComponent', () => {
  let declarationsStoreMock: {
    lastImport: ReturnType<typeof signal<ImportHorsPlateformeResponse | null>>;
    importHorsPlateformeIsPending: ReturnType<typeof signal<boolean>>;
    importHorsPlateforme: Mock;
    clearLastImport: Mock;
  };

  async function renderComponent(): Promise<void> {
    await render(AdminImportHorsPlateformeComponent, {
      providers: [
        provideZonelessChangeDetection(),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: NotificationService, useValue: { success: vi.fn(), error: vi.fn() } },
      ],
      // Le store domaine est fourni par le composant : on le remplace à ce niveau.
      componentProviders: [
        { provide: AdminDeclarationsOpEnfantsStore, useValue: declarationsStoreMock },
      ],
    });
    await whenStable();
  }

  beforeEach(() => {
    declarationsStoreMock = {
      lastImport: signal(null),
      importHorsPlateformeIsPending: signal(false),
      importHorsPlateforme: vi.fn().mockName('importHorsPlateforme'),
      clearLastImport: vi.fn().mockName('clearLastImport'),
    };
  });

  it('should display the section heading and the import form', async () => {
    await renderComponent();

    expect(
      screen.getByRole('heading', { name: 'Importer un fichier reçu hors plateforme' }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText(/SIREN de l'OP parent/)).toBeInTheDocument();
    expect(screen.getByText(/remplace tout le périmètre/)).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /Importer et remplacer le périmètre/ }),
    ).toBeDisabled();
  });

  it('should display the result of the last import', async () => {
    await renderComponent();
    declarationsStoreMock.lastImport.set(IMPORT_RESPONSE_FIXTURE);
    await whenStable();

    expect(screen.getByText('perimetre.csv')).toBeInTheDocument();
    expect(screen.getByText('Jeanne Dupont')).toBeInTheDocument();
    expect(screen.getByText('CA Saumur Val de Loire')).toBeInTheDocument();
    expect(screen.getByText('Collectivité introuvable')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Doublons' })).toBeInTheDocument();
  });

  it('should go back to the form for a new import', async () => {
    await renderComponent();
    declarationsStoreMock.lastImport.set(IMPORT_RESPONSE_FIXTURE);
    await whenStable();

    fireEvent.click(screen.getByRole('button', { name: /Nouvel import/ }));

    expect(declarationsStoreMock.clearLastImport).toHaveBeenCalledTimes(1);
  });
});
