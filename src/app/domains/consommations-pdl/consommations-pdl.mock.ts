import { CONSOMMATION_STATUS, ConsommationResponse } from './consommations-pdl-types';

export const consommationResponseMock = (
  overrides: Partial<ConsommationResponse> = {},
): ConsommationResponse => {
  const item: ConsommationResponse = {
    id: 'c1',
    pdlId: 'pdl-1',
    annee: 2023,
    mois: 1,
    consommation: 100,
    cout: null,
    consommationApi: null,
    consommationFinale: null,
    apiUpdatedAt: null,
    motif: null,
    motifPrecision: null,
    saisieUserName: null,
    saisieAt: null,
    selectionUserName: null,
    selectionAt: null,
    statut: CONSOMMATION_STATUS.MANUAL,
    conflit: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  };

  // Double de test du calcul back : source arbitree si le statut est `api`,
  // sinon manuelle prioritaire puis API. Sans cela une fixture `api` portant
  // aussi une saisie manuelle recevrait silencieusement la mauvaise valeur.
  return {
    ...item,
    consommationFinale:
      overrides.consommationFinale ??
      (item.statut === CONSOMMATION_STATUS.API
        ? item.consommationApi
        : (item.consommation ?? item.consommationApi)),
  };
};
