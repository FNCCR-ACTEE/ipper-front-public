import { provideZonelessChangeDetection, signal } from '@angular/core';
import {
  ComponentFixture,
  ComponentFixtureAutoDetect,
  TestBed,
} from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { within } from '@testing-library/angular';
import { VerificationsPerimetreFacade } from '../../verifications-perimetre.facade';
import { toStatutFilterOptions } from '../../verifications-perimetre.utils';
import { VerificationsPerimetreToolbarComponent } from './verifications-perimetre-toolbar.component';

describe('VerificationsPerimetreToolbarComponent', () => {
  let fixture: ComponentFixture<VerificationsPerimetreToolbarComponent>;
  const total = signal(12);
  const setStatusFilter = vi
    .fn()
    .mockName('VerificationsPerimetreFacade.setStatusFilter');
  const setOrderDirection = vi
    .fn()
    .mockName('VerificationsPerimetreFacade.setOrderDirection');

  const selects = () => fixture.debugElement.queryAll(By.css('actee-select-input'));

  beforeEach(async () => {
    total.set(12);
    setStatusFilter.mockClear();
    setOrderDirection.mockClear();

    TestBed.configureTestingModule({
      imports: [VerificationsPerimetreToolbarComponent],
      providers: [
        provideZonelessChangeDetection(),
        { provide: ComponentFixtureAutoDetect, useValue: true },
        {
          provide: VerificationsPerimetreFacade,
          useValue: {
            total,
            statusFilter: signal('a_verifier'),
            statutFilterOptions: signal(
              toStatutFilterOptions({ aVerifier: 4, verifie: 8 }),
            ),
            orderDirection: signal('desc'),
            setStatusFilter,
            setOrderDirection,
          },
        },
      ],
    });
    fixture = TestBed.createComponent(VerificationsPerimetreToolbarComponent);
    await fixture.whenStable();
  });

  it('should display the results count', () => {
    expect(within(fixture.nativeElement).getByRole('status').textContent?.trim()).toBe(
      '12 résultats',
    );
  });

  it('should hand the status options and the current filter to the select', () => {
    const [statutSelect] = selects();

    expect(
      statutSelect.componentInstance.options().map((o: { label: string }) => o.label),
    ).toEqual(['Tous les statuts', 'À vérifier (4)', 'Vérifié (8)']);
    expect(statutSelect.componentInstance.value()).toBe('a_verifier');
  });

  it('should apply the selected status, "all" being null', () => {
    const [statutSelect] = selects();

    statutSelect.triggerEventHandler('valueChange', 'verifie');
    expect(setStatusFilter).toHaveBeenCalledWith('verifie');

    statutSelect.triggerEventHandler('valueChange', '');
    expect(setStatusFilter).toHaveBeenCalledWith(null);
  });

  it('should apply the selected sort direction, "desc" by default', () => {
    const [, orderSelect] = selects();

    orderSelect.triggerEventHandler('valueChange', 'asc');
    expect(setOrderDirection).toHaveBeenCalledWith('asc');

    orderSelect.triggerEventHandler('valueChange', null);
    expect(setOrderDirection).toHaveBeenCalledWith('desc');
  });
});
