import { Provider } from '@angular/core';
import { CollectivitesAdherentesFacade } from './collectivites-adherentes.facade';
import { CollectivitesAdherentesStore } from './collectivites-adherentes.store';

export function provideCollectivitesAdherentes(): Provider[] {
  return [CollectivitesAdherentesFacade, CollectivitesAdherentesStore];
}
