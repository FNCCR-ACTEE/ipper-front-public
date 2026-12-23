import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { FormField, form } from '@angular/forms/signals';
import { provideAnimations } from '@angular/platform-browser/animations';
import {
  getByAriaLabelOrFail,
  getInputOrFail,
  testProviders,
} from '@testing/ds-test-helpers';
import { MAX_YEAR_RANGE_LENGTH } from '@shared/tools/date.utils';
import { InputDatepickerComponent } from '@shared/components/forms/input-datepicker/input-datepicker.component';

// ============================================================================
// TestHostComponent
// ============================================================================

@Component({
  selector: 'ipper-test-host',
  imports: [InputDatepickerComponent, ReactiveFormsModule],
  template: `
    <actee-input-datepicker
      [formControl]="formControl"
      [type]="type()"
      [minDate]="minDate()"
      [maxDate]="maxDate()"
    />
  `,
})
class TestHostComponent {
  formControl = new FormControl<Date | null>(null);
  readonly type = signal<'date' | 'month' | 'year'>('date');
  readonly minDate = signal<Date | null>(null);
  readonly maxDate = signal<Date | null>(null);
}

// ============================================================================
// Helpers
// ============================================================================

async function typeInInput(
  fixture: ComponentFixture<TestHostComponent>,
  value: string,
): Promise<void> {
  const input = getInputOrFail(fixture);
  input.value = value;
  input.dispatchEvent(new Event('input'));
  fixture.detectChanges();
  await fixture.whenStable();
}

function getCalendarButton(
  fixture: ComponentFixture<TestHostComponent>,
): HTMLButtonElement {
  return getByAriaLabelOrFail<HTMLButtonElement>(fixture, 'Ouvrir le calendrier');
}

// ============================================================================
// Tests
// ============================================================================

describe('InputDatepickerComponent', () => {
  let fixture: ComponentFixture<TestHostComponent>;
  let hostComponent: TestHostComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TestHostComponent],
      providers: [...testProviders, provideAnimations()],
    }).compileComponents();

    fixture = TestBed.createComponent(TestHostComponent);
    hostComponent = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(hostComponent).toBeTruthy();
  });

  it('should fill the input and close the calendar when a day is picked', async () => {
    hostComponent.formControl.setValue(new Date(2026, 11, 15));
    await fixture.whenStable();
    getCalendarButton(fixture).click();
    await fixture.whenStable();

    document
      .querySelector<HTMLButtonElement>('[aria-label="jeudi 17 décembre 2026"]')
      ?.click();
    await fixture.whenStable();

    expect(hostComponent.formControl.value).toEqual(new Date(2026, 11, 17));
    expect(getInputOrFail(fixture).value).toBe('17/12/2026');
    expect(document.querySelector('actee-datepicker')).toBeNull();
  });

  it.each([
    ['a day is picked', (day: HTMLElement): void => day.click()],
    [
      'Escape is pressed',
      (day: HTMLElement): void => {
        day.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      },
    ],
  ])(
    'should give the focus back to the calendar button when %s',
    async (_name, close) => {
      hostComponent.formControl.setValue(new Date(2026, 11, 15));
      await fixture.whenStable();
      document.body.appendChild(fixture.nativeElement);
      getCalendarButton(fixture).click();
      await fixture.whenStable();
      const day = document.querySelector<HTMLButtonElement>(
        '[aria-label="jeudi 17 décembre 2026"]',
      )!;
      day.focus();

      close(day);
      await fixture.whenStable();

      expect(document.querySelector('actee-datepicker')).toBeNull();
      expect(document.activeElement).toBe(getCalendarButton(fixture));
    },
  );

  // ==========================================================================
  // type="date" (default)
  // ==========================================================================

  describe("type 'date'", () => {
    // -----------------------------------------------------------------------
    // Valid dates
    // -----------------------------------------------------------------------

    describe('valid dates', () => {
      it('should accept standard date dd/mm/yyyy and update FormControl', async () => {
        await typeInInput(fixture, '26/08/2025');
        expect(
          hostComponent.formControl.value,
          'FormControl should have parsed Date',
        ).toEqual(new Date(2025, 7, 26));
      });

      it('should accept first day of year', async () => {
        await typeInInput(fixture, '01/01/2025');
        expect(hostComponent.formControl.value).toEqual(new Date(2025, 0, 1));
      });

      it('should accept last day of year', async () => {
        await typeInInput(fixture, '31/12/2025');
        expect(hostComponent.formControl.value).toEqual(new Date(2025, 11, 31));
      });

      it('should accept leap year date 29/02/2024', async () => {
        await typeInInput(fixture, '29/02/2024');
        expect(hostComponent.formControl.value).toEqual(new Date(2024, 1, 29));
      });

      it('should accept 30th of 30-day month', async () => {
        await typeInInput(fixture, '30/04/2025');
        expect(hostComponent.formControl.value).toEqual(new Date(2025, 3, 30));
      });

      it('should accept 31st of 31-day month', async () => {
        await typeInInput(fixture, '31/01/2025');
        expect(hostComponent.formControl.value).toEqual(new Date(2025, 0, 31));
      });

      it('should accept dash separator', async () => {
        await typeInInput(fixture, '26-08-2025');
        expect(hostComponent.formControl.value).toEqual(new Date(2025, 7, 26));
      });

      it('should accept dot separator', async () => {
        await typeInInput(fixture, '26.08.2025');
        expect(hostComponent.formControl.value).toEqual(new Date(2025, 7, 26));
      });
    });

    // -----------------------------------------------------------------------
    // Empty / clearing
    // -----------------------------------------------------------------------

    describe('empty input / clearing', () => {
      it('should set FormControl to null for empty input', async () => {
        await typeInInput(fixture, '');
        expect(
          hostComponent.formControl.value,
          'FormControl should be null for empty input',
        ).toBeNull();
        expect(
          hostComponent.formControl.hasError('invalidDateFormat'),
          'No format error for empty input',
        ).toBe(false);
      });

      it('should clear value after erasing a valid date', async () => {
        await typeInInput(fixture, '26/08/2025');
        expect(hostComponent.formControl.value).toBeTruthy();

        await typeInInput(fixture, '');
        expect(hostComponent.formControl.value).toBeNull();
        expect(hostComponent.formControl.hasError('invalidDateFormat')).toBe(false);
      });

      it('should clear error after erasing an invalid format input', async () => {
        await typeInInput(fixture, 'abc');
        expect(hostComponent.formControl.hasError('invalidDateFormat')).toBe(true);

        await typeInInput(fixture, '');
        expect(hostComponent.formControl.hasError('invalidDateFormat')).toBe(false);
      });

      it('should clear invalidDate error after erasing input', async () => {
        await typeInInput(fixture, '29/02/2025');
        expect(hostComponent.formControl.hasError('invalidDate')).toBe(true);

        await typeInInput(fixture, '');
        expect(hostComponent.formControl.hasError('invalidDate')).toBe(false);
      });
    });

    // -----------------------------------------------------------------------
    // Non-existent dates
    // -----------------------------------------------------------------------

    describe('non-existent dates (invalidDate error)', () => {
      it('should reject 29/02 on non-leap year with invalidDate error', async () => {
        await typeInInput(fixture, '29/02/2025');
        expect(hostComponent.formControl.value).toBeNull();
        expect(
          hostComponent.formControl.hasError('invalidDate'),
          'Should have invalidDate error, not invalidDateFormat',
        ).toBe(true);
        expect(hostComponent.formControl.hasError('invalidDateFormat')).toBe(false);
      });

      it('should reject 30/02 even on leap year with invalidDate error', async () => {
        await typeInInput(fixture, '30/02/2024');
        expect(hostComponent.formControl.value).toBeNull();
        expect(hostComponent.formControl.hasError('invalidDate')).toBe(true);
      });

      it('should reject 31st of 30-day month with invalidDate error', async () => {
        await typeInInput(fixture, '31/04/2025');
        expect(hostComponent.formControl.value).toBeNull();
        expect(hostComponent.formControl.hasError('invalidDate')).toBe(true);
      });

      it('should reject day 00 with invalidDate error', async () => {
        await typeInInput(fixture, '00/08/2025');
        expect(hostComponent.formControl.value).toBeNull();
        expect(hostComponent.formControl.hasError('invalidDate')).toBe(true);
      });

      it('should reject month 00 with invalidDate error', async () => {
        await typeInInput(fixture, '26/00/2025');
        expect(hostComponent.formControl.value).toBeNull();
        expect(hostComponent.formControl.hasError('invalidDate')).toBe(true);
      });

      it('should reject month > 12 with invalidDate error', async () => {
        await typeInInput(fixture, '26/13/2025');
        expect(hostComponent.formControl.value).toBeNull();
        expect(hostComponent.formControl.hasError('invalidDate')).toBe(true);
      });

      it('should reject day > 31 with invalidDate error', async () => {
        await typeInInput(fixture, '32/01/2025');
        expect(hostComponent.formControl.value).toBeNull();
        expect(hostComponent.formControl.hasError('invalidDate')).toBe(true);
      });
    });

    // -----------------------------------------------------------------------
    // Invalid format
    // -----------------------------------------------------------------------

    describe('invalid format (invalidDateFormat error)', () => {
      it('should reject partial input (dd/mm)', async () => {
        await typeInInput(fixture, '26/08');
        expect(hostComponent.formControl.value).toBeNull();
        expect(hostComponent.formControl.hasError('invalidDateFormat')).toBe(true);
      });

      it('should reject single segment', async () => {
        await typeInInput(fixture, '26');
        expect(hostComponent.formControl.value).toBeNull();
        expect(hostComponent.formControl.hasError('invalidDateFormat')).toBe(true);
      });

      it('should reject too many segments', async () => {
        await typeInInput(fixture, '26/08/20/25');
        expect(hostComponent.formControl.value).toBeNull();
        expect(hostComponent.formControl.hasError('invalidDateFormat')).toBe(true);
      });

      it('should reject pure letters', async () => {
        await typeInInput(fixture, 'ab/cd/efgh');
        expect(hostComponent.formControl.value).toBeNull();
        expect(hostComponent.formControl.hasError('invalidDateFormat')).toBe(true);
      });

      it('should reject mixed alphanumeric input like "2a/08/2025"', async () => {
        await typeInInput(fixture, '2a/08/2025');
        expect(
          hostComponent.formControl.value,
          'Mixed alphanum should be rejected',
        ).toBeNull();
        expect(hostComponent.formControl.hasError('invalidDateFormat')).toBe(true);
      });

      it('should reject spaces as separators', async () => {
        await typeInInput(fixture, '26 08 2025');
        expect(hostComponent.formControl.value).toBeNull();
        expect(hostComponent.formControl.hasError('invalidDateFormat')).toBe(true);
      });
    });

    // -----------------------------------------------------------------------
    // Strict format — leading zeros and 4-digit year
    // -----------------------------------------------------------------------

    describe('strict format dd/mm/yyyy', () => {
      it('should reject 2-digit year', async () => {
        await typeInInput(fixture, '26/08/25');
        expect(hostComponent.formControl.value).toBeNull();
        expect(hostComponent.formControl.hasError('invalidDateFormat')).toBe(true);
      });

      it('should reject 1-digit year', async () => {
        await typeInInput(fixture, '26/08/5');
        expect(hostComponent.formControl.value).toBeNull();
        expect(hostComponent.formControl.hasError('invalidDateFormat')).toBe(true);
      });

      it('should reject 3-digit year', async () => {
        await typeInInput(fixture, '26/08/202');
        expect(hostComponent.formControl.value).toBeNull();
        expect(hostComponent.formControl.hasError('invalidDateFormat')).toBe(true);
      });

      it('should reject day without leading zero', async () => {
        await typeInInput(fixture, '6/08/2025');
        expect(
          hostComponent.formControl.value,
          'Single-digit day should be rejected',
        ).toBeNull();
        expect(hostComponent.formControl.hasError('invalidDateFormat')).toBe(true);
      });

      it('should reject month without leading zero', async () => {
        await typeInInput(fixture, '26/8/2025');
        expect(
          hostComponent.formControl.value,
          'Single-digit month should be rejected',
        ).toBeNull();
        expect(hostComponent.formControl.hasError('invalidDateFormat')).toBe(true);
      });

      it('should reject both day and month without leading zeros', async () => {
        await typeInInput(fixture, '6/8/2025');
        expect(hostComponent.formControl.value).toBeNull();
        expect(hostComponent.formControl.hasError('invalidDateFormat')).toBe(true);
      });
    });

    // -----------------------------------------------------------------------
    // Validation error details
    // -----------------------------------------------------------------------

    describe('validation error details', () => {
      it('should provide actual and expected format in invalidDateFormat error', async () => {
        await typeInInput(fixture, 'abc');
        const error = hostComponent.formControl.getError('invalidDateFormat');
        expect(error, 'Error details should be present').toBeTruthy();
        expect(error.actual, 'Actual value').toBe('abc');
        expect(error.expected, 'Expected format').toBe('dd/mm/yyyy');
      });

      it('should provide actual value in invalidDate error', async () => {
        await typeInInput(fixture, '31/04/2025');
        const error = hostComponent.formControl.getError('invalidDate');
        expect(error, 'invalidDate error should be present').toBeTruthy();
        expect(error.actual, 'Actual value').toBe('31/04/2025');
      });
    });

    // -----------------------------------------------------------------------
    // CVA / FormControl integration
    // -----------------------------------------------------------------------

    describe('CVA integration', () => {
      it('should update input display when FormControl value is set programmatically', async () => {
        hostComponent.formControl.setValue(new Date(2025, 7, 26));
        await fixture.whenStable();

        const input = getInputOrFail(fixture);
        expect(input.value, 'Input should display formatted date').toBe('26/08/2025');
      });

      it('should clear input when FormControl is set to null', async () => {
        hostComponent.formControl.setValue(new Date(2025, 7, 26));
        await fixture.whenStable();
        hostComponent.formControl.setValue(null);
        await fixture.whenStable();

        expect(getInputOrFail(fixture).value).toBe('');
      });

      it('should disable input when FormControl is disabled', async () => {
        hostComponent.formControl.disable();
        await fixture.whenStable();

        const input = getInputOrFail(fixture);
        expect(input.disabled, 'Input should be disabled').toBe(true);
      });

      it('should disable calendar button when FormControl is disabled', async () => {
        hostComponent.formControl.disable();
        await fixture.whenStable();

        const calendarButton = getCalendarButton(fixture);
        expect(calendarButton.disabled, 'Calendar button should be disabled').toBe(true);
      });
    });

    // -----------------------------------------------------------------------
    // Blur / calendar interaction
    // -----------------------------------------------------------------------

    describe('blur interaction with calendar toggle', () => {
      it('should not mark FormControl as touched when clicking calendar icon from focused input', async () => {
        const input = getInputOrFail(fixture);
        const calendarButton = getCalendarButton(fixture);

        input.dispatchEvent(new Event('focus'));
        await fixture.whenStable();

        calendarButton.click();
        await fixture.whenStable();

        expect(
          hostComponent.formControl.touched,
          'FormControl should not be touched when opening calendar',
        ).toBe(false);
      });
    });

    // -----------------------------------------------------------------------
    // Character filtering (via [acteeAllowedPattern])
    // -----------------------------------------------------------------------

    describe('character filtering', () => {
      function pressKey(
        key: string,
        options: Partial<KeyboardEvent> = {},
      ): KeyboardEvent {
        const event = new KeyboardEvent('keydown', {
          key,
          bubbles: true,
          cancelable: true,
          ...options,
        });
        getInputOrFail(fixture).dispatchEvent(event);
        return event;
      }

      it('should allow digits', () => {
        for (let digit = 0; digit <= 9; digit++) {
          expect(
            pressKey(String(digit)).defaultPrevented,
            `Digit "${digit}" should be allowed`,
          ).toBe(false);
        }
      });

      it('should allow the date separator, the time separator and spaces', () => {
        ['/', ':', ' '].forEach((key) => {
          expect(pressKey(key).defaultPrevented, `Key "${key}" should be allowed`).toBe(
            false,
          );
        });
      });

      it('should block letters', () => {
        ['a', 'z', 'A', 'Z', 'é'].forEach((key) => {
          expect(pressKey(key).defaultPrevented, `Key "${key}" should be blocked`).toBe(
            true,
          );
        });
      });

      it('should allow the dash and dot separators accepted by the date parser', () => {
        ['-', '.'].forEach((key) => {
          expect(pressKey(key).defaultPrevented, `Key "${key}" should be allowed`).toBe(
            false,
          );
        });
      });

      it('should block the other punctuation', () => {
        [',', ';', '!', '@', '#', '_', '*'].forEach((key) => {
          expect(pressKey(key).defaultPrevented, `Key "${key}" should be blocked`).toBe(
            true,
          );
        });
      });

      it('should allow navigation and editing keys', () => {
        [
          'Backspace',
          'Delete',
          'Tab',
          'ArrowLeft',
          'ArrowRight',
          'Home',
          'End',
          'Enter',
          'Escape',
        ].forEach((key) => {
          expect(pressKey(key).defaultPrevented, `Key "${key}" should be allowed`).toBe(
            false,
          );
        });
      });

      it('should not block named keys that insert nothing', () => {
        ['Shift', 'Control', 'F5', 'CapsLock', 'Dead'].forEach((key) => {
          expect(pressKey(key).defaultPrevented, `Key "${key}" should be allowed`).toBe(
            false,
          );
        });
      });

      it('should allow copy/paste shortcuts', () => {
        ['a', 'c', 'v', 'x', 'z'].forEach((key) => {
          expect(pressKey(key, { ctrlKey: true }).defaultPrevented).toBe(false);
          expect(pressKey(key, { metaKey: true }).defaultPrevented).toBe(false);
        });
      });

      it('should restrict the year type to digits only', async () => {
        hostComponent.type.set('year');
        fixture.detectChanges();
        await fixture.whenStable();

        expect(pressKey('5').defaultPrevented).toBe(false);
        ['/', ':', ' ', '.', ','].forEach((key) => {
          expect(pressKey(key).defaultPrevented, `Key "${key}" should be blocked`).toBe(
            true,
          );
        });
      });
    });
  });

  // ==========================================================================
  // type="month"
  // ==========================================================================

  describe("type 'month'", () => {
    beforeEach(async () => {
      hostComponent.type.set('month');
      fixture.detectChanges();
      await fixture.whenStable();
    });

    // -----------------------------------------------------------------------
    // Valid input / form value
    // -----------------------------------------------------------------------

    describe('valid input', () => {
      it('should parse mm/yyyy and set FormControl to the first day of that month', async () => {
        await typeInInput(fixture, '05/2025');
        const value = hostComponent.formControl.value as Date;

        expect(value, 'Value should be a Date').toEqual(expect.any(Date));
        expect(value.getFullYear()).toBe(2025);
        expect(value.getMonth(), 'May = index 4').toBe(4);
        expect(value.getDate(), 'Always first day').toBe(1);
      });

      it('should resolve January (01) as month index 0', async () => {
        await typeInInput(fixture, '01/2025');
        expect((hostComponent.formControl.value as Date).getMonth()).toBe(0);
      });

      it('should resolve December (12) as month index 11', async () => {
        await typeInInput(fixture, '12/2025');
        expect((hostComponent.formControl.value as Date).getMonth()).toBe(11);
      });
    });

    // -----------------------------------------------------------------------
    // Invalid format
    // -----------------------------------------------------------------------

    describe('invalid format', () => {
      it('should return invalidDateFormat for a non-month string', async () => {
        await typeInInput(fixture, 'abc');
        expect(hostComponent.formControl.value).toBeNull();
        expect(hostComponent.formControl.hasError('invalidDateFormat')).toBe(true);
      });

      it('should return invalidDateFormat for a month without leading zero', async () => {
        await typeInInput(fixture, '5/2025');
        expect(hostComponent.formControl.value).toBeNull();
        expect(hostComponent.formControl.hasError('invalidDateFormat')).toBe(true);
      });

      it('should return invalidDateFormat for a 2-digit year', async () => {
        await typeInInput(fixture, '05/25');
        expect(hostComponent.formControl.value).toBeNull();
        expect(hostComponent.formControl.hasError('invalidDateFormat')).toBe(true);
      });

      it('should return invalidDateFormat for a full date string', async () => {
        await typeInInput(fixture, '26/05/2025');
        expect(hostComponent.formControl.value).toBeNull();
        expect(hostComponent.formControl.hasError('invalidDateFormat')).toBe(true);
      });
    });

    // -----------------------------------------------------------------------
    // Invalid date
    // -----------------------------------------------------------------------

    describe('invalid date', () => {
      it('should return invalidDate for month 13', async () => {
        await typeInInput(fixture, '13/2025');
        expect(hostComponent.formControl.value).toBeNull();
        expect(hostComponent.formControl.hasError('invalidDate')).toBe(true);
      });

      it('should return invalidDate for a year above the allowed range', async () => {
        const year = new Date().getFullYear() + MAX_YEAR_RANGE_LENGTH + 1;
        await typeInInput(fixture, `01/${year}`);
        expect(hostComponent.formControl.value).toBeNull();
        expect(hostComponent.formControl.hasError('invalidDate')).toBe(true);
      });

      it('should return invalidDate for a year below the allowed range', async () => {
        const year = new Date().getFullYear() - MAX_YEAR_RANGE_LENGTH - 1;
        await typeInInput(fixture, `01/${year}`);
        expect(hostComponent.formControl.value).toBeNull();
        expect(hostComponent.formControl.hasError('invalidDate')).toBe(true);
      });
    });

    // -----------------------------------------------------------------------
    // Empty / clearing
    // -----------------------------------------------------------------------

    describe('empty input / clearing', () => {
      it('should set FormControl to null for empty input', async () => {
        await typeInInput(fixture, '');
        expect(hostComponent.formControl.value).toBeNull();
        expect(hostComponent.formControl.hasError('invalidDateFormat')).toBe(false);
      });

      it('should clear format error after erasing input', async () => {
        await typeInInput(fixture, 'abc');
        expect(hostComponent.formControl.hasError('invalidDateFormat')).toBe(true);

        await typeInInput(fixture, '');
        expect(hostComponent.formControl.hasError('invalidDateFormat')).toBe(false);
      });
    });

    // -----------------------------------------------------------------------
    // CVA / FormControl integration
    // -----------------------------------------------------------------------

    describe('CVA integration', () => {
      it('should display mm/yyyy when FormControl is set programmatically (day is discarded)', async () => {
        hostComponent.formControl.setValue(new Date(2025, 4, 15));
        await fixture.whenStable();

        expect(getInputOrFail(fixture).value).toBe('05/2025');
      });

      it('should display the correct month regardless of which day is in the Date', async () => {
        hostComponent.formControl.setValue(new Date(2025, 11, 31));
        await fixture.whenStable();

        expect(getInputOrFail(fixture).value).toBe('12/2025');
      });

      it('should clear input when FormControl is set to null', async () => {
        hostComponent.formControl.setValue(new Date(2025, 4, 1));
        await fixture.whenStable();
        hostComponent.formControl.setValue(null);
        await fixture.whenStable();

        expect(getInputOrFail(fixture).value).toBe('');
      });
    });
  });

  // ==========================================================================
  // type="year"
  // ==========================================================================

  describe("type 'year'", () => {
    beforeEach(async () => {
      hostComponent.type.set('year');
      fixture.detectChanges();
      await fixture.whenStable();
    });

    // -----------------------------------------------------------------------
    // Valid input / form value
    // -----------------------------------------------------------------------

    describe('valid input', () => {
      it('should parse yyyy and set FormControl to January 1st of that year', async () => {
        await typeInInput(fixture, '2025');
        const value = hostComponent.formControl.value as Date;

        expect(value, 'Value should be a Date').toEqual(expect.any(Date));
        expect(value.getFullYear()).toBe(2025);
        expect(value.getMonth(), 'Always January').toBe(0);
        expect(value.getDate(), 'Always first day').toBe(1);
      });
    });

    // -----------------------------------------------------------------------
    // Invalid format
    // -----------------------------------------------------------------------

    describe('invalid format', () => {
      it('should return invalidDateFormat for a 2-digit year', async () => {
        await typeInInput(fixture, '25');
        expect(hostComponent.formControl.value).toBeNull();
        expect(hostComponent.formControl.hasError('invalidDateFormat')).toBe(true);
      });

      it('should return invalidDateFormat for a 3-digit year', async () => {
        await typeInInput(fixture, '202');
        expect(hostComponent.formControl.value).toBeNull();
        expect(hostComponent.formControl.hasError('invalidDateFormat')).toBe(true);
      });
    });

    // -----------------------------------------------------------------------
    // Invalid date
    // -----------------------------------------------------------------------

    describe('invalid date', () => {
      it('should return invalidDate for a year above the allowed range', async () => {
        const year = new Date().getFullYear() + MAX_YEAR_RANGE_LENGTH + 1;
        await typeInInput(fixture, String(year));
        expect(hostComponent.formControl.value).toBeNull();
        expect(hostComponent.formControl.hasError('invalidDate')).toBe(true);
      });

      it('should return invalidDate for a year below the allowed range', async () => {
        const year = new Date().getFullYear() - MAX_YEAR_RANGE_LENGTH - 1;
        await typeInInput(fixture, String(year));
        expect(hostComponent.formControl.value).toBeNull();
        expect(hostComponent.formControl.hasError('invalidDate')).toBe(true);
      });
    });

    // -----------------------------------------------------------------------
    // Empty / clearing
    // -----------------------------------------------------------------------

    describe('empty input / clearing', () => {
      it('should set FormControl to null for empty input', async () => {
        await typeInInput(fixture, '');
        expect(hostComponent.formControl.value).toBeNull();
        expect(hostComponent.formControl.hasError('invalidDateFormat')).toBe(false);
      });

      it('should clear format error after erasing input', async () => {
        await typeInInput(fixture, '25'); // 2-digit year → invalidDateFormat
        expect(hostComponent.formControl.hasError('invalidDateFormat')).toBe(true);

        await typeInInput(fixture, '');
        expect(hostComponent.formControl.hasError('invalidDateFormat')).toBe(false);
      });
    });

    // -----------------------------------------------------------------------
    // CVA / FormControl integration
    // -----------------------------------------------------------------------

    describe('CVA integration', () => {
      it('should display yyyy when FormControl is set programmatically (month/day discarded)', async () => {
        hostComponent.formControl.setValue(new Date(2025, 7, 26));
        await fixture.whenStable();

        expect(getInputOrFail(fixture).value).toBe('2025');
      });

      it('should display the correct year regardless of which month/day is in the Date', async () => {
        hostComponent.formControl.setValue(new Date(2030, 11, 31));
        await fixture.whenStable();

        expect(getInputOrFail(fixture).value).toBe('2030');
      });

      it('should clear input when FormControl is set to null', async () => {
        hostComponent.formControl.setValue(new Date(2025, 0, 1));
        await fixture.whenStable();
        hostComponent.formControl.setValue(null);
        await fixture.whenStable();

        expect(getInputOrFail(fixture).value).toBe('');
      });
    });
  });
});

// ============================================================================
// Signal forms
// ============================================================================

@Component({
  selector: 'ipper-test-signal-host',
  imports: [InputDatepickerComponent, FormField],
  template: `<actee-input-datepicker
    [formField]="appointment.startDate"
    [type]="type()"
  />`,
})
class SignalFormTestHostComponent {
  readonly type = signal<'date' | 'month' | 'year'>('date');
  readonly model = signal<{ startDate: Date | null }>({ startDate: null });
  readonly appointment = form(this.model);
}

describe('InputDatepickerComponent with signal forms', () => {
  let fixture: ComponentFixture<SignalFormTestHostComponent>;
  let hostComponent: SignalFormTestHostComponent;

  async function type(value: string): Promise<void> {
    const input = getInputOrFail(fixture);
    input.value = value;
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    await fixture.whenStable();
  }

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SignalFormTestHostComponent],
      providers: [...testProviders, provideAnimations()],
    }).compileComponents();

    fixture = TestBed.createComponent(SignalFormTestHostComponent);
    hostComponent = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should update the field value for a valid date', async () => {
    await type('01/01/2025');

    const value = hostComponent.appointment.startDate().value() as Date;
    expect(value).toEqual(expect.any(Date));
    expect(value.getFullYear()).toBe(2025);
    expect(hostComponent.appointment.startDate().errors().length).toBe(0);
    expect(hostComponent.appointment.startDate().invalid()).toBe(false);
  });

  it('should report invalidDateFormat on the field for a malformed input', async () => {
    await type('abc');

    const field = hostComponent.appointment.startDate;
    expect(field().value()).toBeNull();
    expect(field().invalid()).toBe(true);
    expect(
      field()
        .errors()
        .map((error) => error.kind),
    ).toEqual(['invalidDateFormat']);
  });

  it('should report invalidDate on the field for a non-existent date', async () => {
    await type('31/02/2025');

    const field = hostComponent.appointment.startDate;
    expect(field().invalid()).toBe(true);
    expect(
      field()
        .errors()
        .map((error) => error.kind),
    ).toEqual(['invalidDate']);
  });

  it('should clear the field error once the input is erased', async () => {
    await type('abc');
    expect(hostComponent.appointment.startDate().invalid()).toBe(true);

    await type('');

    expect(hostComponent.appointment.startDate().errors().length).toBe(0);
    expect(hostComponent.appointment.startDate().invalid()).toBe(false);
  });

  it('should clear the field error once a valid date replaces an invalid one', async () => {
    await type('31/02/2025');
    expect(hostComponent.appointment.startDate().invalid()).toBe(true);

    await type('28/02/2025');

    expect(hostComponent.appointment.startDate().errors().length).toBe(0);
    expect(hostComponent.appointment.startDate().value()).toEqual(expect.any(Date));
  });

  it('should render the formatted date when the model is updated programmatically', async () => {
    hostComponent.model.set({ startDate: new Date(2025, 0, 15) });
    // Two passes: signal forms writes the value back through the CVA during change detection, and
    // the inner `ngModel` flushes it to the DOM on the next one.
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    await fixture.whenStable();

    expect(getInputOrFail(fixture).value).toBe('15/01/2025');
  });

  it('should also work for the month type', async () => {
    hostComponent.type.set('month');
    fixture.detectChanges();
    await fixture.whenStable();

    await type('13/2025');

    expect(
      hostComponent.appointment
        .startDate()
        .errors()
        .map((error) => error.kind),
    ).toEqual(['invalidDate']);
  });
});
