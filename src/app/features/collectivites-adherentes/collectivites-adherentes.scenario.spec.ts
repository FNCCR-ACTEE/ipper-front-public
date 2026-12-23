import { StatutCollectivitesAdherentes } from '@domains/declarations-perimetre/declarations-perimetre.models';
import {
  isDeclaredScenario,
  isUndeclaredScenario,
  resolveScenario,
  ScenarioCollectivitesAdherentes,
} from './collectivites-adherentes.scenario';

const ADMIN = { nom: 'Martin', prenom: 'Léa' };

function statut(
  overrides: Partial<StatutCollectivitesAdherentes>,
): StatutCollectivitesAdherentes {
  return {
    opId: 'op-1',
    declarationValidee: false,
    status: null,
    declaree: false,
    collectivites: null,
    majLe: null,
    majPar: null,
    isAdmin: false,
    administrateurs: [],
    ...overrides,
  };
}

describe('resolveScenario', () => {
  it('returns null while the status is unknown', () => {
    expect(resolveScenario(undefined)).toBeNull();
  });

  it('returns null for an OP without member collectivités (declaree: null)', () => {
    expect(resolveScenario(statut({ declaree: null, isAdmin: true }))).toBeNull();
  });

  it.each([
    {
      cas: 'admin, déclaré',
      s: { declaree: true, isAdmin: true },
      attendu: ScenarioCollectivitesAdherentes.DECLARED_ADMIN,
    },
    {
      cas: 'membre, déclaré',
      s: { declaree: true, isAdmin: false },
      attendu: ScenarioCollectivitesAdherentes.DECLARED_USER,
    },
    {
      cas: 'admin, non déclaré',
      s: { declaree: false, isAdmin: true },
      attendu: ScenarioCollectivitesAdherentes.UNDECLARED_ADMIN,
    },
    {
      cas: 'membre, non déclaré, avec admin',
      s: { declaree: false, isAdmin: false, administrateurs: [ADMIN] },
      attendu: ScenarioCollectivitesAdherentes.UNDECLARED_USER_WITH_ADMIN,
    },
    {
      cas: 'membre, non déclaré, sans admin',
      s: { declaree: false, isAdmin: false, administrateurs: [] },
      attendu: ScenarioCollectivitesAdherentes.UNDECLARED_USER_WITHOUT_ADMIN,
    },
  ])('$cas → $attendu', ({ s, attendu }) => {
    expect(resolveScenario(statut(s))).toBe(attendu);
  });
});

describe('isUndeclaredScenario', () => {
  it.each([
    ScenarioCollectivitesAdherentes.UNDECLARED_ADMIN,
    ScenarioCollectivitesAdherentes.UNDECLARED_USER_WITH_ADMIN,
    ScenarioCollectivitesAdherentes.UNDECLARED_USER_WITHOUT_ADMIN,
  ])('is true for %s', (scenario) => {
    expect(isUndeclaredScenario(scenario)).toBe(true);
  });

  it.each([
    ScenarioCollectivitesAdherentes.DECLARED_ADMIN,
    ScenarioCollectivitesAdherentes.DECLARED_USER,
    null,
  ])('is false for %s', (scenario) => {
    expect(isUndeclaredScenario(scenario)).toBe(false);
  });
});

describe('isDeclaredScenario', () => {
  it.each([
    ScenarioCollectivitesAdherentes.DECLARED_ADMIN,
    ScenarioCollectivitesAdherentes.DECLARED_USER,
  ])('is true for %s', (scenario) => {
    expect(isDeclaredScenario(scenario)).toBe(true);
  });

  it.each([
    ScenarioCollectivitesAdherentes.UNDECLARED_ADMIN,
    ScenarioCollectivitesAdherentes.UNDECLARED_USER_WITH_ADMIN,
    ScenarioCollectivitesAdherentes.UNDECLARED_USER_WITHOUT_ADMIN,
    null,
  ])('is false for %s', (scenario) => {
    expect(isDeclaredScenario(scenario)).toBe(false);
  });
});
