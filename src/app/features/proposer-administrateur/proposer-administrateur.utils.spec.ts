import {
  ProposeAdminFailure,
  ProposeAdminStatus,
} from '@domains/admin-propositions/admin-propositions.models';
import {
  proposeAdminAdministratorFoundMessage,
  proposeAdminErrorMessage,
  proposeAdminFailureMessage,
  proposeAdminPartialFailureMessage,
  proposeAdminRejectedMessage,
  proposeAdminSuccess,
} from './proposer-administrateur.utils';

describe('proposer-administrateur utils', () => {
  describe('proposeAdminSuccess', () => {
    it('should name the invited person for a single address', () => {
      expect(proposeAdminSuccess(['maire@commune.fr'], 'Saumur Agglomération')).toEqual({
        label: 'Invitation envoyée',
        description:
          'maire@commune.fr est invité·e à devenir administrateur de Saumur Agglomération.',
      });
    });

    it('should count the invitations for several addresses', () => {
      expect(
        proposeAdminSuccess(
          ['maire@commune.fr', 'dgs@commune.fr', 'dst@commune.fr'],
          'Saumur Agglomération',
        ),
      ).toEqual({
        label: '3 invitations envoyées',
        description:
          'Les personnes invitées ont reçu un e-mail pour devenir administrateur de Saumur Agglomération.',
      });
    });
  });

  it('should word the total failure in the singular or the plural', () => {
    expect(proposeAdminFailureMessage(1)).toBe(
      'L’invitation n’a pas pu être envoyée. Merci de réessayer.',
    );
    expect(proposeAdminFailureMessage(2)).toBe(
      'Les invitations n’ont pas pu être envoyées. Merci de réessayer.',
    );
  });

  it('should name the failed addresses of a partial failure', () => {
    expect(proposeAdminPartialFailureMessage(['dgs@commune.fr'])).toBe(
      'L’invitation n’a pas pu être envoyée à dgs@commune.fr. Merci de réessayer.',
    );
    expect(proposeAdminPartialFailureMessage(['dgs@commune.fr', 'dst@commune.fr'])).toBe(
      'Les invitations n’ont pas pu être envoyées à dgs@commune.fr, dst@commune.fr. Merci de réessayer.',
    );
  });

  it('should explain that the organisme now has an administrator', () => {
    expect(proposeAdminAdministratorFoundMessage('Saumur Agglomération')).toBe(
      'Saumur Agglomération a désormais un administrateur : l’invitation n’est plus nécessaire.',
    );
  });

  it('should ask to check the addresses when the server rejects them', () => {
    expect(proposeAdminRejectedMessage(1)).toBe(
      'L’invitation n’a pas pu être envoyée. Vérifiez l’adresse saisie.',
    );
    expect(proposeAdminRejectedMessage(2)).toBe(
      'Les invitations n’ont pas pu être envoyées. Vérifiez les adresses saisies.',
    );
  });

  it.each<[ProposeAdminFailure['status'], string]>([
    [
      ProposeAdminStatus.PARTIALLY_FAILED,
      'L’invitation n’a pas pu être envoyée à dgs@commune.fr. Merci de réessayer.',
    ],
    [
      ProposeAdminStatus.ADMINISTRATOR_FOUND,
      'Saumur Agglomération a désormais un administrateur : l’invitation n’est plus nécessaire.',
    ],
    [
      ProposeAdminStatus.REJECTED,
      'L’invitation n’a pas pu être envoyée. Vérifiez l’adresse saisie.',
    ],
    [
      ProposeAdminStatus.FAILED,
      'L’invitation n’a pas pu être envoyée. Merci de réessayer.',
    ],
  ])('should word the outcome %s', (status, message) => {
    expect(
      proposeAdminErrorMessage(
        { status, emails: ['dgs@commune.fr'] },
        'Saumur Agglomération',
      ),
    ).toBe(message);
  });
});
