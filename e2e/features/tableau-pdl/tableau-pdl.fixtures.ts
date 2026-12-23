import { API_BASE_URL } from '../../support/api-base-url';

const PDL_API_URL = `${API_BASE_URL}/pdls`;

function randomDigits(length: number): string {
  return Array.from({ length }, () => Math.floor(Math.random() * 10)).join('');
}

function buildPdlPayload(
  opId: string,
  siteId: string,
  typeEnergie: string,
  unit: string,
  pdlIdentifier: string,
): object {
  return {
    id: '',
    lastDataUpdate: null,
    opId,
    typeEnergie,
    customIdentifier: null,
    position: null,
    description: '',
    estCommunicant: true,
    distributeur: 'enedis',
    contrat: {
      identifiant: null,
      fournisseur: null,
      dateDebut: null,
      dateFin: null,
      puissanceSouscrite: null,
      optionTarifaire: null,
      tarif: null,
      prestataireReseau: null,
      sousStationAssociee: null,
      consommationAnnuelleReference: null,
      profilConsommation: null,
    },
    distribution: {
      items: [
        {
          siteId: siteId,
          percentage: 100,
          batiments: [],
        },
      ],
    },
    unit,
    pdlIdentifier,
    marqueModele: null,
    dateMiseEnService: null,
    volumeDeStockage: null,
    mandatStatus: 'pending',
  };
}

async function postPdl(token: string, payload: object): Promise<string> {
  const response = await fetch(PDL_API_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    throw new Error(
      `POST ${PDL_API_URL} failed: ${response.status} ${await response.text()}`,
    );
  }

  const { id } = (await response.json()) as { id: string };
  return id;
}

export async function createElectricitePdl(
  token: string,
  opId: string,
  siteId: string,
): Promise<{ id: string; pdlIdentifier: string }> {
  const pdlIdentifier = randomDigits(14);
  const id = await postPdl(
    token,
    buildPdlPayload(opId, siteId, 'electricite', 'kwh', pdlIdentifier),
  );
  return { id, pdlIdentifier };
}

export async function createGazPdl(
  token: string,
  opId: string,
  siteId: string,
): Promise<string> {
  return postPdl(
    token,
    buildPdlPayload(opId, siteId, 'gaz_naturel', 'm3', randomDigits(14)),
  );
}
