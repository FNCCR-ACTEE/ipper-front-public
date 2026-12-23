import { patchState, signalStore, withMethods, withState } from '@ngrx/signals';
import {
  DECLARATIONS_PERIMETRE_TABS,
  DeclarationsPerimetreTab,
} from './declarations-perimetre.model';

interface DeclarationsPerimetreTabsState {
  lastTab: DeclarationsPerimetreTab;
}

const initialState: DeclarationsPerimetreTabsState = {
  lastTab: DECLARATIONS_PERIMETRE_TABS.VERIFICATIONS,
};

export const DeclarationsPerimetreTabsStore = signalStore(
  { providedIn: 'root' },
  withState(initialState),
  withMethods((store) => ({
    setLastTab(tab: DeclarationsPerimetreTab): void {
      patchState(store, { lastTab: tab });
    },
  })),
);
