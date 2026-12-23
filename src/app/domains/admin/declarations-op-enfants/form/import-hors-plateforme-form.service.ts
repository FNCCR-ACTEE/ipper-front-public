import { Injectable, signal } from '@angular/core';
import { FieldTree, form, FormSubmitOptions } from '@angular/forms/signals';
import { Tools } from '@shared/tools/tools';
import { ImportHorsPlateformePayload } from '../declarations-op-enfants.models';
import {
  EMPTY_IMPORT_HORS_PLATEFORME_FORM_MODEL,
  ImportHorsPlateformeFormModel,
} from './import-hors-plateforme-form.model';
import { importHorsPlateformeFormSchema } from './import-hors-plateforme-form.schema';

@Injectable()
export class ImportHorsPlateformeFormService {
  public readonly model = signal<ImportHorsPlateformeFormModel>(
    EMPTY_IMPORT_HORS_PLATEFORME_FORM_MODEL,
  );

  /** À appeler dans un contexte d'injection (initialiseur de champ de la facade). */
  public createForm(
    submission: FormSubmitOptions<ImportHorsPlateformeFormModel, unknown>,
  ): FieldTree<ImportHorsPlateformeFormModel> {
    return form(this.model, (p) => importHorsPlateformeFormSchema(p), { submission });
  }

  public reset(): void {
    this.model.set(EMPTY_IMPORT_HORS_PLATEFORME_FORM_MODEL);
  }

  public clearFiles(): void {
    this.model.update((model) => ({ ...model, files: [] }));
  }

  public getPayload(): ImportHorsPlateformePayload | null {
    const { opId, files, expediteur, commentaire } = this.model();
    const file = files[0];
    if (!file) return null;
    return {
      opId: Tools.normalizeSiren(opId),
      file,
      expediteur: expediteur.trim(),
      commentaire: commentaire.trim(),
    };
  }
}
