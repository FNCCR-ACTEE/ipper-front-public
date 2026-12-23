import { inject, Injectable, signal } from '@angular/core';
import { apply, applyEach, required, schema, validate } from '@angular/forms/signals';
import { getMessageError } from '@shared/tools/error-messages';
import { BatimentFormSchema } from '@domains/batiment/batiment.schema';
import { applySiteNomRules } from './forms/site-rules.schema';
import { SiteFormModel } from './site-creation.models';

export const INITIAL_SITE_MODEL: SiteFormModel = {
  opId: '',
  nom: '',
  estVerifie: false,
  usagePrincipal: '',
  adressePrincipale: null,
  parcelles: [],
  batiments: [],
};

@Injectable()
export class SiteFormSchema {
  private readonly _batimentFormSchema = inject(BatimentFormSchema);

  public readonly model = signal<SiteFormModel>(INITIAL_SITE_MODEL);
  public readonly schema = schema<SiteFormModel>((p) => {
    required(p.opId);
    applySiteNomRules(p.nom);
    required(p.usagePrincipal, { message: getMessageError('ER_002') });
    required(p.adressePrincipale, { message: getMessageError('ER_002') });

    validate(p.parcelles, ({ value }) =>
      value().length === 0 ? { kind: 'parcellesRequired' } : null,
    );
    validate(p.batiments, ({ value }) =>
      value().some((batiment) => batiment.rnbs.length === 0)
        ? { kind: 'emptyBatiment' }
        : null,
    );
    validate(p.batiments, ({ value }) => {
      const noms = value()
        .map((batiment) => batiment.nom.trim().toLowerCase())
        .filter((nom) => nom.length > 0);
      return new Set(noms).size !== noms.length
        ? { kind: 'duplicateBatimentName' }
        : null;
    });
    // Les champs de chaque bâtiment doivent être valides pour pouvoir progresser
    // (cf. FormulaireBatimentsComponent, qui édite chaque bâtiment individuellement).
    applyEach(p.batiments, (batiment) => {
      apply(batiment, this._batimentFormSchema.schema);
      validate(batiment.nom, ({ value, valueOf }) => {
        const nom = value().trim().toLowerCase();
        if (!nom) return null;
        const homonymes = valueOf(p.batiments).filter(
          (b) => b.nom.trim().toLowerCase() === nom,
        );
        return homonymes.length > 1
          ? { kind: 'duplicateBatimentName', message: getMessageError('ER_021') }
          : null;
      });
    });
  });
}
