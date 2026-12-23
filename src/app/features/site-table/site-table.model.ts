import type { NiveauHpe } from '@domains/batiment/batiment.model';

export const HPE_HEADER_TOOLTIP =
  'Ce champ indique si le bâtiment atteint un niveau de performance énergétique élevée. Le niveau HPE (Haute Performance Énergétique) correspond au standard RT 2012, requis par la directive européenne EPBD.';

export interface SiteTableRow extends Record<string, unknown> {
  op: string | null;
  id: string;
  nom: string;
  commune: string | null;
  adresse: string | null;
  adresseManquante: boolean;
  notLocated: boolean;
  usage: string | null;
  niveauHpe: NiveauHpe | null;
  surface: number;
  consommation: number | null;
  isExpanded: boolean;
  isSubRow: boolean;
  siteId?: string;
}
