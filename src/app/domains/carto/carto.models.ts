import type { MultiPolygon, Polygon } from 'geojson';
import type { Usage } from '@shared/tools/usages.utils';

export type CartoLayer = 'sites' | 'batiments';

export type ContourGeometry = Polygon | MultiPolygon;

export interface SitePointProperties {
  id: string;
  nom: string;
  usagePrincipal: Usage;
}
