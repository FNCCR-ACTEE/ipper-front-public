import {
  getActiveTableStore,
  resetTableFilters,
  SitesTableStore,
  SitesTableStores,
  toSelectedFilter,
} from './site-header.utils';

const tableStoreMock = () =>
  ({
    setFilterConditions: vi.fn(),
    setSortConditions: vi.fn(),
  }) as unknown as SitesTableStore;

describe('site-header.utils', () => {
  describe('toSelectedFilter', () => {
    it('should recognise « Tous mes sites »', () => {
      expect(toSelectedFilter('all')).toBe('all');
    });

    it('should recognise « Sites non localisés »', () => {
      expect(toSelectedFilter('not-located')).toBe('not-located');
    });

    it('should treat any other id as a saved view', () => {
      expect(toSelectedFilter('view-42')).toBe('custom');
    });
  });

  describe('getActiveTableStore', () => {
    const tableStores: SitesTableStores = {
      located: tableStoreMock(),
      notLocated: tableStoreMock(),
    };

    it('should return the not-located table for « Sites non localisés »', () => {
      expect(getActiveTableStore('not-located', tableStores)).toBe(
        tableStores.notLocated,
      );
    });

    it.each(['all', 'custom'] as const)(
      'should return the located table for the "%s" filter',
      (selectedFilter) => {
        expect(getActiveTableStore(selectedFilter, tableStores)).toBe(
          tableStores.located,
        );
      },
    );
  });

  describe('resetTableFilters', () => {
    it('should clear the filters and sorts of the table', () => {
      const tableStore = tableStoreMock();

      resetTableFilters(tableStore);

      expect(tableStore.setFilterConditions).toHaveBeenCalledWith([]);
      expect(tableStore.setSortConditions).toHaveBeenCalledWith([]);
    });
  });
});
