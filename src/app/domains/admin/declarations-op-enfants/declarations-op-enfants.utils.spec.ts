import { HttpErrorResponse } from '@angular/common/http';
import { VERIFICATION_FIXTURE } from './declarations-op-enfants.fixture';
import {
  formatDeclarant,
  getOpLabel,
  getSourceLabel,
  getVerificationStatutOption,
  verifierErrorNotification,
  verifierSuccessNotification,
} from './declarations-op-enfants.utils';

describe('declarations-op-enfants utils', () => {
  describe('formatDeclarant', () => {
    it('should join the last name and the first name', () => {
      expect(formatDeclarant(VERIFICATION_FIXTURE)).toBe('Dupont Jeanne');
    });

    it('should fall back to the email, then a dash, without a name', () => {
      const noName = {
        ...VERIFICATION_FIXTURE,
        declaredByNom: null,
        declaredByPrenom: null,
      };

      expect(formatDeclarant(noName)).toBe('jeanne.dupont@saumur.fr');
      expect(formatDeclarant({ ...noName, declaredByEmail: null })).toBe('-');
    });
  });

  it('should label the OP by its name, or its SIREN when unknown', () => {
    expect(getOpLabel(VERIFICATION_FIXTURE)).toBe('CA Saumur Val de Loire');
    expect(getOpLabel({ ...VERIFICATION_FIXTURE, opNom: null })).toBe('200000172');
  });

  it('should label the source', () => {
    expect(getSourceLabel('banatic')).toBe('Liste Banatic confirmée');
    expect(getSourceLabel('import_ipper_hors_plateforme')).toBe(
      'Import IPPER hors plateforme',
    );
  });

  it('should describe a verification status with its badge', () => {
    expect(getVerificationStatutOption('verifie')).toMatchObject({
      label: 'Vérifié',
      iconName: 'checkmark',
    });
    expect(getVerificationStatutOption('a_verifier').label).toBe('À vérifier');
  });

  it('should build the success notification', () => {
    expect(verifierSuccessNotification('CA Saumur Val de Loire')).toEqual({
      label: 'Demande vérifiée',
      description: 'Le périmètre de CA Saumur Val de Loire a été marqué comme vérifié.',
    });
  });

  describe('verifierErrorNotification', () => {
    const describeStatus = (status: number): string | undefined =>
      verifierErrorNotification(
        new HttpErrorResponse({ status, error: { message: 'Demande introuvable' } }),
      ).description;

    it('should explain a 403 error', () => {
      expect(describeStatus(403)).toBe(
        "Vous n'avez pas les droits pour vérifier une demande.",
      );
    });

    it('should explain a 400 error', () => {
      expect(describeStatus(400)).toBe('Cette demande a déjà été vérifiée.');
    });

    it('should relay the back message of another HTTP error', () => {
      expect(describeStatus(404)).toBe('Demande introuvable');
    });

    it('should only keep the generic label on an unknown error', () => {
      expect(verifierErrorNotification(new Error('network'))).toEqual({
        label: 'Le marquage « vérifié » a échoué.',
        description: undefined,
      });
    });
  });
});
