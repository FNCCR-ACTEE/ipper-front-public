import { patchState, signalStore, withMethods, withState } from '@ngrx/signals';
import { ClesApiTab, CLES_API_TABS } from './cles-api.model';

interface ClesApiTabsState {
  lastTab: ClesApiTab;
}

const initialState: ClesApiTabsState = {
  lastTab: CLES_API_TABS.INTERNES,
};

export const ClesApiTabsStore = signalStore(
  { providedIn: 'root' },
  withState(initialState),
  withMethods((store) => ({
    setLastTab(tab: ClesApiTab): void {
      patchState(store, { lastTab: tab });
    },
  })),
);
