import {
  ImportHorsPlateformePayload,
  ImportHorsPlateformeResponse,
  VerificationPerimetre,
  VerificationPerimetreDetail,
  VerificationsPerimetreResponse,
} from './declarations-op-enfants.models';

export function buildSirenFile(
  name = 'perimetre.csv',
  content = 'SIREN\n200000158',
): File {
  return new File([content], name, { type: 'text/csv' });
}

export function buildImportPayload(
  overrides: Partial<ImportHorsPlateformePayload> = {},
): ImportHorsPlateformePayload {
  return {
    opId: '200000172',
    expediteur: 'Jeanne Dupont',
    commentaire: 'Reçu sur support@ipper.fr le 14/10',
    file: buildSirenFile(),
    ...overrides,
  };
}

export const IMPORT_RESPONSE_FIXTURE: ImportHorsPlateformeResponse = {
  declaration: {
    id: 'decl-1',
    opId: '200000172',
    enfantsActuels: ['214900015'],
    enfantsCibles: ['200000158', '214900023'],
    status: 'accepted',
    source: 'import_ipper_hors_plateforme',
    declaredById: 'admin-1',
    declaredAt: '2026-10-26T10:00:00Z',
    processedById: 'admin-1',
    processedAt: '2026-10-26T10:00:00Z',
    expediteur: 'Jeanne Dupont',
    commentaire: 'Reçu sur support@ipper.fr le 14/10',
    fichierNom: 'perimetre.csv',
  },
  controle: {
    nbLignesRetenues: 2,
    lignesRetenues: [
      { siren: '200000158', raisonSociale: 'CA Saumur Val de Loire' },
      { siren: '214900023', raisonSociale: "Commune d'Allonnes" },
    ],
    nbLignesIgnorees: 2,
    lignesIgnorees: [
      { valeur: '278 375 8', motif: 'format_incorrect' },
      { valeur: '576385284', motif: 'introuvable' },
    ],
    doublons: ['200000158'],
  },
};

export const VERIFICATION_FIXTURE: VerificationPerimetre = {
  id: 'verif-1',
  opId: '200000172',
  opNom: 'CA Saumur Val de Loire',
  source: 'import_utilisateur',
  declaredById: 'user-1',
  declaredByEmail: 'jeanne.dupont@saumur.fr',
  declaredByPrenom: 'Jeanne',
  declaredByNom: 'Dupont',
  declaredAt: '2026-10-26T10:00:00Z',
  nbEnfants: 2,
  verificationStatus: 'a_verifier',
  verifiedById: null,
  verifiedByEmail: null,
  verifiedAt: null,
};

export const VERIFICATION_VERIFIEE_FIXTURE: VerificationPerimetre = {
  ...VERIFICATION_FIXTURE,
  id: 'verif-2',
  opId: '200000158',
  opNom: 'CC Beta',
  source: 'banatic',
  declaredAt: '2026-10-20T08:30:00Z',
  nbEnfants: 1,
  verificationStatus: 'verifie',
  verifiedById: 'admin-1',
  verifiedByEmail: 'csm@ipper.fr',
  verifiedAt: '2026-10-21T09:00:00Z',
};

export const VERIFICATION_DETAIL_FIXTURE: VerificationPerimetreDetail = {
  ...VERIFICATION_FIXTURE,
  enfants: [
    { siren: '214900023', nom: "Commune d'Allonnes" },
    { siren: '214900015', nom: 'Commune de Saumur' },
  ],
  enfantsActuels: [
    { siren: '214900015', nom: 'Commune de Saumur' },
    { siren: '214900031', nom: null },
  ],
  expediteur: null,
  commentaire: null,
  fichierNom: null,
};

export const VERIFICATIONS_RESPONSE_FIXTURE: VerificationsPerimetreResponse = {
  items: [VERIFICATION_FIXTURE, VERIFICATION_VERIFIEE_FIXTURE],
  total: 2,
  page: 1,
  pageSize: 10,
  totalPages: 1,
  counts: { aVerifier: 1, verifie: 1 },
};
