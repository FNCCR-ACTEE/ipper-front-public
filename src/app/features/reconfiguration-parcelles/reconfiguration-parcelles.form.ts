import { computed, inject, Injectable, signal } from '@angular/core';
import { form } from '@angular/forms/signals';
import { Batiment } from '@domains/batiment/batiment.model';
import { BatimentFormUtils } from '@domains/batiment/batiment-form.utils';
import { SiteFormModel } from '@domains/sites/site-creation.models';
import { INITIAL_SITE_MODEL, SiteFormSchema } from '@domains/sites/site-creation.schema';
import { Site } from '@domains/sites/sites.models';
import {
  AdresseSelection,
  adresseSelectionFromSite,
} from '@features/identite-site/models/identite-site-form.model';

@Injectable()
export class ReconfigurationParcellesFormService {
  private readonly _siteSchema = inject(SiteFormSchema);

  private readonly _model = signal<SiteFormModel>(INITIAL_SITE_MODEL);
  private readonly _initialParcelles = signal<string[]>([]);
  private readonly _initialAdresse = signal<AdresseSelection | null>(null);
  private readonly _adresseClearedByParcelleRemoval = signal(false);

  public readonly form = form(this._model, this._siteSchema.schema);

  public readonly parcelles = computed(() => this._model().parcelles);
  public readonly initialParcelles = this._initialParcelles.asReadonly();
  public readonly batiments = computed(() => this._model().batiments);
  /** L'adresse principale a été vidée par une suppression de parcelle et n'a pas encore été remplacée. */
  public readonly adresseUpdateRequired = computed(
    () =>
      this._adresseClearedByParcelleRemoval() &&
      this.form.adressePrincipale().value() === null,
  );

  public hydrate(site: Site, batiments: Batiment[]): void {
    const parcelles = site.parcelles.map((parcelle) => parcelle.referenceCadastrale);
    const adressePrincipale = adresseSelectionFromSite(site);
    this._initialParcelles.set(parcelles);
    this._initialAdresse.set(adressePrincipale);
    this._adresseClearedByParcelleRemoval.set(false);
    this._model.set({
      opId: site.opId,
      nom: site.nom,
      estVerifie: site.estVerifie,
      usagePrincipal: site.usagePrincipal ?? '',
      adressePrincipale,
      parcelles,
      batiments: batiments.map((batiment) =>
        BatimentFormUtils.toBatimentFormModel(batiment),
      ),
    });
    this.form().reset();
  }

  public addParcelle(reference: string): void {
    this.form
      .parcelles()
      .value.update((parcelles) =>
        parcelles.includes(reference) ? parcelles : [...parcelles, reference],
      );
  }

  /**
   * Rétablit une parcelle pré-existante. Une fois toutes les parcelles initiales
   * rétablies, l'adresse principale d'origine est restaurée si elle avait été vidée
   * par une suppression et n'a pas été remplacée depuis.
   */
  public restoreParcelle(reference: string): void {
    this.addParcelle(reference);
    const parcelles = new Set(this.parcelles());
    const allInitialRestored = this._initialParcelles().every((parcelle) =>
      parcelles.has(parcelle),
    );
    if (allInitialRestored && this.adresseUpdateRequired()) {
      this.form.adressePrincipale().value.set(this._initialAdresse());
      this._adresseClearedByParcelleRemoval.set(false);
    }
  }

  public removeParcelle(reference: string): void {
    this.form
      .parcelles()
      .value.update((parcelles) =>
        parcelles.filter((parcelle) => parcelle !== reference),
      );
    const adressePrincipale = this.form.adressePrincipale().value;
    if (adressePrincipale() !== null) {
      this._adresseClearedByParcelleRemoval.set(true);
      adressePrincipale.set(null);
    }
  }
}
