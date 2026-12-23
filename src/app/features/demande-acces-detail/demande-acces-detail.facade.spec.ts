import { provideZonelessChangeDetection, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { NotificationService } from '@shared/components/notification/notification.service';
import { ModalService } from '@shared/components/modal/modal.service';
import { DemandeAccesDetailFacade } from './demande-acces-detail.facade';
import { DemandeRattachementView } from './demande-acces-detail.model';
import { DemandeAccesDetailStore } from './demande-acces-detail.store';
import { RefusDemandeModalComponent } from './ui/refus-demande-modal/refus-demande-modal.component';

const demande: DemandeRattachementView = {
  id: 'priv-1',
  dateDemandeLabel: '22/08/2026',
  collectivite: 'Métropole de Lille',
  siren: '245900410',
  responsablePrenom: null,
  responsableNom: null,
  responsableEmail: null,
  contexteMission: null,
  selectedRole: 'editor',
  permissionRows: [],
};

describe('DemandeAccesDetailFacade', () => {
  let facade: DemandeAccesDetailFacade;
  const acceptDemande = vi.fn().mockName('DemandeAccesDetailStore.acceptDemande');
  const refuseDemande = vi.fn().mockName('DemandeAccesDetailStore.refuseDemande');
  const open = vi.fn().mockName('ModalService.open');
  const success = vi.fn().mockName('NotificationService.success');
  const error = vi.fn().mockName('NotificationService.error');
  const warning = vi.fn().mockName('NotificationService.warning');

  beforeEach(() => {
    acceptDemande.mockReset();
    refuseDemande.mockReset();
    open.mockReset();
    success.mockReset();
    error.mockReset();
    warning.mockReset();

    TestBed.configureTestingModule({
      providers: [
        provideZonelessChangeDetection(),
        DemandeAccesDetailFacade,
        {
          provide: DemandeAccesDetailStore,
          useValue: {
            acceptDemande,
            refuseDemande,
            generalInfo: signal({ email: 'j.dupont@energy.com' }),
          },
        },
        { provide: NotificationService, useValue: { success, error, warning } },
        {
          provide: ModalService,
          useValue: { open, close: vi.fn(), data: signal(undefined) },
        },
      ],
    });
    facade = TestBed.inject(DemandeAccesDetailFacade);
  });

  it('should notify the success with the collectivite of the accepted demande', async () => {
    acceptDemande.mockResolvedValue('success');

    await facade.acceptDemande(demande);

    expect(acceptDemande).toHaveBeenCalledWith('priv-1');
    expect(success).toHaveBeenCalledWith({
      description:
        'La demande de rattachement à Métropole de Lille a été validée avec succès.',
    });
    expect(error).not.toHaveBeenCalled();
  });

  it('should notify the failure with the collectivite of the demande', async () => {
    acceptDemande.mockResolvedValue('error');

    await facade.acceptDemande(demande);

    expect(error).toHaveBeenCalledWith({
      description:
        "La demande de rattachement à Métropole de Lille n'a pas pu être validée.",
    });
    expect(success).not.toHaveBeenCalled();
  });

  it('should warn that the user already has access to the organisme', async () => {
    acceptDemande.mockResolvedValue('conflict');

    await facade.acceptDemande(demande);

    expect(warning).toHaveBeenCalledWith({
      description: 'Le membre a déjà accès à cet organisme',
    });
    expect(success).not.toHaveBeenCalled();
    expect(error).not.toHaveBeenCalled();
  });

  it('should not notify an ignored demande', async () => {
    acceptDemande.mockResolvedValue('ignored');

    await facade.acceptDemande(demande);

    expect(success).not.toHaveBeenCalled();
    expect(error).not.toHaveBeenCalled();
  });

  describe('refuseDemande', () => {
    const motif = 'Collectivité hors périmètre';

    it('should open the refusal modal with the collectivite, its SIREN and the user email', async () => {
      open.mockResolvedValue(undefined);

      await facade.refuseDemande(demande);

      expect(open).toHaveBeenCalledWith(
        expect.objectContaining({
          type: 'open',
          component: RefusDemandeModalComponent,
          title: 'Refuser la demande de rattachement',
          data: {
            collectivite: 'Métropole de Lille',
            siren: '245900410',
            email: 'j.dupont@energy.com',
          },
        }),
      );
    });

    it('should leave the demande untouched when the modal is cancelled', async () => {
      open.mockResolvedValue(undefined);

      await facade.refuseDemande(demande);

      expect(refuseDemande).not.toHaveBeenCalled();
      expect(success).not.toHaveBeenCalled();
      expect(error).not.toHaveBeenCalled();
    });

    it('should refuse the demande with the motif and notify the success', async () => {
      open.mockResolvedValue(motif);
      refuseDemande.mockResolvedValue('success');

      await facade.refuseDemande(demande);

      expect(refuseDemande).toHaveBeenCalledWith('priv-1', motif);
      expect(success).toHaveBeenCalledWith({
        description:
          'La demande de rattachement à Métropole de Lille a été refusée avec succès.',
      });
      expect(error).not.toHaveBeenCalled();
    });

    it('should notify the failure with the collectivite of the demande', async () => {
      open.mockResolvedValue(motif);
      refuseDemande.mockResolvedValue('error');

      await facade.refuseDemande(demande);

      expect(error).toHaveBeenCalledWith({
        description:
          "La demande de rattachement à Métropole de Lille n'a pas pu être refusée.",
      });
      expect(success).not.toHaveBeenCalled();
    });

    it('should not notify an ignored demande', async () => {
      open.mockResolvedValue(motif);
      refuseDemande.mockResolvedValue('ignored');

      await facade.refuseDemande(demande);

      expect(success).not.toHaveBeenCalled();
      expect(error).not.toHaveBeenCalled();
    });
  });
});
