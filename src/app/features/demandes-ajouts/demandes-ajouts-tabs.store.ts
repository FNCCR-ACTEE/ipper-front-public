import { patchState, signalStore, withMethods, withState } from '@ngrx/signals';
import { DEMANDES_AJOUTS_TABS, DemandesAjoutsTab } from './demandes-ajouts.model';

interface DemandesAjoutsTabsState {
  lastTab: DemandesAjoutsTab;
}

const initialState: DemandesAjoutsTabsState = {
  lastTab: DEMANDES_AJOUTS_TABS.PRIVES,
};

export const DemandesAjoutsTabsStore = signalStore(
  { providedIn: 'root' },
  withState(initialState),
  withMethods((store) => ({
    setLastTab(tab: DemandesAjoutsTab): void {
      patchState(store, { lastTab: tab });
    },
  })),
);
