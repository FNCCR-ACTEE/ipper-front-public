import type { Mock } from 'vitest';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { submit } from '@angular/forms/signals';
import { NavigationService } from '@core/navigation/navigation.service';
import { ControleFichier } from '@domains/declarations-perimetre/declarations-perimetre.models';
import { DeclarationsPerimetreStore } from '@domains/declarations-perimetre/declarations-perimetre.store';
import { ModalService } from '@shared/components/modal/modal.service';
import { NotificationService } from '@shared/components/notification/notification.service';
import { ConfigurationPerimetreFacade } from './configuration-perimetre.facade';
import { ConfigurationPerimetreStore } from './configuration-perimetre.store';
import { RemplacerListeComponent } from './modals/remplacer-liste/remplacer-liste.component';

const OP_ID = '200000172';

const CONTROLE_FIXTURE: ControleFichier = {
  nbLignesRetenues: 1,
  lignesRetenues: [{ siren: '200000158', raisonSociale: 'CA Saumur Val de Loire' }],
  nbLignesIgnorees: 0,
  lignesIgnorees: [],
  doublons: [],
};

function buildFile(name = 'liste.csv', size = 10): File {
  const file = new File(['x'], name);
  Object.defineProperty(file, 'size', { value: size });
  return file;
}

describe('ConfigurationPerimetreFacade — remplacer la liste', () => {
  let facade: ConfigurationPerimetreFacade;
  let modalMock: { open: Mock; close: Mock; events: unknown; data: unknown };
  let perimetreStoreMock: {
    selectedOpId: ReturnType<typeof signal<string | null>>;
    op: ReturnType<typeof signal<{ id: string; nom: string } | null>>;
    children: ReturnType<typeof signal<unknown[]>>;
    enfantsCibles: ReturnType<typeof signal<string[]>>;
    searchQuery: ReturnType<typeof signal<string>>;
    declaree: ReturnType<typeof signal<boolean | null>>;
    isDeclarationStatusResolved: ReturnType<typeof signal<boolean>>;
    loadTree: Mock;
    setSearchQuery: Mock;
    validateDeclarationEnfants: Mock;
    reloadOpList: Mock;
  } & Record<string, unknown>;
  let declarationsStoreMock: {
    controleFichier: Mock;
    controleFichierIsPending: ReturnType<typeof signal<boolean>>;
    lastControle: ReturnType<typeof signal<ControleFichier | null>>;
    clearLastControle: Mock;
    reloadStatut: Mock;
  };
  let navigationMock: { navigate: Mock; goToPreviousMainPage: Mock };
  let notificationMock: { success: Mock; error: Mock };

  function dropFile(file: File): void {
    facade.remplacerListeForm.files().value.set([file]);
    TestBed.tick();
  }

  beforeEach(() => {
    navigationMock = { navigate: vi.fn(), goToPreviousMainPage: vi.fn() };
    notificationMock = { success: vi.fn(), error: vi.fn() };
    modalMock = {
      open: vi.fn().mockName('ModalService.open'),
      close: vi.fn().mockName('ModalService.close'),
      events: { next: vi.fn() },
      data: signal(undefined),
    };
    declarationsStoreMock = {
      controleFichier: vi
        .fn()
        .mockResolvedValue({ status: 'success', value: CONTROLE_FIXTURE })
        .mockName('controleFichier'),
      controleFichierIsPending: signal(false),
      lastControle: signal(null),
      clearLastControle: vi.fn().mockName('clearLastControle'),
      reloadStatut: vi.fn().mockName('reloadStatut'),
    };

    perimetreStoreMock = {
      selectedOpId: signal<string | null>(OP_ID),
      op: signal<{ id: string; nom: string } | null>({
        id: OP_ID,
        nom: 'CA Saumur Val de Loire',
      }),
      children: signal([]),
      enfantsCibles: signal([]),
      searchQuery: signal(''),
      declaree: signal<boolean | null>(false),
      isDeclarationStatusResolved: signal(true),
      loadTree: vi.fn().mockResolvedValue(undefined),
      setSearchQuery: vi.fn(),
      validateDeclarationEnfants: vi.fn().mockResolvedValue({ status: 'success' }),
      reloadOpList: vi.fn().mockResolvedValue(undefined),
    };

    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        ConfigurationPerimetreFacade,
        { provide: ConfigurationPerimetreStore, useValue: perimetreStoreMock },
        { provide: ModalService, useValue: modalMock },
        { provide: DeclarationsPerimetreStore, useValue: declarationsStoreMock },
        { provide: NavigationService, useValue: navigationMock },
        { provide: NotificationService, useValue: notificationMock },
      ],
    });

    facade = TestBed.inject(ConfigurationPerimetreFacade);
  });

  it('should open the modal with the title of the mockup', () => {
    facade.openRemplacerListeModal();

    expect(modalMock.open).toHaveBeenCalledWith(
      expect.objectContaining({
        component: RemplacerListeComponent,
        title: 'Remplacer la liste des collectivités',
      }),
    );
  });

  it('should download a template whose A1 cell is SIREN', async () => {
    const createObjectURL = vi.fn((blob: Blob) => `blob:${blob.type}`);
    URL.createObjectURL = createObjectURL as unknown as typeof URL.createObjectURL;
    URL.revokeObjectURL = vi.fn();
    const click = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(vi.fn());

    facade.downloadModeleSiren();

    const blob = createObjectURL.mock.calls[0][0];
    expect((await blob.text()).trim()).toContain('SIREN');
    expect(click).toHaveBeenCalled();
  });

  it("should keep « Valider l'import » unusable while no file is loaded", () => {
    expect(facade.fichier()).toBeNull();
    expect(facade.remplacerListeForm.files().errors()[0].kind).toBe('required');
  });

  it('should check the file and close the modal with its result', async () => {
    dropFile(buildFile());

    await submit(facade.remplacerListeForm);

    expect(declarationsStoreMock.controleFichier).toHaveBeenCalledWith(
      expect.objectContaining({ opId: OP_ID }),
    );
    expect(modalMock.close).toHaveBeenCalledWith(
      expect.objectContaining({ value: CONTROLE_FIXTURE }),
    );
  });

  it('should use the OP selected in the app, not the one derived from ProConnect', async () => {
    perimetreStoreMock.op.set(null);
    dropFile(buildFile());

    await submit(facade.remplacerListeForm);

    expect(declarationsStoreMock.controleFichier).toHaveBeenCalledWith(
      expect.objectContaining({ opId: OP_ID }),
    );
  });

  it('should surface an error rather than do nothing when no OP is selected', async () => {
    perimetreStoreMock.selectedOpId.set(null);
    dropFile(buildFile());

    await submit(facade.remplacerListeForm);

    expect(declarationsStoreMock.controleFichier).not.toHaveBeenCalled();
    expect(facade.controleError()).not.toBeNull();
    expect(modalMock.close).not.toHaveBeenCalled();
  });

  it('should close on an empty result too: 0 retained line is not an error', async () => {
    const empty: ControleFichier = {
      nbLignesRetenues: 0,
      lignesRetenues: [],
      nbLignesIgnorees: 2,
      lignesIgnorees: [{ valeur: '1234', motif: 'format_incorrect' }],
      doublons: [],
    };
    declarationsStoreMock.controleFichier.mockResolvedValue({
      status: 'success',
      value: empty,
    });
    dropFile(buildFile());

    await submit(facade.remplacerListeForm);

    expect(modalMock.close).toHaveBeenCalledWith(
      expect.objectContaining({ value: empty }),
    );
  });

  it('should keep the modal open and surface the error message when the check fails', async () => {
    declarationsStoreMock.controleFichier.mockResolvedValue({
      status: 'error',
      error: {
        status: 413,
        error: { message: 'Fichier trop volumineux une fois décompressé.' },
      },
    });
    dropFile(buildFile());

    await submit(facade.remplacerListeForm);

    expect(modalMock.close).not.toHaveBeenCalled();
    expect(facade.controleError()).toBe('Fichier trop volumineux une fois décompressé.');
  });

  it('should fall back to a generic message when the error carries none', async () => {
    declarationsStoreMock.controleFichier.mockResolvedValue({
      status: 'error',
      error: { status: 500, error: {} },
    });
    dropFile(buildFile());

    await submit(facade.remplacerListeForm);

    expect(facade.controleError()).toContain('Veuillez ré-essayer');
  });

  it('should clear the file and its error when the trash icon is used', async () => {
    declarationsStoreMock.controleFichier.mockResolvedValue({
      status: 'error',
      error: { status: 422, error: { message: 'Fichier illisible.' } },
    });
    dropFile(buildFile());
    await submit(facade.remplacerListeForm);

    facade.removeFichier();
    TestBed.tick();

    expect(facade.fichier()).toBeNull();
    expect(facade.controleError()).toBeNull();
  });

  it('should not call the API for a file refused locally', async () => {
    dropFile(buildFile('liste.pdf'));

    await submit(facade.remplacerListeForm);

    expect(declarationsStoreMock.controleFichier).not.toHaveBeenCalled();
  });

  it('should expose the import result mode only when a controle exists', () => {
    expect(facade.hasResultatImport()).toBe(false);

    declarationsStoreMock.lastControle.set(CONTROLE_FIXTURE);

    expect(facade.hasResultatImport()).toBe(true);
    expect(facade.nbRetenues()).toBe(1);
    expect(facade.lignesRetenues()[0].siren).toBe('200000158');
    expect(facade.hasLignesIgnorees()).toBe(false);
  });

  it('should filter the retained lines by search query', () => {
    declarationsStoreMock.lastControle.set({
      ...CONTROLE_FIXTURE,
      nbLignesRetenues: 2,
      lignesRetenues: [
        { siren: '200000158', raisonSociale: 'CA Saumur Val de Loire' },
        { siren: '200000289', raisonSociale: 'Doué-en-Anjou' },
      ],
    });

    expect(facade.lignesRetenuesFiltrees().length).toBe(2);

    perimetreStoreMock.searchQuery.set('doue');

    expect(facade.lignesRetenuesFiltrees().map((l) => l.siren)).toEqual(['200000289']);
  });

  it('should confirm with the retained SIRENs when an import result is present', async () => {
    declarationsStoreMock.lastControle.set(CONTROLE_FIXTURE);

    await facade.confirmDeclarationPerimetre();

    expect(perimetreStoreMock.validateDeclarationEnfants).toHaveBeenCalledWith([
      '200000158',
    ]);
    expect(declarationsStoreMock.clearLastControle).toHaveBeenCalled();
    expect(modalMock.close).toHaveBeenCalled();
  });

  it('should refresh the OP list so the sidebar reflects the new perimeter', async () => {
    declarationsStoreMock.lastControle.set(CONTROLE_FIXTURE);

    await facade.confirmDeclarationPerimetre();

    expect(perimetreStoreMock.reloadOpList).toHaveBeenCalled();
  });

  it('should reload the collectivités adhérentes status so the home banner disappears', async () => {
    declarationsStoreMock.lastControle.set(CONTROLE_FIXTURE);

    await facade.confirmDeclarationPerimetre();

    expect(declarationsStoreMock.reloadStatut).toHaveBeenCalled();
  });

  it('should confirm with all children when there is no import result', async () => {
    perimetreStoreMock.enfantsCibles.set(['111111111', '222222222']);

    await facade.confirmDeclarationPerimetre();

    expect(perimetreStoreMock.validateDeclarationEnfants).toHaveBeenCalledWith([
      '111111111',
      '222222222',
    ]);
    expect(declarationsStoreMock.clearLastControle).toHaveBeenCalled();
  });

  it('should clear the result and stay on the page on abandon', () => {
    facade.abandonResultatImport();

    expect(declarationsStoreMock.clearLastControle).toHaveBeenCalled();
    expect(perimetreStoreMock.setSearchQuery).toHaveBeenCalledWith('');
    expect(navigationMock.navigate).not.toHaveBeenCalled();
  });

  describe('liste vide (organisme sans collectivité, ex. Vincennes)', () => {
    it('should not allow confirming when the OP has no collectivité', () => {
      expect(facade.canConfirm()).toBe(false);

      perimetreStoreMock.enfantsCibles.set(['111111111']);

      expect(facade.canConfirm()).toBe(true);
    });

    it('should not call the API with an empty list (the back answers 422)', async () => {
      await facade.confirmDeclarationPerimetre();

      expect(perimetreStoreMock.validateDeclarationEnfants).not.toHaveBeenCalled();
      expect(notificationMock.error).not.toHaveBeenCalled();
      expect(navigationMock.navigate).not.toHaveBeenCalled();
      expect(facade.isDeclarationPending()).toBe(false);
    });

    it('should still confirm the lines kept by an import on an OP without collectivité', async () => {
      declarationsStoreMock.lastControle.set(CONTROLE_FIXTURE);

      await facade.confirmDeclarationPerimetre();

      expect(perimetreStoreMock.validateDeclarationEnfants).toHaveBeenCalledWith([
        '200000158',
      ]);
    });
  });

  describe('mode « Modifier » (IS-2105)', () => {
    const TOASTER_PLURIEL = {
      label: 'Périmètre mis à jour',
      description:
        '2 collectivités adhérentes. Les utilisateurs de CA Saumur Val de Loire y ont désormais accès.',
    };

    it('should reload the declaration status when the page loads, to avoid a cached mode', async () => {
      await facade.loadTree(OP_ID);

      expect(declarationsStoreMock.reloadStatut).toHaveBeenCalled();
      expect(perimetreStoreMock.loadTree).toHaveBeenCalledWith(OP_ID);
    });

    it('should fall back to the declaration flow when the status is unavailable', async () => {
      perimetreStoreMock.declaree.set(null);
      perimetreStoreMock.enfantsCibles.set(['111111111']);

      await facade.confirmDeclarationPerimetre();

      expect(facade.isEditMode()).toBe(false);
      expect(notificationMock.success).toHaveBeenCalledWith({
        description:
          'Votre habilitation a bien été enregistrée pour CA Saumur Val de Loire.',
      });
      expect(navigationMock.navigate).toHaveBeenCalledWith(['accueil']);
    });

    it('should not confirm while the status is loading', async () => {
      perimetreStoreMock.isDeclarationStatusResolved.set(false);
      perimetreStoreMock.enfantsCibles.set(['111111111']);

      expect(facade.canConfirm()).toBe(false);

      await facade.confirmDeclarationPerimetre();

      expect(perimetreStoreMock.validateDeclarationEnfants).not.toHaveBeenCalled();
      expect(notificationMock.success).not.toHaveBeenCalled();
    });

    it('should be in edit mode only when a user already declared the list', () => {
      expect(facade.isEditMode()).toBe(false);

      perimetreStoreMock.declaree.set(true);

      expect(facade.isEditMode()).toBe(true);
    });

    it('should show the « Périmètre mis à jour » toaster and go back to the previous page', async () => {
      perimetreStoreMock.declaree.set(true);
      perimetreStoreMock.enfantsCibles.set(['111111111', '222222222']);

      await facade.confirmDeclarationPerimetre();

      expect(perimetreStoreMock.validateDeclarationEnfants).toHaveBeenCalledWith([
        '111111111',
        '222222222',
      ]);
      expect(notificationMock.success).toHaveBeenCalledTimes(1);
      expect(notificationMock.success).toHaveBeenCalledWith(TOASTER_PLURIEL);
      expect(declarationsStoreMock.reloadStatut).toHaveBeenCalled();
      expect(navigationMock.goToPreviousMainPage).toHaveBeenCalled();
      expect(navigationMock.navigate).not.toHaveBeenCalled();
    });

    it('should use the singular in the toaster for a single collectivité', async () => {
      perimetreStoreMock.declaree.set(true);
      declarationsStoreMock.lastControle.set(CONTROLE_FIXTURE);

      await facade.confirmDeclarationPerimetre();

      expect(notificationMock.success).toHaveBeenCalledWith({
        label: 'Périmètre mis à jour',
        description:
          '1 collectivité adhérente. Les utilisateurs de CA Saumur Val de Loire y ont désormais accès.',
      });
    });

    it('should neither show a toaster nor leave the page when the declaration fails', async () => {
      perimetreStoreMock.declaree.set(true);
      perimetreStoreMock.enfantsCibles.set(['111111111']);
      perimetreStoreMock.validateDeclarationEnfants.mockResolvedValue({
        status: 'error',
      });

      await facade.confirmDeclarationPerimetre();

      expect(notificationMock.success).not.toHaveBeenCalled();
      expect(notificationMock.error).toHaveBeenCalledWith({
        description: "L'enregistrement du périmètre a échoué. Veuillez ré-essayer.",
      });
      expect(declarationsStoreMock.reloadStatut).not.toHaveBeenCalled();
      expect(navigationMock.goToPreviousMainPage).not.toHaveBeenCalled();
      expect(navigationMock.navigate).not.toHaveBeenCalled();
    });

    it('should go back to the previous page on « Quitter » in edit mode', () => {
      perimetreStoreMock.declaree.set(true);

      facade.exit();

      expect(navigationMock.goToPreviousMainPage).toHaveBeenCalled();
      expect(navigationMock.navigate).not.toHaveBeenCalled();
    });

    it('should keep the dashboard redirect on « Quitter » in declaration mode', () => {
      facade.exit();

      expect(navigationMock.navigate).toHaveBeenCalledWith(['accueil']);
      expect(navigationMock.goToPreviousMainPage).not.toHaveBeenCalled();
    });

    it('should keep the dashboard redirect and habilitation toaster in declaration mode', async () => {
      perimetreStoreMock.enfantsCibles.set(['111111111']);

      await facade.confirmDeclarationPerimetre();

      expect(navigationMock.navigate).toHaveBeenCalledWith(['accueil']);
      expect(navigationMock.goToPreviousMainPage).not.toHaveBeenCalled();
      expect(notificationMock.success).toHaveBeenCalledWith({
        description:
          'Votre habilitation a bien été enregistrée pour CA Saumur Val de Loire.',
      });
    });
  });
});
