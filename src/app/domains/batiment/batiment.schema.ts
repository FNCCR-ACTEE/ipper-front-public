import { schema } from '@angular/forms/signals';
import {
  applyAnneeConstructionRules,
  applyBatimentNomRules,
  applySirenRules,
  applySurfaceRules,
} from './forms/batiment-rules.schema';
import { BatimentFormModel } from './batiment.model';

export const INITIAL_BATIMENT_MODEL: BatimentFormModel = {
  id: '',
  nom: '',
  emprise: {
    type: 'MultiPolygon',
    coordinates: [],
  },
  usagePrincipal: '',
  rnbs: [],
  anneeConstruction: '',
  sirenProprietaire: '',
  sirenOccupant: '',
  estOccupationTotale: true,
  surfacePlancher: '',
  surfaceChauffee: '',
  estChauffeRefroidi: true,
  adressePrincipale: null,
  niveauHpe: 'non_renseigne',
  niveauHpeEnCours: {
    referenceAudit: '',
    dateRealisationAudit: null,
    dateEnvisageeAtteinteHpe: null,
  },
  niveauHpeAtteint: {
    dateAtteinteHpe: null,
  },
};

export class BatimentFormSchema {
  public readonly schema = schema<BatimentFormModel>((p) => {
    applyBatimentNomRules(p.nom);
    applyAnneeConstructionRules(p.anneeConstruction);
    applySurfaceRules(p, { surfacePlancherRequired: false });
    applySirenRules(p);
  });
}
