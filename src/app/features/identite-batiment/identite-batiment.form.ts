import { computed, inject, Injectable, signal } from '@angular/core';
import {
  form,
  hidden,
  maxLength,
  readonly,
  required,
  requiredError,
  submit,
  validate,
} from '@angular/forms/signals';
import {
  Batiment,
  BatimentHpeFormModel,
  EMPTY_BATIMENT_HPE_FORM_MODEL,
  NiveauHpe,
  UpdateBatimentValues,
} from '@domains/batiment/batiment.model';
import {
  applyAnneeConstructionRules,
  applyBatimentNomRules,
  applySirenRules,
  applySurfaceRules,
  applyUsageRules,
} from '@domains/batiment/forms/batiment-rules.schema';
import { NotificationService } from '@shared/components/notification/notification.service';
import { IdentiteBatimentStore } from '@features/identite-batiment/identite-batiment.store';
import {
  adresseFieldsFromSelection,
  adresseSelectionFromSite,
  AdresseSelection,
} from '@features/identite-site/models/identite-site-form.model';
import { REFERENCE_AUDIT_MAX_LENGTH } from '@shared/components/hpe-form/hpe-form.component';
import { getMessageError } from '@shared/tools/error-messages';
import { parseInputNumber, parseOptionalInputNumber } from '@shared/tools/form.utils';
import {
  dateRange,
  forbiddenSpecialChars,
  maxDate,
} from '@shared/tools/signal-validators';
import { Tools } from '@shared/tools/tools';
import { Usage } from '@shared/tools/usages.utils';
import { BatimentFormUtils } from '@domains/batiment/batiment-form.utils';
import { BatimentUtils } from '@domains/batiment/batiment.utils';

export interface SurfaceBatimentFormModel {
  surfacePlancher: string;
  surfaceChauffee: string;
  estChauffeRefroidi: boolean | null;
}

export interface GeneralBatimentFormModel {
  nom: string;
  anneeConstruction: string;
  adresse: AdresseSelection | null;
  sirenProprietaire: string;
  usagePrincipal: Usage | null;
  sirenOccupant: string;
}

const EMPTY_SURFACE_MODEL: SurfaceBatimentFormModel = {
  surfacePlancher: '',
  surfaceChauffee: '',
  estChauffeRefroidi: false,
};

function isMissingRequiredValue(value: unknown): boolean {
  if (value === null || value === undefined) {
    return true;
  }
  return typeof value === 'string' && value.trim() === '';
}

const EMPTY_GENERAL_MODEL: GeneralBatimentFormModel = {
  nom: '',
  anneeConstruction: '',
  adresse: null,
  sirenProprietaire: '',
  usagePrincipal: null,
  sirenOccupant: '',
};

@Injectable()
export class UpdateBatimentFormService {
  private readonly _batimentStore = inject(IdentiteBatimentStore);
  private readonly _notification = inject(NotificationService);
  private _batId!: string;
  private readonly _isSurfaceFormEditMode = signal(false);
  private readonly _isGeneralFormEditMode = signal(false);

  public readonly isGeneralFormEditMode = this._isGeneralFormEditMode.asReadonly();
  public readonly isSurfaceFormEditMode = this._isSurfaceFormEditMode.asReadonly();

  public readonly surfaceModel = signal<SurfaceBatimentFormModel>(EMPTY_SURFACE_MODEL);
  public readonly generalModel = signal<GeneralBatimentFormModel>(EMPTY_GENERAL_MODEL);

  public readonly surfaceForm = form(this.surfaceModel, (p) => {
    applySurfaceRules(p, { surfacePlancherRequired: true });
    readonly(p, () => !this._isSurfaceFormEditMode());
  });

  public readonly generalForm = form(this.generalModel, (p) => {
    applyBatimentNomRules(p.nom, {
      otherBatimentNames: () => this._otherBatimentNames(),
    });
    applyAnneeConstructionRules(p.anneeConstruction);
    required(p.adresse, { message: getMessageError('ER_002') });
    applyUsageRules(p.usagePrincipal);
    applySirenRules(p);

    readonly(p, () => !this._isGeneralFormEditMode());
  });

  public readonly hpeModel = signal<BatimentHpeFormModel>(EMPTY_BATIMENT_HPE_FORM_MODEL);

  public readonly hpeForm = form(this.hpeModel, (p) => {
    validate(p.niveauHpe, ({ value }) =>
      value() === NiveauHpe.NonRenseigne
        ? requiredError({ message: getMessageError('ER_002') })
        : null,
    );

    hidden(
      p.niveauHpeEnCours,
      ({ valueOf }) => valueOf(p.niveauHpe) !== NiveauHpe.EnCours,
    );
    maxLength(p.niveauHpeEnCours.referenceAudit, REFERENCE_AUDIT_MAX_LENGTH, {
      message: getMessageError('ER_007', { max: REFERENCE_AUDIT_MAX_LENGTH }),
    });
    forbiddenSpecialChars(p.niveauHpeEnCours.referenceAudit);
    maxDate(p.niveauHpeEnCours.dateRealisationAudit, new Date());
    dateRange(
      p.niveauHpeEnCours.dateRealisationAudit,
      p.niveauHpeEnCours.dateEnvisageeAtteinteHpe,
    );

    hidden(
      p.niveauHpeAtteint,
      ({ valueOf }) => valueOf(p.niveauHpe) !== NiveauHpe.Atteint,
    );
    maxDate(p.niveauHpeAtteint.dateAtteinteHpe, new Date());
  });

  /**
   * Compte les champs obligatoires encore vides.
   * On ne s'appuie pas sur `invalid()` : hors édition, `readonly()` désactive
   * les validateurs, donc une surface plancher absente resterait invisible.
   */
  public readonly missingRequiredFormCount = computed(
    () =>
      [
        this.surfaceForm.surfacePlancher().value(),
        this.surfaceForm.estChauffeRefroidi().value(),
        this.generalForm.nom().value(),
        this.generalForm.adresse().value(),
        this.generalForm.usagePrincipal().value(),
      ].filter((value) => isMissingRequiredValue(value)).length,
  );

  private _otherBatimentNames(): string[] {
    return BatimentUtils.otherBatimentNames(
      this._batimentStore.batimentsList(),
      this._batId,
    );
  }

  public init(batiment: Batiment): void {
    this._batId = batiment.id;
    this.hydrateSurfaceForm(batiment);
    this.hydrateGeneralForm(batiment);
  }

  public hydrateSurfaceForm(batiment: Batiment): void {
    this.surfaceModel.set({
      surfacePlancher:
        batiment.surfacePlancher !== null && batiment.surfacePlancher !== undefined
          ? `${Math.round(batiment.surfacePlancher)}`
          : '',
      surfaceChauffee:
        batiment.surfaceChauffee !== null && batiment.surfaceChauffee !== undefined
          ? `${Math.round(batiment.surfaceChauffee)}`
          : '',
      estChauffeRefroidi: batiment.estChauffeRefroidi ?? false,
    });
    this.surfaceForm().reset();
  }

  public hydrateGeneralForm(batiment: Batiment): void {
    this.generalModel.set({
      nom: batiment.nom || '',
      anneeConstruction:
        batiment.anneeConstruction !== null &&
        batiment.anneeConstruction !== undefined &&
        batiment.anneeConstruction !== 0
          ? `${batiment.anneeConstruction}`
          : '',
      adresse: adresseSelectionFromSite(batiment),
      sirenProprietaire: batiment.sirenProprietaire
        ? `${batiment.sirenProprietaire}`
        : '',
      usagePrincipal: batiment.usagePrincipal,
      sirenOccupant: batiment.sirenOccupant ? `${batiment.sirenOccupant}` : '',
    });
    this.generalForm().reset();
  }

  public toggleSurfaceFormEditMode(value?: boolean) {
    if (value !== undefined) {
      this._isSurfaceFormEditMode.set(value);
    } else {
      this._isSurfaceFormEditMode.update((mode) => !mode);
    }
  }

  public toggleGeneralFormEditMode(value?: boolean) {
    if (value !== undefined) {
      this._isGeneralFormEditMode.set(value);
    } else {
      this._isGeneralFormEditMode.update((mode) => !mode);
    }
    this._batimentStore.setAdresseSuggestionsEnabled(this._isGeneralFormEditMode());
  }

  public resetHpeForm(): void {
    this.hpeModel.set(EMPTY_BATIMENT_HPE_FORM_MODEL);
  }

  public async saveSurface(): Promise<void> {
    if (!this._isSurfaceFormEditMode()) return;

    await submit(this.surfaceForm, async (surfaceForm) => {
      const surfaceValue = surfaceForm().value();
      const data: Pick<
        UpdateBatimentValues,
        'id' | 'surfacePlancher' | 'estChauffeRefroidi' | 'surfaceChauffee'
      > = {
        id: this._batId,
        surfacePlancher: parseInputNumber(surfaceValue.surfacePlancher),
        // Bâtiment ni chauffé ni refroidi : la surface chauffée est remise à zéro.
        surfaceChauffee: surfaceValue.estChauffeRefroidi
          ? parseOptionalInputNumber(surfaceValue.surfaceChauffee)
          : 0,
        estChauffeRefroidi: surfaceValue.estChauffeRefroidi || false,
      };
      const response = await this._batimentStore.update(data);

      if (response.status === 'success') {
        this.surfaceForm().reset();
        this._isSurfaceFormEditMode.set(false);
        this._notification.success({
          description: 'Les surfaces ont bien été mises à jour',
        });
      }
      if (response.status === 'error') {
        this._notification.error({
          description:
            "❌ Erreur serveur — vos modifications n'ont pas été sauvegardées.",
        });
      }
    });
  }

  public async saveGeneral(): Promise<void> {
    if (!this._isGeneralFormEditMode()) return;

    await submit(this.generalForm, async (generalForm) => {
      const generalValue = generalForm().value();
      const currentBatiment = this._batimentStore.selectedBatiment();
      const usagePrincipal = generalValue.usagePrincipal;
      // Validé par `required` : absent uniquement si le formulaire est invalide.
      if (usagePrincipal == null) {
        return;
      }

      // Ne pas normaliser un usage absent en 'autres' : sinon `getDiff` croit
      // qu'il n'y a rien à envoyer quand on choisit « Autre » la première fois.
      const adresse = adresseFieldsFromSelection(generalValue.adresse);
      const currentAdresse = adresseFieldsFromSelection(
        currentBatiment ? adresseSelectionFromSite(currentBatiment) : null,
      );
      const formValues = {
        nom: generalValue.nom,
        anneeConstruction: parseOptionalInputNumber(generalValue.anneeConstruction),
        adressePrincipale: adresse.adressePrincipale,
        adresseManuelle: adresse.adresseManuelle,
        sirenProprietaire: generalValue.sirenProprietaire
          ? Tools.normalizeSiren(generalValue.sirenProprietaire)
          : null,
        usagePrincipal,
        sirenOccupant: generalValue.sirenOccupant
          ? Tools.normalizeSiren(generalValue.sirenOccupant)
          : null,
      };

      const rawValues = {
        nom: currentBatiment?.nom ?? '',
        anneeConstruction: currentBatiment?.anneeConstruction || null,
        adressePrincipale: currentAdresse.adressePrincipale,
        adresseManuelle: currentAdresse.adresseManuelle,
        sirenProprietaire: currentBatiment?.sirenProprietaire
          ? `${currentBatiment?.sirenProprietaire}`
          : null,
        usagePrincipal: currentBatiment?.usagePrincipal ?? null,
        sirenOccupant: currentBatiment?.sirenOccupant
          ? `${currentBatiment?.sirenOccupant}`
          : null,
      };

      const diff = Tools.getDiff(rawValues, formValues);

      const data: UpdateBatimentValues & { id: string } = {
        id: this._batId,
        ...diff,
      };

      const response = await this._batimentStore.update(data);

      if (response.status === 'success') {
        this.generalForm().reset();
        this.toggleGeneralFormEditMode(false);
        this._notification.success({
          description: `Le bâtiment "${generalValue.nom}" a bien été mis à jour`,
        });
      }
      if (response.status === 'error') {
        this._notification.error({
          description:
            "❌ Erreur serveur — vos modifications n'ont pas été sauvegardées.",
        });
      }
    });
  }

  public async saveHpe(): Promise<void> {
    await submit(this.hpeForm, async (hpeForm) => {
      const hpeData = BatimentFormUtils.toBatimentHpeData(hpeForm().value());
      await this._batimentStore.setBatimentHpeData(hpeData);
      this._notification.success({
        description: 'Le niveau de performance énergétique a bien été enregistré.',
      });
    });
  }
}
