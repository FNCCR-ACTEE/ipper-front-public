import { computed, inject, Injectable, linkedSignal, signal } from '@angular/core';
import { form } from '@angular/forms/signals';
import { AdressesUtils } from '@domains/adresses/adresses.utils';
import { Batiment, BatimentFormModel } from '@domains/batiment/batiment.model';
import { BatimentFormUtils } from '@domains/batiment/batiment-form.utils';
import { SiteFormModel } from '@domains/sites/site-creation.models';
import { INITIAL_SITE_MODEL, SiteFormSchema } from '@domains/sites/site-creation.schema';
import { Site } from '@domains/sites/sites.models';
import { adresseSelectionFromSite } from '@features/identite-site/models/identite-site-form.model';

@Injectable()
export class ReconfigurationBatimentFormService {
  private readonly _siteSchema = inject(SiteFormSchema);

  private readonly _model = signal<SiteFormModel>(INITIAL_SITE_MODEL);
  private readonly _initialModel = signal<SiteFormModel>(INITIAL_SITE_MODEL);
  private readonly _importAdresseByBatimentId = signal(new Map<string, string>());

  public readonly form = form(this._model, this._siteSchema.schema);

  public readonly batiments = computed(() => this._model().batiments);
  public readonly initialModel = this._initialModel.asReadonly();
  public readonly initialBatiments = computed(() => this._initialModel().batiments);
  public readonly importAdresseByBatimentId =
    this._importAdresseByBatimentId.asReadonly();

  public readonly modifiedBatimentIds = computed(() =>
    BatimentFormUtils.modifiedBatimentIds(this.initialBatiments(), this.batiments()),
  );

  public readonly newBatimentIds = computed(() =>
    BatimentFormUtils.newBatimentIds(this.initialBatiments(), this.batiments()),
  );

  public readonly buildingColors = linkedSignal<string[], Map<string, string>>({
    source: () => this.batiments().map((batiment) => batiment.id),
    computation: (ids, previous) => BatimentFormUtils.assignColors(ids, previous?.value),
  });

  public hydrate(site: Site, batiments: Batiment[]): void {
    // Sans adresse BAN, l'adresse d'import est proposée et sélectionnée par défaut.
    const importAdresseByBatimentId = new Map(
      batiments
        .filter((batiment) => !batiment.adressePrincipale)
        .map(
          (batiment) =>
            [
              batiment.id,
              AdressesUtils.formatAdresseFromImport(batiment.adresseImport),
            ] as const,
        )
        .filter(([, adresse]) => adresse !== ''),
    );
    const batimentModels = batiments.map((batiment) => {
      const formModel = BatimentFormUtils.toBatimentFormModel(batiment);
      const importAdresse = importAdresseByBatimentId.get(batiment.id);
      return importAdresse && !formModel.adressePrincipale
        ? {
            ...formModel,
            adressePrincipale: { source: 'manuelle' as const, valeur: importAdresse },
          }
        : formModel;
    });
    const model: SiteFormModel = {
      opId: site.opId,
      nom: site.nom,
      estVerifie: site.estVerifie,
      usagePrincipal: site.usagePrincipal ?? '',
      adressePrincipale: adresseSelectionFromSite(site),
      parcelles: site.parcelles.map((parcelle) => parcelle.referenceCadastrale),
      batiments: batimentModels,
    };
    this._importAdresseByBatimentId.set(importAdresseByBatimentId);
    this._initialModel.set(model);
    this._model.set(model);
    this.form().reset();
  }

  public resetBatiments(): void {
    this.form.batiments().value.set(this.initialBatiments());
    this.form.batiments().reset();
  }

  public updateBatiments(
    operation: (batiments: BatimentFormModel[]) => BatimentFormModel[],
  ): void {
    this.form.batiments().value.update(operation);
    this.form.batiments().markAsDirty();
  }
}
