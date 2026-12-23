import {
  ORGANISME_EXCLU_ERROR_NAME,
  OrganismeExclu,
  OrganismeExcluErrorBody,
} from './authentication.models';

export function isOrganismeExcluErrorBody(
  body: unknown,
): body is OrganismeExcluErrorBody {
  if (typeof body !== 'object' || body === null) {
    return false;
  }
  return (body as Partial<OrganismeExcluErrorBody>).name === ORGANISME_EXCLU_ERROR_NAME;
}

export class OrganismeExcluError extends Error {
  constructor(public readonly organisme: OrganismeExclu) {
    super(organisme.message);
    this.name = ORGANISME_EXCLU_ERROR_NAME;
  }
}
