import { signalStore, withMethods, withProps, withState } from '@ngrx/signals';
import { inject } from '@angular/core';
import {
  httpMutation,
  withEntityResources,
  withMutations,
} from '@angular-architects/ngrx-toolkit';
import { ViewFiltersApiService } from './view-filters.api';
import { ViewFilters } from './view-filters.model';

export const initialViewFiltersState = {};

export const ViewFiltersStore = signalStore(
  { providedIn: 'root' },
  withState(initialViewFiltersState),
  withProps(() => ({
    _viewFiltersApiService: inject(ViewFiltersApiService),
  })),
  withEntityResources((store) => store._viewFiltersApiService.viewFiltersResource),
  withMutations((store) => ({
    create: httpMutation<ViewFilters, ViewFilters>({
      request: (payload: ViewFilters) =>
        store._viewFiltersApiService.createViewFilters(payload),
      onSuccess: (response) => {
        store._viewFiltersApiService.viewFiltersResource.reload();
        return response;
      },
    }),
    update: httpMutation({
      request: (payload: ViewFilters) =>
        store._viewFiltersApiService.updateViewFilters(payload),
      onSuccess: () => store._viewFiltersApiService.viewFiltersResource.reload(),
    }),
    delete: httpMutation<string, ViewFilters>({
      request: (id: string) => store._viewFiltersApiService.deleteViewFilters(id),
      onSuccess: (response) => {
        store._viewFiltersApiService.viewFiltersResource.reload();
        return response;
      },
    }),
  })),
  withMethods((store) => ({
    async saveDisplay(views: ViewFilters[]): Promise<void> {
      try {
        await store._viewFiltersApiService.updateViewFiltersList(views);
      } finally {
        store._viewFiltersApiService.viewFiltersResource.reload();
      }
    },
  })),
);
