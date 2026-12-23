import { OP, TypeOP } from '@domains/op/op.models';
import {
  administratorNames,
  organismeTypeLabel,
  teamSummary,
  toTeamMemberAvatar,
} from './mon-organisme.utils';

const op = (typeOp: TypeOP, children: OP[] = []): OP => ({
  id: '213905234',
  nom: 'Saumur Agglomération',
  typeOp,
  children,
});

describe('organismeTypeLabel', () => {
  it('should return null without an OP', () => {
    expect(organismeTypeLabel(undefined)).toBeNull();
  });

  it('should prefix the type of a parent OP', () => {
    expect(organismeTypeLabel(op(TypeOP.CA, [op(TypeOP.COMMUNE)]))).toEqual({
      prefix: 'Organisme parent (OP) :',
      type: 'Communauté d’agglomération',
    });
  });

  it('should prefix the type of an OP without children as a public organisation', () => {
    expect(organismeTypeLabel(op(TypeOP.COMMUNE))).toEqual({
      prefix: 'Organisme public (OP) :',
      type: 'Commune',
    });
  });
});

describe('administratorNames', () => {
  it('should join the names of the administrators with commas', () => {
    expect(
      administratorNames([
        { prenom: 'Clémence', nom: 'White', isAdmin: true },
        { prenom: 'Kristof', nom: 'Sona', isAdmin: false },
        { prenom: 'Jacques', nom: 'Dupond', isAdmin: true },
      ]),
    ).toBe('Clémence White, Jacques Dupond');
  });

  it('should skip missing name parts and empty people', () => {
    expect(
      administratorNames([
        { prenom: null, nom: 'White', isAdmin: true },
        { prenom: null, nom: null, isAdmin: true },
      ]),
    ).toBe('White');
  });
});

describe('toTeamMemberAvatar', () => {
  it('should build initials, full name and admin flag', () => {
    expect(toTeamMemberAvatar({ prenom: 'Ada', nom: 'Lovelace', isAdmin: true })).toEqual(
      {
        initials: 'AL',
        fullName: 'Ada Lovelace',
        isAdmin: true,
      },
    );
  });

  it('should fall back for a member without a name', () => {
    expect(toTeamMemberAvatar({ prenom: null, nom: null, isAdmin: false })).toEqual({
      initials: '?',
      fullName: 'Nom non renseigné',
      isAdmin: false,
    });
  });
});

describe('teamSummary', () => {
  it('should use the plural form', () => {
    expect(teamSummary(6, 3)).toBe('6 utilisateurs dont 3 administrateurs.');
  });

  it('should use the singular form for 0 and 1', () => {
    expect(teamSummary(1, 1)).toBe('1 utilisateur dont 1 administrateur.');
    expect(teamSummary(2, 0)).toBe('2 utilisateurs dont 0 administrateur.');
  });
});
