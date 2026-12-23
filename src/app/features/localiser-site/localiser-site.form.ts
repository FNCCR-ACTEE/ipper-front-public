import { Injectable, signal } from '@angular/core';
import { disabled, form, minLength, required } from '@angular/forms/signals';
import { MultiPolygon } from 'geojson';
import { AdresseSelection } from '@features/identite-site/models/identite-site-form.model';

export interface LocaliserSiteFormModel {
  id: string;
  parcelles: string[];
  adressePrincipale: AdresseSelection | null;
  emprise: MultiPolygon | null;
}

const EMPTY_FORM_MODEL: LocaliserSiteFormModel = {
  id: '',
  parcelles: [],
  adressePrincipale: null,
  emprise: null,
};

@Injectable()
export class LocaliserSiteForm {
  public readonly model = signal<LocaliserSiteFormModel>(EMPTY_FORM_MODEL);

  public readonly form = form(this.model, (p) => {
    required(p.id);
    minLength(p.parcelles, 1);
    required(p.adressePrincipale);
    required(p.emprise);
    disabled(p.adressePrincipale, ({ valueOf }) => valueOf(p.parcelles).length === 0);
  });

  public reset(id?: string): void {
    this.model.set(EMPTY_FORM_MODEL);
    if (id) {
      this.model.update((m) => ({ ...m, id }));
    }
  }

  public setParcelles(parcelles: string[]): void {
    this.model.update((m) => ({
      ...m,
      parcelles,
      ...(parcelles.length === 0 ? { adressePrincipale: null, emprise: null } : {}),
    }));
  }

  public setAdressePrincipale(adressePrincipale: AdresseSelection | null): void {
    this.model.update((m) => ({ ...m, adressePrincipale }));
  }

  public setEmprise(emprise: MultiPolygon | null): void {
    this.model.update((m) => ({ ...m, emprise }));
  }
}
