import { personFullName } from './person.utils';

describe('personFullName', () => {
  it('should join the first and last names', () => {
    expect(personFullName({ prenom: 'Alexandra', nom: 'Kostanov' })).toBe(
      'Alexandra Kostanov',
    );
  });

  it('should skip missing or blank parts', () => {
    expect(personFullName({ prenom: null, nom: ' Kostanov ' })).toBe('Kostanov');
    expect(personFullName({ prenom: '  ', nom: null })).toBe('');
  });

  it('should return an empty string without a person', () => {
    expect(personFullName(null)).toBe('');
    expect(personFullName(undefined)).toBe('');
  });
});
