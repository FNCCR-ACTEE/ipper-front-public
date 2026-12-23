import { validate, validateTree, type SchemaPathTree } from '@angular/forms/signals';
import { getMessageError } from '@shared/tools/error-messages';
import { integer } from '@shared/tools/signal-validators';
import { SitesFiltersFormModel } from './sites-filters.models';
import { parseSurface } from './sites-filters.utils';

function nonNegativeSurface(
  value: string,
): { kind: string; message: string } | undefined {
  if (value == null || value === '') {
    return undefined;
  }
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed >= 0) {
    return undefined;
  }
  return { kind: 'min', message: getMessageError('ER_040') };
}

export function sitesFiltersSchema(p: SchemaPathTree<SitesFiltersFormModel>): void {
  integer(p.surfaceMin);
  integer(p.surfaceMax);
  validate(p.surfaceMin, ({ value }) => nonNegativeSurface(value()));
  validate(p.surfaceMax, ({ value }) => nonNegativeSurface(value()));

  validateTree(p, ({ value, fieldTree }) => {
    const min = parseSurface(value().surfaceMin);
    const max = parseSurface(value().surfaceMax);
    if (min !== null && max !== null && max < min) {
      const error = { kind: 'surfaceRange', message: getMessageError('ER_037') };
      return [
        { ...error, fieldTree: fieldTree.surfaceMin },
        { ...error, fieldTree: fieldTree.surfaceMax },
      ];
    }
    return undefined;
  });
}
