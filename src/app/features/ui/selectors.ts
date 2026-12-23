import { createFeatureSelector, createSelector } from '@ngrx/store';
import { UIState } from './types';

export const selectUIState = createFeatureSelector<UIState>('ui');

export const isNavigationMinimized = createSelector(
  selectUIState,
  (state) => state.navigationMinimized,
);

export const isUpdateBatimentOpened = createSelector(
  selectUIState,
  (state) => state.updateBatimentOpened,
);

export const isSitesLoading = createSelector(
  selectUIState,
  (state) => state.sitesLoading,
);
