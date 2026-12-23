import { ObjectValues } from '@shared/tools/tools';
import { DeclarationEnfantResponse } from '@domains/op/op.models';

export const DECLARATION_FICHIER_EXTENSIONS = ['.csv', '.xlsx'] as const;

export const DECLARATION_FICHIER_MAX_OCTETS = 1024 * 1024;

export const DECLARATION_FICHIER_MAX_LABEL = '1 Mo';

export const DECLARATION_OP_ENFANT_MOTIF = {
  FORMAT_INCORRECT: 'format_incorrect',
  INTROUVABLE: 'introuvable',
  OP_PARENT: 'op_parent',
} as const;

export type DeclarationOpEnfantMotif = ObjectValues<typeof DECLARATION_OP_ENFANT_MOTIF>;

export const DECLARATION_OP_ENFANT_MOTIF_LABELS: Record<
  DeclarationOpEnfantMotif,
  string
> = {
  format_incorrect: 'Format incorrect (9 chiffres attendus)',
  introuvable: 'Collectivité introuvable',
  op_parent: "SIREN de l'OP parent lui-même",
};

export interface LigneRetenue {
  siren: string;
  raisonSociale: string;
}

export interface LigneIgnoree {
  valeur: string;
  motif: DeclarationOpEnfantMotif;
}

export interface ControleFichier {
  nbLignesRetenues: number;
  lignesRetenues: LigneRetenue[];
  nbLignesIgnorees: number;
  lignesIgnorees: LigneIgnoree[];
  doublons: string[];
}

export interface ControleFichierPayload {
  opId: string;
  file: File;
}

export interface DeclarationsPerimetreState {
  lastControle: ControleFichier | null;
}

export const MODELE_SIREN_HEADER = 'SIREN';

export const MODELE_SIREN_FILE_NAME = 'modele_liste_collectivites.csv';

export const MODELE_SIREN_APERCU = [
  '200 000 158',
  '200 000 289',
  '216 900 264',
  '200 023 259',
] as const;

export interface PersonneCollectivitesAdherentes {
  nom: string | null;
  prenom: string | null;
}

export interface CollectiviteAdherente {
  id: string;
  nom: string;
  typeOp: string;
  siren: string | null;
}

export interface StatutCollectivitesAdherentes extends DeclarationEnfantResponse {
  collectivites: CollectiviteAdherente[] | null;
  majLe: string | null;
  majPar: PersonneCollectivitesAdherentes | null;
  administrateurs: PersonneCollectivitesAdherentes[];
}

export interface NotifyAdminsResult {
  total: number;
  queued: number;
}
