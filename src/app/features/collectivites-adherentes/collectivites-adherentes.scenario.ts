import { StatutCollectivitesAdherentes } from '@domains/declarations-perimetre/declarations-perimetre.models';

export enum ScenarioCollectivitesAdherentes {
  DECLARED_ADMIN = 'declaredAdmin',
  DECLARED_USER = 'declaredUser',
  UNDECLARED_ADMIN = 'undeclaredAdmin',
  UNDECLARED_USER_WITH_ADMIN = 'undeclaredUserWithAdmin',
  UNDECLARED_USER_WITHOUT_ADMIN = 'undeclaredUserWithoutAdmin',
}

export function resolveScenario(
  statut: StatutCollectivitesAdherentes | undefined,
): ScenarioCollectivitesAdherentes | null {
  if (!statut || statut.declaree === null) {
    return null;
  }
  if (statut.declaree) {
    return statut.isAdmin
      ? ScenarioCollectivitesAdherentes.DECLARED_ADMIN
      : ScenarioCollectivitesAdherentes.DECLARED_USER;
  }
  if (statut.isAdmin) {
    return ScenarioCollectivitesAdherentes.UNDECLARED_ADMIN;
  }
  return statut.administrateurs.length > 0
    ? ScenarioCollectivitesAdherentes.UNDECLARED_USER_WITH_ADMIN
    : ScenarioCollectivitesAdherentes.UNDECLARED_USER_WITHOUT_ADMIN;
}

const UNDECLARED_SCENARIOS: readonly ScenarioCollectivitesAdherentes[] = [
  ScenarioCollectivitesAdherentes.UNDECLARED_ADMIN,
  ScenarioCollectivitesAdherentes.UNDECLARED_USER_WITH_ADMIN,
  ScenarioCollectivitesAdherentes.UNDECLARED_USER_WITHOUT_ADMIN,
];

export function isUndeclaredScenario(
  scenario: ScenarioCollectivitesAdherentes | null,
): boolean {
  return scenario !== null && UNDECLARED_SCENARIOS.includes(scenario);
}

export function isDeclaredScenario(
  scenario: ScenarioCollectivitesAdherentes | null,
): boolean {
  return (
    scenario === ScenarioCollectivitesAdherentes.DECLARED_ADMIN ||
    scenario === ScenarioCollectivitesAdherentes.DECLARED_USER
  );
}
