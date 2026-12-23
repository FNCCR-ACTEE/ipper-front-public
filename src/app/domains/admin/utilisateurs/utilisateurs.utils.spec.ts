import { AdminUser, UserOrganisation } from './utilisateurs.models';
import {
  getUserFullName,
  toOrganisationInfo,
  toUserGeneralInfo,
} from './utilisateurs.utils';

const user = {
  id: 'user-10',
  email: 'j.dupont@energy.com',
  nom: 'Dupont',
  prenom: 'Jean',
  createdAt: '2025-01-10T12:00:00.000Z',
} as AdminUser;

const organisation: UserOrganisation = {
  nom: 'CAPGEMINI TECHNOLOGY SERVICES',
  siret: '47976684200724',
  siren: '479766842',
  type: 'private',
};

describe('utilisateurs.utils', () => {
  describe('getUserFullName', () => {
    it('should put the first name before the last name', () => {
      expect(getUserFullName(user)).toBe('Jean Dupont');
    });
  });

  describe('toUserGeneralInfo', () => {
    it('should expose the identity and the formatted creation date', () => {
      expect(toUserGeneralInfo(user)).toEqual({
        nom: 'Dupont',
        prenom: 'Jean',
        email: 'j.dupont@energy.com',
        createdAtLabel: '10/01/2025',
      });
    });

    it('should show a dash when the creation date is unknown', () => {
      expect(toUserGeneralInfo({ ...user, createdAt: '' }).createdAtLabel).toBe('-');
    });
  });

  describe('toOrganisationInfo', () => {
    it('should flag a private organisation', () => {
      expect(toOrganisationInfo(organisation)).toEqual({
        nom: 'CAPGEMINI TECHNOLOGY SERVICES',
        siret: '47976684200724',
        isPrivate: true,
      });
    });

    it('should not flag a public or unresolved organisation as private', () => {
      expect(toOrganisationInfo({ ...organisation, type: 'public' }).isPrivate).toBe(
        false,
      );
      expect(toOrganisationInfo({ ...organisation, type: null }).isPrivate).toBe(false);
    });
  });
});
