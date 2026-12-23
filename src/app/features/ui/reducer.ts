import { createReducer, on } from '@ngrx/store';
import { UIState } from './types';
import { uiActions } from './actions';

export const initialUIState: UIState = {
  navigationMinimized: false,
  updateBatimentOpened: false,
  sitesLoading: true,
};

export const uiReducer = createReducer(
  initialUIState,
  on(uiActions.toggleNavigation, (state) => {
    return {
      ...state,
      navigationMinimized: !state.navigationMinimized,
    };
  }),
  on(uiActions.toggleUpdateBatiment, (state, action) => {
    return {
      ...state,
      updateBatimentOpened: action.isOpened,
    };
  }),
);
