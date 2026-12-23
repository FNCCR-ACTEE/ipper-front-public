export interface ImportHorsPlateformeFormModel {
  opId: string;
  files: File[];
  expediteur: string;
  commentaire: string;
}

export const EMPTY_IMPORT_HORS_PLATEFORME_FORM_MODEL: ImportHorsPlateformeFormModel = {
  opId: '',
  files: [],
  expediteur: '',
  commentaire: '',
};

export const EXPEDITEUR_MAX_LENGTH = 255;
export const COMMENTAIRE_MAX_LENGTH = 2000;
