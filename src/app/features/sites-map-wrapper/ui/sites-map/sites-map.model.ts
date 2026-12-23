import { Site } from '@domains/sites/sites.models';
import type { IconEnergyName } from '@shared/components/icons/icon-energy/icon-energy-names';
import { Usage } from '@shared/tools/usages.utils';

export interface ScreenPoint {
  x: number;
  y: number;
}

export interface MapScale {
  widthPx: number;
  label: string;
}

export interface HoveredSite {
  id: string;
  point: ScreenPoint;
}

export interface HoveredSiteLabel {
  nom: string;
  usagePrincipal: Usage;
  x: number;
  y: number;
}

export interface ScreenRect {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

export interface ScreenSize {
  width: number;
  height: number;
}

/** Emprise à l'écran du site sélectionné, dans le repère du canvas de la carte. */
export interface SiteAnchor {
  rect: ScreenRect;
  viewport: ScreenSize;
}

export interface MiniFicheEnergie {
  code: string;
  label: string;
  iconName: IconEnergyName;
}

export interface MiniFicheAdresse {
  rue: string;
  /** Code postal et commune ; absent pour une adresse saisie manuellement. */
  commune: string | null;
  estManuelle: boolean;
}

export interface MiniFiche {
  site: Site;
  usage: Usage | null;
  adresse: MiniFicheAdresse | null;
  surface: number | null;
  surfacesManquantes: number;
  energies: MiniFicheEnergie[];
  visibleEnergies: MiniFicheEnergie[];
  hiddenEnergiesCount: number;
  hiddenEnergiesLabel: string;
  pdlCount: number;
}
