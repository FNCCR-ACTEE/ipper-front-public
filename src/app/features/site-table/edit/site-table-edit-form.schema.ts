import { applyWhen, type SchemaPathTree } from '@angular/forms/signals';
import {
  applyAnneeConstructionRules,
  applyBatimentNomRules,
  applySirenRules,
  applySurfaceRules,
} from '@domains/batiment/forms/batiment-rules.schema';
import { applySiteNomRules } from '@domains/sites/forms/site-rules.schema';
import { RowFormModel } from './site-table-edit-form.model';

export interface SiteTableEditFormSchemaContext {
  otherBatimentNames: (siteId: string | null, batimentId: string) => string[];
}

export function siteTableEditRowSchema(
  row: SchemaPathTree<RowFormModel>,
  context: SiteTableEditFormSchemaContext,
): void {
  applyWhen(
    row,
    ({ value }) => value().kind === 'site',
    (site) => applySiteNomRules(site.nom),
  );
  applyWhen(
    row,
    ({ value }) => value().kind === 'batiment',
    (batiment) => {
      applyBatimentNomRules(batiment.nom, {
        otherBatimentNames: ({ valueOf }) =>
          context.otherBatimentNames(valueOf(batiment.siteId), valueOf(batiment.id)),
      });
      applySurfaceRules(batiment, { surfacePlancherRequired: true });
      applyAnneeConstructionRules(batiment.anneeConstruction);
      applySirenRules(batiment, { debounceMs: 0, lookupOnlyWhenDirty: true });
    },
  );
}
