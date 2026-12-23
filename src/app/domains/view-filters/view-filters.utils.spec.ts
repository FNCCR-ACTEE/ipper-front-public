import { ViewFilters } from './view-filters.model';
import { viewFiltersToSave } from './view-filters.utils';

const view = (id: string, display: Partial<ViewFilters> = {}): ViewFilters => ({
  id,
  name: `Vue ${id}`,
  icon: 'tag',
  opId: 'op-1',
  filters: { filters: [], sort: [] },
  ...display,
});

const orderedView = (
  id: string,
  position: number,
  display: Partial<ViewFilters> = {},
): ViewFilters => ({ ...view(id, display), position });

describe('viewFiltersToSave', () => {
  const current = [
    orderedView('a', 0),
    orderedView('b', 1, { isHidden: true }),
    orderedView('c', 2, { isHidden: false }),
  ];

  it('should return nothing without any change, an absent isHidden counting as false', () => {
    expect(
      viewFiltersToSave(current, [
        { id: 'a', isHidden: false },
        { id: 'b', isHidden: true },
        { id: 'c', isHidden: false },
      ]),
    ).toEqual([]);
  });

  it('should only return the views whose visibility changed, positions untouched', () => {
    expect(
      viewFiltersToSave(current, [
        { id: 'a', isHidden: true },
        { id: 'b', isHidden: true },
        { id: 'c', isHidden: false },
      ]),
    ).toEqual([orderedView('a', 0, { isHidden: true })]);
  });

  it('should return every view with its new position and visibility when the order changed', () => {
    expect(
      viewFiltersToSave(current, [
        { id: 'c', isHidden: false },
        { id: 'a', isHidden: false },
        { id: 'b', isHidden: false },
      ]),
    ).toEqual([
      orderedView('c', 0, { isHidden: false }),
      orderedView('a', 1, { isHidden: false }),
      orderedView('b', 2, { isHidden: false }),
    ]);
  });

  it('should ignore views that no longer exist', () => {
    expect(viewFiltersToSave(current, [{ id: 'deleted', isHidden: true }])).toEqual([]);
  });
});
