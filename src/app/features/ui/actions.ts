import { createActionGroup, emptyProps, props } from '@ngrx/store';

export const uiActions = createActionGroup({
  source: 'OP',
  events: {
    toggleNavigation: emptyProps(),
    toggleUpdateBatiment: props<{ isOpened: boolean }>(),
  },
});
