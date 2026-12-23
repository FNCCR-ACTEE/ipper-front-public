import { InjectionToken, Signal } from '@angular/core';
import { DemandeAjoutOpStatut, DemandeStatutOption } from './demandes-ajouts.model';

export interface DemandesAjoutsListFacade {
  readonly resultsCount: Signal<number>;
  readonly sortCount: Signal<number>;
  readonly statutFilter: Signal<DemandeAjoutOpStatut | null>;
  readonly statutOptions: Signal<DemandeStatutOption[]>;
  readonly searchLabel: string;
  setSearchQuery(query: string): void;
  setStatutFilter(statut: DemandeAjoutOpStatut | null): void;
  openSortModal(): Promise<void>;
}

export const DEMANDES_AJOUTS_LIST_FACADE = new InjectionToken<DemandesAjoutsListFacade>(
  'DEMANDES_AJOUTS_LIST_FACADE',
);
