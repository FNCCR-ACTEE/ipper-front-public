import { PointDeLivraison } from '@domains/pdls/models/pdls.model';
import { isMultiSitePdl, resolvePdlDeletionPlan } from './delete-site-pdl-choices';

const pdl = (id: string, siteCount = 1): PointDeLivraison =>
  ({
    id,
    distribution: {
      items: Array.from({ length: siteCount }, (_, i) => ({ siteId: `s${i}` })),
    },
  }) as PointDeLivraison;

describe('isMultiSitePdl', () => {
  it('should be false for a PDL linked to a single site', () => {
    expect(isMultiSitePdl(pdl('a'))).toBe(false);
  });

  it('should be true for a PDL linked to several sites', () => {
    expect(isMultiSitePdl(pdl('a', 2))).toBe(true);
  });
});

describe('resolvePdlDeletionPlan', () => {
  it('should leave PDLs without choice out of the plan', () => {
    expect(resolvePdlDeletionPlan([pdl('a'), pdl('b')], {})).toEqual({
      toDissociate: [],
      toDelete: [],
    });
  });

  it('should split PDLs according to the choices', () => {
    expect(
      resolvePdlDeletionPlan([pdl('a'), pdl('b')], { a: 'dissociate', b: 'delete' }),
    ).toEqual({ toDissociate: ['a'], toDelete: ['b'] });
  });

  it('should always dissociate a multi-site PDL, whatever the choice', () => {
    expect(resolvePdlDeletionPlan([pdl('a', 2)], {})).toEqual({
      toDissociate: ['a'],
      toDelete: [],
    });
    expect(resolvePdlDeletionPlan([pdl('a', 2)], { a: 'delete' })).toEqual({
      toDissociate: ['a'],
      toDelete: [],
    });
  });

  it('should ignore choices about PDLs that are not in the list', () => {
    expect(resolvePdlDeletionPlan([pdl('a')], { z: 'delete' })).toEqual({
      toDissociate: [],
      toDelete: [],
    });
  });
});
