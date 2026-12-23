import { inputBinding, outputBinding, signal } from '@angular/core';
import {
  ComponentFixture,
  ComponentFixtureAutoDetect,
  TestBed,
} from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, type Mock, vi } from 'vitest';
import { ColumnFilterOption } from './column-filter.model';
import { ColumnFilterComponent } from './column-filter.component';

const OPTIONS: ColumnFilterOption<number>[] = [
  { value: 1, label: 'Janvier' },
  { value: 2, label: 'Février' },
  { value: 3, label: 'Mars' },
];

describe('ColumnFilterComponent', () => {
  let fixture: ComponentFixture<ColumnFilterComponent<number>>;
  let selected: ReturnType<typeof signal<number[]>>;
  let selectedChange: Mock<(value: number[]) => void>;
  let openChange: Mock<(isOpen: boolean) => void>;

  const trigger = (): HTMLButtonElement =>
    fixture.nativeElement.querySelector('button.column-filter__trigger');

  const listbox = (): HTMLElement | null => document.querySelector('[role="listbox"]');

  const options = (): HTMLElement[] =>
    Array.from(document.querySelectorAll<HTMLElement>('[role="option"]'));

  const clearAll = (): HTMLButtonElement | null =>
    document.querySelector('button[aria-label^="Tout effacer"]');

  const open = async (): Promise<void> => {
    trigger().click();
    await fixture.whenStable();
  };

  beforeEach(async () => {
    selected = signal<number[]>([]);
    selectedChange = vi.fn<(value: number[]) => void>();
    openChange = vi.fn<(isOpen: boolean) => void>();

    await TestBed.configureTestingModule({
      imports: [ColumnFilterComponent],
      providers: [{ provide: ComponentFixtureAutoDetect, useValue: true }],
    }).compileComponents();

    fixture = TestBed.createComponent<ColumnFilterComponent<number>>(
      ColumnFilterComponent,
      {
        bindings: [
          inputBinding('label', () => 'Mois'),
          inputBinding('options', () => OPTIONS),
          inputBinding('selected', selected),
          outputBinding('selectedChange', selectedChange),
          outputBinding('openChange', openChange),
        ],
      },
    );
    await fixture.whenStable();
  });

  afterEach(() => {
    document.querySelector('.cdk-overlay-container')?.remove();
  });

  it('should name the trigger after the column and show the filter icon', () => {
    expect(trigger().getAttribute('aria-label')).toBe('Filtrer par mois');
    expect(trigger().querySelector('actee-icon')).not.toBeNull();
    expect(trigger().querySelector('.column-filter__count')).toBeNull();
  });

  it('should announce the active filters and replace the icon with their count', async () => {
    selected.set([1, 2]);
    await fixture.whenStable();

    expect(trigger().getAttribute('aria-label')).toBe(
      'Filtrer par mois, 2 filtres actifs',
    );
    expect(trigger().querySelector('.column-filter__count')?.textContent?.trim()).toBe(
      '2',
    );
    expect(trigger().querySelector('actee-icon')).toBeNull();
  });

  it('should use the singular for a single active filter', async () => {
    selected.set([3]);
    await fixture.whenStable();

    expect(trigger().getAttribute('aria-label')).toBe('Filtrer par mois, 1 filtre actif');
  });

  it('should be collapsed with a listbox popup until opened', () => {
    expect(trigger().getAttribute('aria-haspopup')).toBe('listbox');
    expect(trigger().getAttribute('aria-expanded')).toBe('false');
    expect(trigger().getAttribute('aria-controls')).toBeNull();
    expect(listbox()).toBeNull();
  });

  it('should open a multi-select listbox labelled by the column title', async () => {
    await open();

    const panel = listbox();
    expect(trigger().getAttribute('aria-expanded')).toBe('true');
    expect(trigger().getAttribute('aria-controls')).toBe(panel?.id);
    expect(panel?.getAttribute('aria-multiselectable')).toBe('true');
    const titleId = panel?.getAttribute('aria-labelledby') ?? '';
    expect(document.getElementById(titleId)?.textContent?.trim()).toBe('Mois');
  });

  it('should list every option and reflect the selection', async () => {
    selected.set([2]);
    await open();

    expect(options().map((o) => o.textContent?.trim())).toEqual([
      'Janvier',
      'Février',
      'Mars',
    ]);
    expect(options().map((o) => o.getAttribute('aria-selected'))).toEqual([
      'false',
      'true',
      'false',
    ]);
  });

  it('should emit the new selection when an option is toggled', async () => {
    selected.set([2]);
    await open();

    options()[0].click();
    await fixture.whenStable();

    expect(selectedChange).toHaveBeenCalledWith([2, 1]);
  });

  it('should hide Tout effacer while nothing is selected', async () => {
    await open();

    expect(clearAll()).toBeNull();
  });

  it('should emit an empty selection on Tout effacer', async () => {
    selected.set([1, 2]);
    await open();

    const link = clearAll();
    expect(link?.getAttribute('aria-label')).toBe('Tout effacer, filtres Mois');
    link?.click();

    expect(selectedChange).toHaveBeenCalledWith([]);
  });

  it('should close on Escape and give the focus back to the trigger', async () => {
    await open();

    listbox()?.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Escape', keyCode: 27, bubbles: true }),
    );
    await fixture.whenStable();
    await vi.waitFor(() => expect(document.activeElement).toBe(trigger()));

    expect(trigger().getAttribute('aria-expanded')).toBe('false');
    expect(listbox()).toBeNull();
  });

  it('should notify when the panel opens and closes', async () => {
    await open();
    expect(openChange).toHaveBeenLastCalledWith(true);

    listbox()?.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Escape', keyCode: 27, bubbles: true }),
    );
    await fixture.whenStable();

    expect(openChange).toHaveBeenLastCalledWith(false);
  });
});
