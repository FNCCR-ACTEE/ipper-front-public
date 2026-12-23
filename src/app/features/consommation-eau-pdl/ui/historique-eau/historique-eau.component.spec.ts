import { signal } from '@angular/core';
import { ComponentFixtureAutoDetect, TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { ConsommationEauPdlFacade } from '../../consommation-eau-pdl.facade';
import { WaterHistoryRow } from '../../consommation-eau-pdl.utils';
import { HistoriqueEauComponent } from './historique-eau.component';

describe('HistoriqueEauComponent', () => {
  const row: WaterHistoryRow = {
    annee: 2025,
    id: 'b',
    volume: 1940,
    volumeLabel: '1 940',
    detail: '',
  };

  const setup = async (resultCount = 1) => {
    const saveYear = vi.fn().mockResolvedValue(undefined);
    TestBed.configureTestingModule({
      imports: [HistoriqueEauComponent],
      providers: [
        { provide: ComponentFixtureAutoDetect, useValue: true },
        {
          provide: ConsommationEauPdlFacade,
          useValue: {
            unit: signal('m³'),
            rows: signal([{ id: '2025', data: row }]),
            resultCount: signal(resultCount),
            canWrite: signal(true),
            canDelete: signal(true),
            isEditing: signal(true),
            saveState: signal('idle'),
            minutesSinceLastSave: signal(null),
            selectedCount: signal(0),
            isYearSelected: () => false,
            saveYear,
          },
        },
      ],
    });
    const fixture = TestBed.createComponent(HistoriqueEauComponent);
    await fixture.whenStable();
    const input = (fixture.nativeElement as HTMLElement).querySelector<HTMLInputElement>(
      '.volume-cell input',
    )!;
    const leaveWith = (value: string) => {
      input.value = value;
      input.dispatchEvent(new Event('focusout', { bubbles: true }));
    };
    return { element: fixture.nativeElement as HTMLElement, input, leaveWith, saveYear };
  };

  it.each([
    [1, '1 résultat'],
    [2, '2 résultats'],
  ])('should agree the count with %i displayed years', async (count, label) => {
    const { element } = await setup(count);

    expect(element.querySelector('.historique-card__count')?.textContent?.trim()).toBe(
      label,
    );
  });

  it('should restore the saved volume when the field is cleared', async () => {
    const { input, leaveWith, saveYear } = await setup();

    leaveWith(' ');

    expect(input.value).toBe('1 940');
    expect(saveYear).toHaveBeenCalledWith(row, '1 940');
  });

  it('should save the typed volume when leaving the field', async () => {
    const { input, leaveWith, saveYear } = await setup();

    leaveWith('2000');

    expect(input.value).toBe('2000');
    expect(saveYear).toHaveBeenCalledWith(row, '2000');
  });
});
