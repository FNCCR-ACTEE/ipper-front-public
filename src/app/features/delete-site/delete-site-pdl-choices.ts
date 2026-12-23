import { PointDeLivraison } from '@domains/pdls/models/pdls.model';
import { PdlDeletionChoice, PdlDeletionPlan } from './delete-site.model';

export function isMultiSitePdl(pdl: PointDeLivraison): boolean {
  return pdl.distribution.items.length > 1;
}

export function resolvePdlDeletionPlan(
  pdls: PointDeLivraison[],
  choices: Record<string, PdlDeletionChoice>,
): PdlDeletionPlan {
  const plan: PdlDeletionPlan = { toDissociate: [], toDelete: [] };
  for (const pdl of pdls) {
    const choice = isMultiSitePdl(pdl) ? 'dissociate' : choices[pdl.id];
    if (choice === 'dissociate') plan.toDissociate.push(pdl.id);
    if (choice === 'delete') plan.toDelete.push(pdl.id);
  }
  return plan;
}
