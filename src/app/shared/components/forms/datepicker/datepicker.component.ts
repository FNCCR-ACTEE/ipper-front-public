import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  Injector,
  input,
  linkedSignal,
  model,
  signal,
} from '@angular/core';
import {
  addDays,
  addMonths,
  addYears,
  endOfMonth,
  isSameDay,
  isSameMonth,
  isToday,
  startOfMonth,
} from 'date-fns';
import { DATEPICKER_LOCALE_FR } from '@shared/components/forms/datepicker/datepicker-locale-fr';
import {
  DateConstraints,
  findSelectableDate,
  getMonthWeeks,
  getSelectableDaysOfMonth,
  isDateSelectable,
} from '@shared/components/forms/datepicker/datepicker.utils';
import { IconComponent } from '@shared/components/icons/icon/icon.component';

type DatepickerView = 'day' | 'month' | 'year';

const YEARS_PER_VIEW = 10;
const MONTH_COLUMNS = 3;
const YEAR_COLUMNS = 2;

const FOCUS_CANDIDATES = [
  '[data-autofocus]:not(:disabled)',
  '.actee-datepicker__period:not(:disabled)',
  '.actee-datepicker__title-button',
  '.actee-datepicker__nav-button',
];

const FULL_DATE_FORMATTER = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'full' });

const NAVIGATION_LABELS: Record<DatepickerView, { previous: string; next: string }> = {
  day: { previous: 'Mois précédent', next: 'Mois suivant' },
  month: { previous: 'Année précédente', next: 'Année suivante' },
  year: { previous: 'Décennie précédente', next: 'Décennie suivante' },
};

@Component({
  selector: 'actee-datepicker',
  imports: [IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './datepicker.component.html',
  styleUrls: ['./datepicker.component.less'],
})
export class DatepickerComponent {
  readonly minDate = input<Date | null>(null);
  readonly maxDate = input<Date | null>(null);
  readonly disabledDates = input<Date[]>([]);
  readonly disabledDays = input<number[]>([]);
  readonly selectedValue = model<Date | null>(null);

  private readonly _host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly _injector = inject(Injector);

  protected readonly weekdays = DATEPICKER_LOCALE_FR.dayNamesShort;
  protected readonly monthColumns = MONTH_COLUMNS;
  protected readonly yearColumns = YEAR_COLUMNS;

  protected readonly view = signal<DatepickerView>('day');
  protected readonly displayedMonth = linkedSignal(() =>
    startOfMonth(this.selectedValue() ?? new Date()),
  );
  private readonly _focusedDate = signal<Date | null>(null);

  private readonly _constraints = computed<DateConstraints>(() => ({
    minDate: this.minDate(),
    maxDate: this.maxDate(),
    disabledDates: this.disabledDates(),
    disabledDays: this.disabledDays(),
  }));

  protected readonly navigationLabels = computed(() => NAVIGATION_LABELS[this.view()]);
  protected readonly displayedYear = computed(() => this.displayedMonth().getFullYear());
  protected readonly monthLabel = computed(
    () => DATEPICKER_LOCALE_FR.monthNames[this.displayedMonth().getMonth()],
  );
  private readonly _decadeStart = computed(
    () => this.displayedYear() - (this.displayedYear() % YEARS_PER_VIEW),
  );
  protected readonly decadeLabel = computed(
    () => `${this._decadeStart()} - ${this._decadeStart() + YEARS_PER_VIEW - 1}`,
  );

  private readonly _tabbableDate = computed(() => {
    const month = this.displayedMonth();
    const selectableDays = getSelectableDaysOfMonth(month, this._constraints());
    const preferredDate = [this._focusedDate(), this.selectedValue(), new Date()].find(
      (date) => date && selectableDays.some((day) => isSameDay(day, date)),
    );
    return preferredDate ?? selectableDays.at(0) ?? null;
  });

  protected readonly weeks = computed(() => {
    const selectedValue = this.selectedValue();
    const tabbableDate = this._tabbableDate();

    return getMonthWeeks(this.displayedMonth()).map((week) =>
      week.map(
        (date) =>
          date && {
            date,
            label: FULL_DATE_FORMATTER.format(date),
            isSelected: !!selectedValue && isSameDay(date, selectedValue),
            isToday: isToday(date),
            isDisabled: !isDateSelectable(date, this._constraints()),
            isTabbable: !!tabbableDate && isSameDay(date, tabbableDate),
          },
      ),
    );
  });

  protected readonly months = computed(() =>
    DATEPICKER_LOCALE_FR.monthNamesShort.map((label, index) => {
      const month = new Date(this.displayedYear(), index, 1);
      const selectedValue = this.selectedValue();
      return {
        index,
        label,
        ariaLabel: `${DATEPICKER_LOCALE_FR.monthNames[index]} ${this.displayedYear()}`,
        isSelected: !!selectedValue && isSameMonth(month, selectedValue),
        isDisabled: this.isMonthDisabled(month),
      };
    }),
  );

  protected readonly years = computed(() =>
    Array.from({ length: YEARS_PER_VIEW }, (_, offset) => {
      const year = this._decadeStart() + offset;
      return {
        year,
        isSelected: this.selectedValue()?.getFullYear() === year,
        isDisabled: DATEPICKER_LOCALE_FR.monthNames.every((_name, month) =>
          this.isMonthDisabled(new Date(year, month, 1)),
        ),
      };
    }),
  );

  protected navigate(direction: 1 | -1): void {
    this.displayedMonth.update((month) => {
      switch (this.view()) {
        case 'day':
          return addMonths(month, direction);
        case 'month':
          return addYears(month, direction);
        case 'year':
          return addYears(month, direction * YEARS_PER_VIEW);
      }
    });
  }

  protected showView(view: DatepickerView): void {
    this.view.set(view);
    this.focusAfterRender();
  }

  protected selectDate(date: Date): void {
    this.selectedValue.set(date);
  }

  protected selectMonth(month: number): void {
    this.displayedMonth.set(new Date(this.displayedYear(), month, 1));
    this.showView('day');
  }

  protected selectYear(year: number): void {
    this.displayedMonth.set(new Date(year, this.displayedMonth().getMonth(), 1));
    this.showView('month');
  }

  protected onDayKeydown(event: KeyboardEvent, date: Date): void {
    const target = this.getKeyboardTarget(event.key, date);
    if (!target) return;

    event.preventDefault();
    const nextDate = findSelectableDate(
      target.date,
      target.direction,
      this._constraints(),
    );
    if (!nextDate) return;

    this._focusedDate.set(nextDate);
    this.displayedMonth.set(startOfMonth(nextDate));
    this.focusAfterRender();
  }

  protected onPeriodKeydown(event: KeyboardEvent, index: number, columns: number): void {
    const offsets: Record<string, number> = {
      ArrowLeft: -1,
      ArrowRight: 1,
      ArrowUp: -columns,
      ArrowDown: columns,
    };
    const offset = offsets[event.key];
    if (!offset) return;

    event.preventDefault();
    this._host.nativeElement
      .querySelector<HTMLButtonElement>(`[data-period-index="${index + offset}"]`)
      ?.focus();
  }

  private getKeyboardTarget(
    key: string,
    date: Date,
  ): { date: Date; direction: 1 | -1 } | null {
    switch (key) {
      case 'ArrowLeft':
        return { date: addDays(date, -1), direction: -1 };
      case 'ArrowRight':
        return { date: addDays(date, 1), direction: 1 };
      case 'ArrowUp':
        return { date: addDays(date, -7), direction: -1 };
      case 'ArrowDown':
        return { date: addDays(date, 7), direction: 1 };
      case 'PageUp':
        return { date: addMonths(date, -1), direction: -1 };
      case 'PageDown':
        return { date: addMonths(date, 1), direction: 1 };
      case 'Home':
        return { date: startOfMonth(date), direction: 1 };
      case 'End':
        return { date: endOfMonth(date), direction: -1 };
      default:
        return null;
    }
  }

  private isMonthDisabled(month: Date): boolean {
    return getSelectableDaysOfMonth(month, this._constraints()).length === 0;
  }

  private focusAfterRender(): void {
    afterNextRender(
      () =>
        FOCUS_CANDIDATES.map((selector) =>
          this._host.nativeElement.querySelector<HTMLElement>(selector),
        )
          .find((element) => element !== null)
          ?.focus(),
      { injector: this._injector },
    );
  }
}
