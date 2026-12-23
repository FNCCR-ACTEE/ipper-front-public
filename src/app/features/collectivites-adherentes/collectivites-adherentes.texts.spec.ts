import {
  sentInvitationLabel,
  notifyAdminsLabel,
  adminsNotifiedToast,
  declareButtonLabel,
  undeclaredAdminText,
  pendingAdminsTitle,
  collectivitesCountLabel,
  managedListLabel,
} from './collectivites-adherentes.texts';

const ORGA = 'Saumur Agglomération';

describe('collectivités adhérentes — textes', () => {
  describe('admin, non déclaré (texte)', () => {
    it('mentions the other users when there are several', () => {
      expect(undeclaredAdminText(ORGA, 5)).toBe(
        'Tant que ce périmètre n’est pas déclaré, vous et les 5 autres utilisateurs de Saumur Agglomération n’avez accès qu’à Saumur Agglomération. La liste est pré-remplie à partir de la base Banatic : il vous reste à la vérifier.',
      );
    });

    it('uses the singular with one other user', () => {
      expect(undeclaredAdminText(ORGA, 1)).toContain(
        'vous et l’autre utilisateur de Saumur Agglomération n’avez accès',
      );
    });

    it('only mentions the admin when alone', () => {
      expect(undeclaredAdminText(ORGA, 0)).toContain(
        'Tant que ce périmètre n’est pas déclaré, vous n’avez accès qu’à Saumur Agglomération.',
      );
    });
  });

  describe('admin, non déclaré (bouton)', () => {
    it('depends on the format', () => {
      expect(declareButtonLabel('page')).toBe('Déclarer les collectivités');
      expect(declareButtonLabel('drawer')).toBe('Déclarer les collectivités adhérentes');
    });
  });

  describe('membre, non déclaré, avec admin (singulier / pluriel)', () => {
    it('title', () => {
      expect(pendingAdminsTitle(ORGA, 1)).toBe(
        'L’administrateur de Saumur Agglomération n’a pas encore déclaré les collectivités adhérentes',
      );
      expect(pendingAdminsTitle(ORGA, 3)).toBe(
        'Les administrateurs de Saumur Agglomération n’ont pas encore déclaré les collectivités adhérentes',
      );
    });

    it('button', () => {
      expect(notifyAdminsLabel(1)).toBe('Notifier votre administrateur');
      expect(notifyAdminsLabel(2)).toBe('Notifier vos administrateurs');
    });

    it('success toaster', () => {
      expect(adminsNotifiedToast(ORGA, 1)).toEqual({
        label: 'Administrateur notifié',
        description:
          'Un e-mail a été envoyé à votre administrateur pour lui demander de déclarer les collectivités adhérentes de Saumur Agglomération.',
      });
      expect(adminsNotifiedToast(ORGA, 3)).toEqual({
        label: 'Administrateurs notifiés',
        description:
          'Un e-mail a été envoyé à vos 3 administrateurs pour leur demander de déclarer les collectivités adhérentes de Saumur Agglomération.',
      });
    });
  });

  describe('membre, non déclaré, sans admin (invitation envoyée)', () => {
    it('names the author and formats the date', () => {
      expect(
        sentInvitationLabel({
          email: 'sandra.kl@saumur-agglomeration.fr',
          createdAt: '2026-11-02T10:00:00Z',
          proposedBy: { prenom: 'Kristof', nom: 'Sona' },
        }),
      ).toBe(
        'Invitation envoyée par Kristof Sona le 02/11/2026 à sandra.kl@saumur-agglomeration.fr',
      );
    });

    it('omits the author when the account was deleted', () => {
      expect(
        sentInvitationLabel({
          email: 'a@b.fr',
          createdAt: '2026-11-02T10:00:00Z',
          proposedBy: null,
        }),
      ).toBe('Invitation envoyée le 02/11/2026 à a@b.fr');
    });
  });
});

describe('collectivités adhérentes — barre du drawer', () => {
  it.each([
    [0, '0 collectivité adhérente'],
    [1, '1 collectivité adhérente'],
    [34, '34 collectivités adhérentes'],
  ])('counts %i collectivités', (count, label) => {
    expect(collectivitesCountLabel(count)).toBe(label);
  });

  it.each([
    [0, 'Liste gérée par votre organisme'],
    [1, 'Liste gérée par votre administrateur'],
    [2, 'Liste gérée par vos administrateurs'],
  ])('names the list managers with %i administrators', (adminCount, label) => {
    expect(managedListLabel(adminCount)).toBe(label);
  });
});
