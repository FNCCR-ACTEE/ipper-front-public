import { inject, Injectable, InjectionToken, signal } from '@angular/core';
import { form, readonly, required } from '@angular/forms/signals';
import { applySiteNomRules } from '@domains/sites/forms/site-rules.schema';
import { Site } from '@domains/sites/sites.models';
import {
  adresseSelectionFromSite,
  IdentiteSiteFormModel,
} from '@features/identite-site/models/identite-site-form.model';
import { getMessageError } from '@shared/tools/error-messages';

export interface IdentiteSiteFormOptions {
  requireAdresse?: boolean;
  requireUsage?: boolean;
}

export const IDENTITE_SITE_FORM_OPTIONS = new InjectionToken<IdentiteSiteFormOptions>(
  'IDENTITE_SITE_FORM_OPTIONS',
);

const EMPTY_MODEL: IdentiteSiteFormModel = {
  nom: '',
  adresse: null,
  usagePrincipal: null,
};

@Injectable()
export class IdentiteSiteFormService {
  private readonly _options = inject(IDENTITE_SITE_FORM_OPTIONS, { optional: true });
  private readonly _readonly = signal(true);
  private readonly _model = signal<IdentiteSiteFormModel>(EMPTY_MODEL);

  public readonly siteForm = form(this._model, (path) => {
    applySiteNomRules(path.nom);
    required(path.adresse, {
      when: () => Boolean(this._options?.requireAdresse),
      message: getMessageError('ER_002'),
    });
    required(path.usagePrincipal, {
      when: () => Boolean(this._options?.requireUsage),
      message: getMessageError('ER_002'),
    });
    readonly(path, () => this._readonly());
  });

  public setReadonly(value: boolean): void {
    this._readonly.set(value);
  }

  public hydrateData(siteData: Site): void {
    this._model.set({
      nom: siteData.nom,
      adresse: adresseSelectionFromSite(siteData),
      usagePrincipal: siteData.usagePrincipal,
    });
    this.siteForm().reset();
  }

  public markAllAsTouched(): void {
    this.siteForm.nom().markAsTouched();
    this.siteForm.adresse().markAsTouched();
    this.siteForm.usagePrincipal().markAsTouched();
  }
}
