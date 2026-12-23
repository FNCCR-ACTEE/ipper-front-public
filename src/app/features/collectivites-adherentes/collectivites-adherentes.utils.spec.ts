import { CollectiviteAdherente } from '@domains/declarations-perimetre/declarations-perimetre.models';
import { filterCollectivites, sortCollectivites } from './collectivites-adherentes.utils';

const collectivite = (nom: string, siren: string | null): CollectiviteAdherente => ({
  id: siren ?? nom,
  nom,
  typeOp: 'COMMUNE',
  siren,
});

const ALLONNES = collectivite('Allonnes', '214900016');
const DOUE = collectivite('Doué-en-Anjou', '200060549');
const ECOUFLANT = collectivite('Écouflant', '214901238');
const GENNES = collectivite('Gennes-Val-de-Loire', '200060879');

describe('sortCollectivites', () => {
  it('should sort by name, ignoring case and accents', () => {
    expect(sortCollectivites([GENNES, ECOUFLANT, ALLONNES, DOUE])).toEqual([
      ALLONNES,
      DOUE,
      ECOUFLANT,
      GENNES,
    ]);
  });

  it('should not mutate the given list', () => {
    const list = [GENNES, ALLONNES];

    sortCollectivites(list);

    expect(list).toEqual([GENNES, ALLONNES]);
  });
});

describe('filterCollectivites', () => {
  const list = [ALLONNES, DOUE, ECOUFLANT, GENNES];

  it('should keep the whole list below 2 characters', () => {
    expect(filterCollectivites(list, '')).toBe(list);
    expect(filterCollectivites(list, ' d ')).toBe(list);
  });

  it('should match a part of the name, ignoring case and accents', () => {
    expect(filterCollectivites(list, 'doue')).toEqual([DOUE]);
    expect(filterCollectivites(list, 'ECOU')).toEqual([ECOUFLANT]);
  });

  it('should match a part of the SIREN, spaces included', () => {
    expect(filterCollectivites(list, '200 060')).toEqual([DOUE, GENNES]);
    expect(filterCollectivites(list, '2149012')).toEqual([ECOUFLANT]);
  });

  it('should return an empty list without a match', () => {
    expect(filterCollectivites(list, 'Paris')).toEqual([]);
  });

  it('should ignore a collectivité without SIREN on a SIREN search', () => {
    expect(filterCollectivites([collectivite('Sans siren', null)], '200')).toEqual([]);
  });
});
