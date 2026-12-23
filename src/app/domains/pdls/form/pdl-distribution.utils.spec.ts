import { enrichDistributionWithBatimentsFromStore } from './pdl-distribution.utils';
import { SiteFormDistribution } from './pdl-form.model';

describe('enrichDistributionWithBatimentsFromStore', () => {
  const items: SiteFormDistribution[] = [
    {
      siteId: 'site-1',
      siteName: 'Site A',
      percentage: '100',
      batiments: [],
    },
  ];

  it('should populate empty batiments from the entity map', () => {
    const result = enrichDistributionWithBatimentsFromStore(items, {
      'site-1': {
        id: 'site-1',
        batiments: [{ id: 'bat-1', nom: 'Bâtiment A' } as never],
      },
    });

    expect(result[0].batiments).toEqual([
      { batimentId: 'bat-1', batimentName: 'Bâtiment A', percentage: '' },
    ]);
  });

  it('should leave items unchanged when batiments are already populated', () => {
    const populatedItems: SiteFormDistribution[] = [
      {
        ...items[0],
        batiments: [{ batimentId: 'bat-1', batimentName: 'Existing', percentage: '50' }],
      },
    ];

    const result = enrichDistributionWithBatimentsFromStore(populatedItems, {
      'site-1': {
        id: 'site-1',
        batiments: [{ id: 'bat-2', nom: 'Other' } as never],
      },
    });

    expect(result).toEqual(populatedItems);
  });
});
