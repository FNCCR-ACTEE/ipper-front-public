import { inputBinding, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { testProviders } from '@testing/ds-test-helpers';
import { DatepickerComponent } from '@shared/components/forms/datepicker/datepicker.component';

describe('DatepickerComponent', () => {
  let fixture: ComponentFixture<DatepickerComponent>;
  let component: DatepickerComponent;
  let host: HTMLElement;

  const DECEMBER_15 = new Date(2026, 11, 15);

  const selectedValue = signal<Date | null>(null);
  const minDate = signal<Date | null>(null);
  const maxDate = signal<Date | null>(null);
  const disabledDates = signal<Date[]>([]);
  const disabledDays = signal<number[]>([]);

  function getButton(name: string): HTMLButtonElement {
    const button = [...host.querySelectorAll('button')].find(
      (element) =>
        element.getAttribute('aria-label') === name ||
        element.textContent?.trim() === name,
    );
    if (!button) throw new Error(`Button "${name}" not found`);
    return button;
  }

  async function click(name: string): Promise<void> {
    getButton(name).click();
    await fixture.whenStable();
  }

  async function press(key: string): Promise<void> {
    document.activeElement?.dispatchEvent(
      new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }),
    );
    await fixture.whenStable();
  }

  function getTitle(): string {
    const title = host.querySelector('.actee-datepicker__title');
    return title?.textContent?.replace(/\s+/g, ' ').trim() ?? '';
  }

  function getEnabledDays(): number[] {
    return [...host.querySelectorAll('.actee-datepicker__day:not(:disabled)')].map(
      (day) => Number(day.textContent),
    );
  }

  beforeEach(async () => {
    TestBed.configureTestingModule({
      imports: [DatepickerComponent],
      providers: testProviders,
    });
    selectedValue.set(DECEMBER_15);
    minDate.set(null);
    maxDate.set(null);
    disabledDates.set([]);
    disabledDays.set([]);
    fixture = TestBed.createComponent(DatepickerComponent, {
      bindings: [
        inputBinding('selectedValue', selectedValue),
        inputBinding('minDate', minDate),
        inputBinding('maxDate', maxDate),
        inputBinding('disabledDates', disabledDates),
        inputBinding('disabledDays', disabledDays),
      ],
    });
    component = fixture.componentInstance;
    host = fixture.nativeElement;
    document.body.appendChild(host);
    await fixture.whenStable();
  });

  afterEach(() => host.remove());

  describe('Day view', () => {
    it('should display the current month when no date is selected', async () => {
      selectedValue.set(null);
      await fixture.whenStable();

      expect(getTitle()).toContain(String(new Date().getFullYear()));
      expect(host.querySelector('[aria-current="date"]')?.textContent?.trim()).toBe(
        String(new Date().getDate()),
      );
    });

    it('should display the month of the selected date in French', () => {
      expect(getTitle()).toBe('Décembre 2026');
      expect(host.querySelector('[aria-selected="true"]')?.textContent?.trim()).toBe(
        '15',
      );
    });

    it('should start the week on Monday', () => {
      const weekdays = [...host.querySelectorAll('th')].map((th) =>
        th.textContent?.trim(),
      );
      const firstWeek = [...host.querySelectorAll('tbody tr:first-child td')].map((td) =>
        td.textContent?.trim(),
      );

      expect(weekdays).toEqual(['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim']);
      expect(firstWeek).toEqual(['', '1', '2', '3', '4', '5', '6']);
    });

    it('should select a single date', async () => {
      await click('jeudi 17 décembre 2026');

      expect(component.selectedValue()).toEqual(new Date(2026, 11, 17));
    });

    it('should navigate across years', async () => {
      await click('Mois suivant');
      expect(getTitle()).toBe('Janvier 2027');

      await click('Mois précédent');
      expect(getTitle()).toBe('Décembre 2026');
    });
  });

  describe('Month and year views', () => {
    it('should pick a month then go back to the days', async () => {
      await click('Décembre, choisir un mois');
      await click('Fév');

      expect(getTitle()).toBe('Février 2026');
      expect(component.selectedValue()).toEqual(DECEMBER_15);
    });

    it('should pick a year then ask for the month', async () => {
      await click('2026, choisir une année');
      expect(getTitle()).toBe('2020 - 2029');

      await click('Décennie précédente');
      await click('2015');
      expect(getTitle()).toBe('2015');

      await click('Année suivante');
      await click('Mar');
      expect(getTitle()).toBe('Mars 2016');
    });

    it('should disable months and years without any selectable day', async () => {
      minDate.set(new Date(2026, 10, 30));
      maxDate.set(new Date(2027, 0, 1));
      await fixture.whenStable();

      await click('Décembre, choisir un mois');
      expect(getButton('Oct').disabled).toBe(true);
      expect(getButton('Nov').disabled).toBe(false);

      await click('2026, choisir une année');
      expect(getButton('2025').disabled).toBe(true);
      expect(getButton('2027').disabled).toBe(false);
      expect(getButton('2028').disabled).toBe(true);
    });
  });

  describe('Date constraints', () => {
    it('should include both bounds whatever their time', async () => {
      minDate.set(new Date(2026, 11, 8, 18, 30));
      maxDate.set(new Date(2026, 11, 10, 0, 0));
      await fixture.whenStable();

      expect(getEnabledDays()).toEqual([8, 9, 10]);
    });

    it('should disable dates and days of the week', async () => {
      minDate.set(new Date(2026, 11, 21));
      disabledDates.set([new Date(2026, 11, 24), new Date(2026, 11, 25)]);
      disabledDays.set([0, 6]);
      await fixture.whenStable();

      expect(getEnabledDays()).toEqual([21, 22, 23, 28, 29, 30, 31]);
    });

    it('should not select a disabled date', async () => {
      maxDate.set(DECEMBER_15);
      await fixture.whenStable();
      await click('mercredi 16 décembre 2026');

      expect(component.selectedValue()).toEqual(DECEMBER_15);
    });
  });

  describe('Keyboard navigation', () => {
    beforeEach(() => getButton('mardi 15 décembre 2026').focus());

    it.each([
      ['ArrowLeft', 'lundi 14 décembre 2026'],
      ['ArrowRight', 'mercredi 16 décembre 2026'],
      ['ArrowUp', 'mardi 8 décembre 2026'],
      ['ArrowDown', 'mardi 22 décembre 2026'],
      ['Home', 'mardi 1 décembre 2026'],
      ['End', 'jeudi 31 décembre 2026'],
      ['PageUp', 'dimanche 15 novembre 2026'],
      ['PageDown', 'vendredi 15 janvier 2027'],
    ])('should move the focus with %s', async (key, expected) => {
      await press(key);

      expect(document.activeElement?.getAttribute('aria-label')).toBe(expected);
    });

    it('should skip disabled dates', async () => {
      disabledDates.set([new Date(2026, 11, 16)]);
      await fixture.whenStable();
      await press('ArrowRight');

      expect(document.activeElement?.getAttribute('aria-label')).toBe(
        'jeudi 17 décembre 2026',
      );
    });

    it('should stay in place when no date is selectable further', async () => {
      maxDate.set(DECEMBER_15);
      await fixture.whenStable();
      await press('ArrowRight');

      expect(document.activeElement?.getAttribute('aria-label')).toBe(
        'mardi 15 décembre 2026',
      );
    });

    it('should keep a single tabbable day', async () => {
      await press('ArrowRight');

      expect(host.querySelectorAll('.actee-datepicker__day[tabindex="0"]')).toHaveLength(
        1,
      );
    });

    it('should focus the first enabled month when the displayed one is disabled', async () => {
      minDate.set(new Date(2026, 10, 1));
      await fixture.whenStable();
      await click('Mois précédent');
      await click('Mois précédent');
      await click('Octobre, choisir un mois');

      expect(document.activeElement?.textContent?.trim()).toBe('Nov');
    });

    it('should focus the title when no month is enabled', async () => {
      maxDate.set(new Date(2026, 11, 23));
      await fixture.whenStable();
      await click('Mois suivant');
      await click('Janvier, choisir un mois');

      expect(document.activeElement?.textContent?.trim()).toBe('2027');
    });

    it('should move across months with the arrows', async () => {
      await click('Décembre, choisir un mois');
      await press('ArrowUp');

      expect(document.activeElement?.textContent?.trim()).toBe('Sep');
    });
  });
});
