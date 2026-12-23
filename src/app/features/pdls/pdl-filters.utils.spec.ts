import type { TypeEnergie } from '@domains/pdls/models/pdl-type-energie.model';
import type { PdlTableRow } from '@domains/pdls/models/pdls.model';
import { FilterCondition, StatusFilterRelation } from '@shared/types/filter-sort.types';
import { PdlFiltersState } from './pdl-filters.models';
import {
  applyPdlFilters,
  buildEnergyFilterOptions,
  conditionsToPdlFilters,
  pdlFiltersToConditions,
} from './pdl-filters.utils';

const PDLS = [
  { id: 'a', typeEnergie: 'electricite', typeRattachement: 'armoire_eclairage' },
  { id: 'b', typeEnergie: 'electricite', typeRattachement: 'sites_batiments' },
  { id: 'c', typeEnergie: 'gaz_naturel', typeRattachement: 'sites_batiments' },
] as PdlTableRow[];

describe('pdl-filters.utils', () => {
  it('should restore the filters saved as conditions', () => {
    const filters: PdlFiltersState = {
      typeEnergie: ['electricite', 'eau'],
      typeRattachement: ['armoire_eclairage'],
    };

    expect(conditionsToPdlFilters(pdlFiltersToConditions(filters))).toEqual(filters);
  });

  it('should ignore a saved condition without value', () => {
    expect(
      conditionsToPdlFilters([
        {
          id: 'pdl-type-energie',
          category: "Type d'énergie",
          relation: StatusFilterRelation.IS_ONE_OF,
          value: undefined,
        } as unknown as FilterCondition,
      ]),
    ).toEqual({ typeEnergie: [], typeRattachement: [] });
  });

  it('should save no condition without filter', () => {
    expect(pdlFiltersToConditions({ typeEnergie: [], typeRattachement: [] })).toEqual([]);
  });

  it.each<[string, PdlFiltersState, string[]]>([
    ['no filter', { typeEnergie: [], typeRattachement: [] }, ['a', 'b', 'c']],
    [
      'the attachment alone',
      { typeEnergie: [], typeRattachement: ['sites_batiments'] },
      ['b', 'c'],
    ],
    [
      'the attachment and the energy',
      { typeEnergie: ['electricite'], typeRattachement: ['sites_batiments'] },
      ['b'],
    ],
    [
      'several values of a filter',
      { typeEnergie: ['electricite', 'gaz_naturel'], typeRattachement: [] },
      ['a', 'b', 'c'],
    ],
  ])('should filter with %s', (_, filters, expected) => {
    expect(applyPdlFilters(PDLS, filters).map(({ id }) => id)).toEqual(expected);
  });

  it('should offer the energies of the PDLs and those already selected', () => {
    const typeEnergies = ['gaz_naturel', 'electricite', 'eau', 'rcu'].map((code) => ({
      code,
      label: code,
    })) as TypeEnergie[];

    expect(
      buildEnergyFilterOptions(PDLS, typeEnergies, ['eau']).map(({ value }) => value),
    ).toEqual(['eau', 'electricite', 'gaz_naturel']);
  });
});
