import { computed, inject, Injectable, linkedSignal } from '@angular/core';
import { form } from '@angular/forms/signals';
import { OpStore } from '@domains/op/op.store';
import { BatimentFormModel } from '@domains/batiment/batiment.model';
import { BatimentFormUtils } from '@domains/batiment/batiment-form.utils';
import { SiteFormModel } from '@domains/sites/site-creation.models';
import { INITIAL_SITE_MODEL, SiteFormSchema } from '@domains/sites/site-creation.schema';
import { CreateSiteStore } from './create-site.store';

@Injectable()
export class CreateSiteFormService {
  private _opStore = inject(OpStore);
  private _siteSchema = inject(SiteFormSchema);
  private _formStore = inject(CreateSiteStore);
  private _selectedOpId = this._opStore.selectedOpId;

  private readonly _model = linkedSignal<
    Pick<SiteFormModel, 'parcelles' | 'opId'>,
    SiteFormModel
  >({
    source: () => ({
      parcelles: this._formStore.parcellesEntities(),
      opId: this._selectedOpId() ?? '',
    }),
    computation: (source, previous) => ({
      ...(previous?.value ?? INITIAL_SITE_MODEL),
      ...source,
    }),
  });

  public readonly form = form(this._model, this._siteSchema.schema);

  public readonly batiments = computed(() => this._model().batiments);

  public readonly buildingColors = linkedSignal<string[], Map<string, string>>({
    source: () => this.batiments().map((batiment) => batiment.id),
    computation: (ids, previous) => BatimentFormUtils.assignColors(ids, previous?.value),
  });

  public setBatiments(batiments: BatimentFormModel[]): void {
    this.form.batiments().value.set(batiments);
  }

  public updateBatiments(
    operation: (batiments: BatimentFormModel[]) => BatimentFormModel[],
  ): void {
    this.form.batiments().value.update(operation);
  }

  public updateBatiment(id: string, changes: Partial<BatimentFormModel>): void {
    this.updateBatiments((batiments) =>
      batiments.map((batiment) =>
        batiment.id === id ? { ...batiment, ...changes } : batiment,
      ),
    );
  }
}
