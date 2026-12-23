import { TestBed } from '@angular/core/testing';
import { SitesFiltersForm } from './sites-filters.form';
import { EMPTY_SITES_FILTERS } from './sites-filters.models';

describe('SitesFiltersForm – surface range validation', () => {
  let service: SitesFiltersForm;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [SitesFiltersForm] });
    service = TestBed.inject(SitesFiltersForm);
  });

  it('is valid when both bounds are empty', () => {
    expect(service.form().invalid()).toBe(false);
  });

  it('is valid when only one bound is set', () => {
    service.patch({ surfaceMin: 5000 });
    expect(service.form().invalid()).toBe(false);
    expect(service.form.surfaceMin().errors().length).toBe(0);
  });

  it('is valid when max >= min', () => {
    service.setFromState({
      ...EMPTY_SITES_FILTERS,
      surfaceMin: 100,
      surfaceMax: 1000,
    });
    expect(service.form().invalid()).toBe(false);
  });

  it('flags a surfaceRange error on both bounds when max < min', () => {
    service.setFromState({
      ...EMPTY_SITES_FILTERS,
      surfaceMin: 5000,
      surfaceMax: 440,
    });

    expect(service.form().invalid()).toBe(true);
    expect(service.form.surfaceMin().errors()[0].kind).toBe('surfaceRange');
    expect(service.form.surfaceMax().errors()[0].kind).toBe('surfaceRange');
    expect(service.form.surfaceMax().errors()[0].message).toContain('surface maximum');
  });

  it('rejects decimals with ER_013', () => {
    service.patch({ surfaceMin: 12.5 as unknown as number });
    service.model.update((current) => ({ ...current, surfaceMin: '12.5' }));

    expect(service.form().invalid()).toBe(true);
    expect(service.form.surfaceMin().errors()[0].message).toContain('entier');
  });

  it('rejects a negative value with ER_040 and accepts zero', () => {
    service.model.update((current) => ({ ...current, surfaceMin: '-1' }));
    expect(
      service.form
        .surfaceMin()
        .errors()
        .some((error) => error.kind === 'min'),
    ).toBe(true);
    expect(service.form.surfaceMin().errors()[0].message).toContain('positive');

    service.model.update((current) => ({ ...current, surfaceMin: '0' }));
    expect(service.form.surfaceMin().errors().length).toBe(0);
  });

  it('clears the error once the range becomes coherent', () => {
    service.setFromState({
      ...EMPTY_SITES_FILTERS,
      surfaceMin: 5000,
      surfaceMax: 440,
    });
    expect(service.form().invalid()).toBe(true);

    service.patch({ surfaceMax: 6000 });
    expect(service.form().invalid()).toBe(false);
  });
});
