import type { Mock } from 'vitest';
import { Clipboard } from '@angular/cdk/clipboard';
import { provideZonelessChangeDetection, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { NotificationService } from '@shared/components/notification/notification.service';
import { VERIFICATION_DETAIL_FIXTURE } from '@domains/admin/declarations-op-enfants/declarations-op-enfants.fixture';
import { VerificationPerimetreDetail } from '@domains/admin/declarations-op-enfants/declarations-op-enfants.models';
import { AdminVerificationsPerimetreStore } from '@domains/admin/declarations-op-enfants/verifications-perimetre.store';
import { AuthenticationStore } from '@domains/authentication/authentication.store';
import { VerificationPerimetreDetailFacade } from './verification-perimetre-detail.facade';
import { VerificationEnfantView } from './verification-perimetre-detail.model';
import { VerificationPerimetreDetailStore } from './verification-perimetre-detail.store';

const ENFANTS_ACTUELS: VerificationEnfantView[] = [
  {
    siren: '214900015',
    nom: 'Commune de Saumur',
    label: 'Commune de Saumur',
    diff: 'conserve',
  },
  { siren: '214900031', nom: null, label: 'SIREN non référencé', diff: 'retire' },
];
const ENFANTS: VerificationEnfantView[] = [
  {
    siren: '214900023',
    nom: "Commune d'Allonnes",
    label: "Commune d'Allonnes",
    diff: 'ajoute',
  },
  {
    siren: '214900015',
    nom: 'Commune de Saumur',
    label: 'Commune de Saumur',
    diff: 'conserve',
  },
];

function mockDownload(): { createObjectURL: Mock; downloads: string[] } {
  const downloads: string[] = [];
  const createObjectURL = vi.fn().mockReturnValue('blob:perimetre');
  vi.stubGlobal('URL', { ...window.URL, createObjectURL, revokeObjectURL: vi.fn() });
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
    this: HTMLAnchorElement,
  ) {
    downloads.push(this.download);
  });
  return { createObjectURL, downloads };
}

describe('VerificationPerimetreDetailFacade', () => {
  let facade: VerificationPerimetreDetailFacade;
  let notificationMock: { success: Mock; error: Mock };
  let verificationsStoreMock: { verifier: Mock; selectDeclaration: Mock };
  let copy: Mock;
  const detail = signal<VerificationPerimetreDetail | null>(VERIFICATION_DETAIL_FIXTURE);
  const canWriteAdministration = signal(false);

  beforeEach(() => {
    detail.set(VERIFICATION_DETAIL_FIXTURE);
    canWriteAdministration.set(false);
    notificationMock = {
      success: vi.fn().mockName('NotificationService.success'),
      error: vi.fn().mockName('NotificationService.error'),
    };
    verificationsStoreMock = {
      verifier: vi.fn().mockName('verifier'),
      selectDeclaration: vi.fn().mockName('selectDeclaration'),
    };
    copy = vi.fn().mockName('Clipboard.copy').mockReturnValue(true);

    TestBed.configureTestingModule({
      providers: [
        provideZonelessChangeDetection(),
        VerificationPerimetreDetailFacade,
        {
          provide: VerificationPerimetreDetailStore,
          useValue: {
            detail,
            isLoading: signal(false),
            hasError: signal(false),
            isVerifying: signal(false),
            opNom: signal('CA Saumur Val de Loire'),
            statut: signal(null),
            isAVerifier: signal(true),
            declarant: signal('Dupont Jeanne'),
            sourceLabel: signal('Import membre'),
            enfants: signal(ENFANTS),
            enfantsActuels: signal(ENFANTS_ACTUELS),
            nbAjoutes: signal(0),
            nbRetires: signal(0),
            nbAjoutesLabel: signal('0 collectivité ajoutée'),
            nbRetiresLabel: signal('0 collectivité retirée'),
          },
        },
        { provide: AdminVerificationsPerimetreStore, useValue: verificationsStoreMock },
        { provide: AuthenticationStore, useValue: { canWriteAdministration } },
        { provide: NotificationService, useValue: notificationMock },
        { provide: Clipboard, useValue: { copy } },
      ],
    });
    facade = TestBed.inject(VerificationPerimetreDetailFacade);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('should select the request to display', () => {
    facade.setDeclarationId('verif-1');

    expect(verificationsStoreMock.selectDeclaration).toHaveBeenCalledWith('verif-1');
  });

  it('should allow the verification with the global administration write permission', () => {
    expect(facade.canVerify()).toBe(false);
    canWriteAdministration.set(true);
    expect(facade.canVerify()).toBe(true);
  });

  it('should mark the displayed request as verified and notify', async () => {
    verificationsStoreMock.verifier.mockResolvedValue({ status: 'success', value: {} });

    await facade.verifier();

    expect(verificationsStoreMock.verifier).toHaveBeenCalledWith('verif-1');
    expect(notificationMock.success).toHaveBeenCalledWith({
      label: 'Demande vérifiée',
      description: 'Le périmètre de CA Saumur Val de Loire a été marqué comme vérifié.',
    });
  });

  it('should do nothing without a loaded detail', async () => {
    detail.set(null);

    await facade.verifier();

    expect(verificationsStoreMock.verifier).not.toHaveBeenCalled();
  });

  it('should explain a refused verification', async () => {
    verificationsStoreMock.verifier.mockResolvedValue({
      status: 'error',
      error: new HttpErrorResponse({ status: 400 }),
    });

    await facade.verifier();

    expect(notificationMock.error).toHaveBeenCalledWith({
      label: 'Le marquage « vérifié » a échoué.',
      description: 'Cette demande a déjà été vérifiée.',
    });
  });

  it('should copy the confirmed perimeter as spreadsheet columns and notify', () => {
    facade.copyPerimetre('confirme');

    expect(copy).toHaveBeenCalledWith(
      "SIREN\tNom\n214900023\tCommune d'Allonnes\n214900015\tCommune de Saumur",
    );
    expect(notificationMock.success).toHaveBeenCalledWith({
      label: 'Périmètre copié dans le presse-papiers',
    });
  });

  it('should copy the previous perimeter with an empty name for an unknown SIREN', () => {
    facade.copyPerimetre('precedent');

    expect(copy).toHaveBeenCalledWith(
      'SIREN\tNom\n214900015\tCommune de Saumur\n214900031\t',
    );
  });

  it('should explain a failed copy', () => {
    copy.mockReturnValue(false);

    facade.copyPerimetre('confirme');

    expect(notificationMock.success).not.toHaveBeenCalled();
    expect(notificationMock.error).toHaveBeenCalledWith({
      label: 'La copie du périmètre a échoué.',
    });
  });

  it('should download the confirmed perimeter as a CSV named after the OP parent', async () => {
    const { createObjectURL, downloads } = mockDownload();

    facade.exportPerimetreCsv('confirme');

    expect(downloads).toEqual([
      expect.stringMatching(/^perimetre-confirme_200000172_\d{2}-\d{2}-\d{4}\.csv$/),
    ]);
    const blob: Blob = createObjectURL.mock.calls[0][0];
    expect(blob.type).toBe('text/csv;charset=utf-8');
    const content = new TextDecoder('utf-8', { ignoreBOM: true }).decode(
      await blob.arrayBuffer(),
    );
    expect(content).toBe(
      "\uFEFFSIREN;Nom\r\n214900023;Commune d'Allonnes\r\n214900015;Commune de Saumur\r\n",
    );
  });

  it('should not download anything without a loaded detail', () => {
    const { downloads } = mockDownload();
    detail.set(null);

    facade.exportPerimetreCsv('precedent');

    expect(downloads).toEqual([]);
  });
});
