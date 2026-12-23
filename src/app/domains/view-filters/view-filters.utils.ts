import {
  SITES_VIEW_FILTERS_ENTITY,
  ViewFilters,
  ViewFilterVisibility,
} from './view-filters.model';

export function isViewFilterEntity(view: ViewFilters, entity: string): boolean {
  const viewEntity = view.filters?.entity;
  if (!viewEntity) {
    return entity === SITES_VIEW_FILTERS_ENTITY;
  }
  return viewEntity === entity;
}

export function viewFiltersToSave(
  current: ViewFilters[],
  next: ViewFilterVisibility[],
): ViewFilters[] {
  const viewById = new Map(current.map((view) => [view.id, view]));
  const items = next.flatMap(({ id, isHidden }) => {
    const view = viewById.get(id);
    return view ? [{ view, isHidden }] : [];
  });
  const isReordered = items.some(({ view }, index) => current[index]?.id !== view.id);
  if (isReordered) {
    return items.map(({ view, isHidden }, position) => ({ ...view, isHidden, position }));
  }
  return items
    .filter(({ view, isHidden }) => !!view.isHidden !== isHidden)
    .map(({ view, isHidden }) => ({ ...view, isHidden }));
}
