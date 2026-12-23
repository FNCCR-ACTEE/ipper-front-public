import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { form } from '@angular/forms/signals';
import { ArmoireEclairage } from '@domains/pdls/models/armoire-eclairage.model';
import { AdresseBan } from '@domains/sites/site-creation.models';
import { ArmoireFormModel, EMPTY_ARMOIRE_FORM_MODEL } from './armoire-form.model';
import { armoireFormSchema } from './armoire-form.schema';
import {
  isArmoireCleared,
  toArmoireFormModel,
  toArmoirePayload,
} from './armoire-form.utils';

const ADRESSE: AdresseBan = {
  cleInteropBan: '49328_1234_00023',
  numero: 23,
  rep: null,
  nomVoie: 'Rue d’Orléans',
  codePostal: '49400',
  codeInsee: '49328',
  nomCommune: 'Saumur',
  position: { type: 'Point', coordinates: [-0.0761, 47.2597] },
};

describe('armoire form', () => {
  describe('toArmoirePayload', () => {
    it('should return null when neither name nor address is entered', () => {
      expect(toArmoirePayload(EMPTY_ARMOIRE_FORM_MODEL)).toBeNull();
    });

    it('should return null when the name is blank', () => {
      expect(toArmoirePayload({ nom: '   ', adresse: null })).toBeNull();
    });

    it('should send the trimmed name alone', () => {
      expect(toArmoirePayload({ nom: '  Armoire de la plage ', adresse: null })).toEqual({
        nom: 'Armoire de la plage',
        adressePrincipale: null,
      });
    });

    it('should send the BAN key of the address alone', () => {
      expect(toArmoirePayload({ nom: '', adresse: ADRESSE })).toEqual({
        nom: null,
        adressePrincipale: '49328_1234_00023',
      });
    });

    it('should send both name and address', () => {
      expect(toArmoirePayload({ nom: 'Mairie', adresse: ADRESSE })).toEqual({
        nom: 'Mairie',
        adressePrincipale: '49328_1234_00023',
      });
    });
  });

  describe('toArmoireFormModel', () => {
    it('should return an empty model without armoire', () => {
      expect(toArmoireFormModel(null)).toEqual(EMPTY_ARMOIRE_FORM_MODEL);
    });

    it('should map the name and the address of the armoire', () => {
      const armoire: ArmoireEclairage = {
        id: 'armoire-1',
        nom: 'Mairie',
        adressePrincipale: ADRESSE,
      };

      expect(toArmoireFormModel(armoire)).toEqual({ nom: 'Mairie', adresse: ADRESSE });
    });

    it('should map a missing name to an empty string', () => {
      const armoire: ArmoireEclairage = {
        id: 'armoire-1',
        nom: null,
        adressePrincipale: ADRESSE,
      };

      expect(toArmoireFormModel(armoire).nom).toBe('');
    });
  });

  describe('isArmoireCleared', () => {
    const armoire: ArmoireEclairage = {
      id: 'armoire-1',
      nom: 'Mairie',
      adressePrincipale: null,
    };

    it('should be true when both fields of an existing armoire are emptied', () => {
      expect(isArmoireCleared(armoire, { nom: '  ', adresse: null })).toBe(true);
    });

    it('should be false while the armoire keeps a name or an address', () => {
      expect(isArmoireCleared(armoire, { nom: 'Mairie', adresse: null })).toBe(false);
      expect(isArmoireCleared(armoire, { nom: '', adresse: ADRESSE })).toBe(false);
    });

    it('should be false without existing armoire', () => {
      expect(isArmoireCleared(null, EMPTY_ARMOIRE_FORM_MODEL)).toBe(false);
    });
  });

  describe('armoireFormSchema', () => {
    const createForm = (model: ArmoireFormModel) =>
      TestBed.runInInjectionContext(() => form(signal(model), armoireFormSchema));

    it('should be valid when both fields are empty', () => {
      expect(createForm(EMPTY_ARMOIRE_FORM_MODEL)().valid()).toBe(true);
    });

    it('should reject a name longer than 255 characters', () => {
      const armoireForm = createForm({ nom: 'a'.repeat(256), adresse: null });

      expect(armoireForm.nom().errors()[0]?.message).toBe(
        'Le champ ne peut pas dépasser 255 caractères.',
      );
    });

    it('should reject forbidden special characters in the name', () => {
      const armoireForm = createForm({ nom: '=SUM(A1)', adresse: null });

      expect(armoireForm.nom().errors()[0]?.kind).toBe('forbiddenSpecialChars');
    });
  });
});
