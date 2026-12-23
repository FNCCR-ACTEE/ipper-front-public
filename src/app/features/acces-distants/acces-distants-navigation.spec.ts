import {
  accesDistantsTeamRoot,
  isAccesDistantsListUrl,
} from './acces-distants-navigation';

describe('accesDistantsTeamRoot', () => {
  it('s’arrête à gestion-equipe, même depuis un tiroir', () => {
    expect(
      accesDistantsTeamRoot(
        '/app/243300316/gestion-equipe/acces-distants/nouvelle?from=list',
      ),
    ).toBe('/app/243300316/gestion-equipe');
  });

  it('retire le segment accès distants si la page équipe est absente', () => {
    expect(accesDistantsTeamRoot('/acces-distants/abc')).toBe('');
  });
});

describe('isAccesDistantsListUrl', () => {
  it('reconnaît la liste et pas les tiroirs', () => {
    expect(isAccesDistantsListUrl('/app/243300316/gestion-equipe/acces-distants')).toBe(
      true,
    );
    expect(isAccesDistantsListUrl('/app/243300316/gestion-equipe/acces-distants/')).toBe(
      true,
    );
    expect(
      isAccesDistantsListUrl('/app/243300316/gestion-equipe/acces-distants/nouvelle'),
    ).toBe(false);
    expect(
      isAccesDistantsListUrl('/app/243300316/gestion-equipe/acces-distants/cle-1'),
    ).toBe(false);
    expect(
      isAccesDistantsListUrl(
        '/app/243300316/gestion-equipe/acces-distants/cle-1/renouveler',
      ),
    ).toBe(false);
  });
});
