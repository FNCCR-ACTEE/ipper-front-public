export interface ErrorMessageDefinition {
  code: string;
  erreur: string;
  message: string;
}

export const ERROR_MESSAGES: Record<string, ErrorMessageDefinition> = {
  ER_001: {
    code: 'ER_001',
    erreur: 'Sauvegarde',
    message: 'Une erreur est survenue lors de l’enregistrement.',
  },
  ER_002: {
    code: 'ER_002',
    erreur: 'Champs obligatoires non remplis',
    message: 'Ce champ est obligatoire. Merci de le renseigner pour continuer',
  },
  ER_003: {
    code: 'ER_003',
    erreur: 'Valeur déjà existante',
    message:
      'Impossible d’ajouter cette année : elle existe déjà dans votre configuration.',
  },
  ER_004: {
    code: 'ER_004',
    erreur: 'Valeur déjà existante',
    message: 'Attention, le PDL "{{value}}" est déjà enregistré.',
  },
  ER_005: {
    code: 'ER_005',
    erreur: 'Chargement des données',
    message: 'Un problème est survenu lors du chargement des données.',
  },
  ER_006: {
    code: 'ER_006',
    erreur: 'Longueur minimale',
    message: 'Le champ doit contenir au moins {{min}} caractères.',
  },
  ER_007: {
    code: 'ER_007',
    erreur: 'Longueur maximale',
    message: 'Le champ ne peut pas dépasser {{max}} caractères.',
  },
  ER_008: {
    code: 'ER_008',
    erreur: 'Caractères interdits',
    message:
      'Les caractères spéciaux < > { } [ ]  ; : / \\ & $ | = * ? " @ ne sont pas autorisés.',
  },
  ER_009: {
    code: 'ER_009',
    erreur: 'Nombre négatif',
    message: 'La valeur doit être supérieure à 0.',
  },
  ER_010: {
    code: 'ER_010',
    erreur: 'Nombre négatif',
    message: 'La valeur doit être strictement positive.',
  },
  ER_011: {
    code: 'ER_011',
    erreur: 'Format incorrect',
    message:
      'La valeur doit être un nombre avec au maximum deux décimales (ex. : 123,45).',
  },
  ER_013: {
    code: 'ER_013',
    erreur: 'Nombre décimal saisi',
    message: 'Les décimales ne sont pas autorisées. Veuillez saisir un nombre entier.',
  },
  ER_014: {
    code: 'ER_014',
    erreur: 'Format incorrect',
    message: 'Format de date invalide. Utilisez JJ/MM/AAAA.',
  },
  ER_015: {
    code: 'ER_015',
    erreur: 'Date de fin antérieure',
    message: 'La date de fin doit être postérieure à la date de début.',
  },
  ER_016: {
    code: 'ER_016',
    erreur: 'Format incorrect',
    message: 'Veuillez saisir une année au format AAAA.',
  },
  ER_017: {
    code: 'ER_017',
    erreur: 'Format incorrect',
    message:
      'Format invalide : utilisez le format latitude,longitude (ex. : 48.8582, 2.3470).',
  },
  ER_018: {
    code: 'ER_018',
    erreur: 'Format incorrect',
    message: 'Format invalide : La latitude doit être comprise entre -90 et 90.',
  },
  ER_019: {
    code: 'ER_019',
    erreur: 'Format incorrect',
    message: 'Format invalide : la longitude doit être comprise entre -180 et 180.',
  },
  ER_020: {
    code: 'ER_020',
    erreur: '',
    message: 'Aucun résultat',
  },
  ER_021: {
    code: 'ER_021',
    erreur: "Valeur déjà existante pour un nom de bâtiment au sein d'un même site.",
    message:
      'Attention : ce nom est déjà utilisé par un autre bâtiment sur ce site. Veuillez en choisir un autre.',
  },
  ER_022: {
    code: 'ER_022',
    erreur: 'Date inexistante',
    message: 'Cette date n’existe pas. Veuillez vérifier votre saisie.',
  },
  ER_023: {
    code: 'ER_023',
    erreur: 'Format incorrect',
    message: 'Veuillez saisir un nombre',
  },
  ER_024: {
    code: 'ER_024',
    erreur: 'Date inconnue',
    message: 'Veuillez saisir une année égale ou antérieure à l’année en cours.',
  },
  ER_025: {
    code: 'ER_025',
    erreur: 'Date maximum atteinte',
    message: 'Veuillez saisir une date égale ou antérieure à la date du jour.',
  },
  ER_026: {
    code: 'ER_026',
    erreur: 'Numéro PRM/PDL invalide',
    message: "Le numéro saisi n'est pas reconnu par le gestionnaire de réseau.",
  },
  ER_027: {
    code: 'ER_027',
    erreur: 'Format incorrect',
    message: 'Le numéro PRM/PDL doit comporter uniquement des chiffres.',
  },
  ER_028: {
    code: 'ER_028',
    erreur: 'Vérification impossible',
    message: 'La vérification du numéro a échoué. Veuillez réessayer.',
  },
  ER_029: {
    code: 'ER_029',
    erreur: 'identifiant unique',
    message: 'Cet identifiant est déjà utilisé.',
  },
  ER_030: {
    code: 'ER_030',
    erreur: 'Date de début postérieure',
    message: 'La date de début doit être antérieure à la date de fin.',
  },
  ER_031: {
    code: 'ER_031',
    erreur: 'Somme des pourcentages dépassée',
    message:
      'Vos affectations atteignent un total supérieur à 100%, veuillez réajuster vos saisies.',
  },
  ER_032: {
    code: 'ER_032',
    erreur: 'Format de siren invalide',
    message: 'Le SIREN doit contenir exactement 9 chiffres.',
  },
  ER_033: {
    code: 'ER_033',
    erreur: 'SIREN non-reconnu',
    message: 'Le SIREN renseigné est incorrect.',
  },
  ER_034: {
    code: 'ER_034',
    erreur: 'Collectivité déjà rattachée',
    message: 'Cette collectivité est déjà rattachée à ce membre.',
  },
  ER_035: {
    code: 'ER_035',
    erreur: 'Période invalide',
    message: 'Mois invalide : la saisie est limitée au mois précédent ({{maxPeriod}}).',
  },
  ER_036: {
    code: 'ER_036',
    erreur: 'Super-admin - SIREN non-reconnu',
    message: "SIREN non-reconnu : Ce SIREN n'est pas enregistré dans la base.",
  },
  ER_037: {
    code: 'ER_037',
    erreur: 'Plage de surface invalide',
    message: 'La surface maximum ne peut pas être inférieure à la surface minimum.',
  },
  ER_038: {
    code: 'ER_038',
    erreur: 'Alphanumérique avec tiret',
    message:
      "Ce champ n'accepte que les chiffres, lettres et le tiret (-). Vérifiez votre saisie.",
  },
  ER_039: {
    code: 'ER_039',
    erreur: 'Surface chauffée supérieure à la surface plancher',
    message: 'Ne peut pas être supérieure à la surface plancher. Vérifiez votre saisie',
  },
  ER_040: {
    code: 'ER_040',
    erreur: 'Nombre négatif',
    message: 'La valeur doit être positive ou nulle.',
  },
  ER_041: {
    code: 'ER_041',
    erreur: 'Format de fichier non supporté',
    message: 'Format de fichier non supporté. Formats acceptés : {{formats}}.',
  },
  ER_042: {
    code: 'ER_042',
    erreur: 'Fichier trop volumineux',
    message: 'Le fichier dépasse la taille maximale autorisée ({{max}}).',
  },
  ER_043: {
    code: 'ER_043',
    erreur: 'Surface plancher inférieure à la surface chauffée',
    message: 'Ne peut pas être inférieure à la surface chauffée. Vérifiez votre saisie',
  },
  ER_044: {
    code: 'ER_044',
    erreur: 'Adresse e-mail invalide',
    message: 'Veuillez saisir une adresse e-mail valide.',
  },
  ER_045: {
    code: 'ER_045',
    erreur: 'Nombre maximum d’adresses e-mail dépassé',
    message: '{{max}} adresses au maximum.',
  },
  ER_046: {
    code: 'ER_046',
    erreur: 'Aucune donnée cochée',
    message: 'Cochez au moins un type de données.',
  },
  ER_047: {
    code: 'ER_047',
    erreur: 'Nombre minimal',
    message: 'La valeur doit être supérieure ou égale à {{min}}.',
  },
  ER_048: {
    code: 'ER_048',
    erreur: 'Nombre maximal',
    message: 'La valeur doit être inférieure ou égale à {{max}}.',
  },
  ER_049: {
    code: 'ER_049',
    erreur: 'Aucune année renseignée',
    message: 'Renseignez la consommation d’au moins une année.',
  },
};

export function getMessageError(
  code: string | null | undefined,
  params?: Record<string, string | number>,
): string {
  if (!code) return '';
  const definition = ERROR_MESSAGES[code];
  if (!definition?.message) return '';
  return params
    ? definition.message.replace(/\{\{(\w+)\}\}/g, (_, key) =>
        String(params[key] ?? `{{${key}}}`),
      )
    : definition.message;
}
