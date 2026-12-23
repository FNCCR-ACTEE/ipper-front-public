import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { TooltipDirective } from '@shared/directives/tooltip.directive';
import { testProviders } from '@testing/ds-test-helpers';
import { TunnelStep } from './tunnel-step.model';
import { TunnelStepperComponent } from './tunnel-stepper.component';

const FOUR_STEPS: TunnelStep[] = [
  {
    label: 'Type d’énergie',
    tooltip: { title: 'Type d’énergie', description: 'Choisissez le type d’énergie.' },
  },
  {
    label: 'Point de livraison',
    tooltip: { title: 'Point de livraison', description: 'Identifiez le compteur.' },
  },
  {
    label: 'Sites de rattachement',
    tooltip: { title: 'Sites de rattachement', description: 'Choisissez les sites.' },
  },
  { label: 'Répartition' },
];

@Component({
  selector: 'ipper-test-tunnel-stepper-host',
  imports: [TunnelStepperComponent],
  template: `
    <ipper-tunnel-stepper
      [steps]="steps()"
      [currentStep]="currentStep()"
      (stepSelected)="selected.push($event)"
    />
  `,
})
class TestHostComponent {
  readonly steps = signal<readonly TunnelStep[]>(FOUR_STEPS);
  readonly currentStep = signal(3);
  readonly selected: number[] = [];
}

describe('TunnelStepperComponent', () => {
  let fixture: ComponentFixture<TestHostComponent>;
  let host: TestHostComponent;

  const entries = (): HTMLLIElement[] =>
    Array.from(fixture.nativeElement.querySelectorAll('li'));

  const stepButton = (index: number): HTMLButtonElement =>
    entries()[index].querySelector('button') as HTMLButtonElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TestHostComponent],
      providers: [...testProviders],
    }).compileComponents();

    fixture = TestBed.createComponent(TestHostComponent);
    host = fixture.componentInstance;
    await fixture.whenStable();
  });

  afterEach(() => {
    document.body
      .querySelectorAll('.actee-tooltip')
      .forEach((tooltip) => tooltip.remove());
  });

  it('should render every step with its number and label in an ordered list', () => {
    const list = fixture.nativeElement.querySelector('nav ol');
    expect(list).toBeTruthy();
    expect(entries().length).toBe(4);

    entries().forEach((entry, index) => {
      expect(entry.querySelector('.tunnel-stepper__number')?.textContent?.trim()).toBe(
        `${index + 1}`,
      );
      expect(entry.querySelector('.tunnel-stepper__label')?.textContent?.trim()).toBe(
        FOUR_STEPS[index].label,
      );
    });
  });

  it('should mark only the current step with aria-current', () => {
    const current = fixture.nativeElement.querySelectorAll('[aria-current="step"]');
    expect(current.length).toBe(1);
    expect(entries()[2].contains(current[0])).toBe(true);
  });

  it('should render past steps as done buttons and future steps as disabled buttons', () => {
    expect(stepButton(0).classList).toContain('tunnel-stepper__step--done');
    expect(stepButton(0).getAttribute('aria-disabled')).toBeNull();
    expect(stepButton(3).classList).toContain('tunnel-stepper__step--todo');
    expect(stepButton(3).getAttribute('aria-disabled')).toBe('true');
    expect(stepButton(2)).toBeNull();
  });

  it('should not attach a tooltip to the current step', () => {
    const tooltips = fixture.debugElement.queryAll(By.directive(TooltipDirective));
    expect(tooltips.length).toBe(3);
    expect(entries()[2].querySelector('[aria-current="step"]')).toBeTruthy();
    expect(tooltips.some((tooltip) => entries()[2].contains(tooltip.nativeElement))).toBe(
      false,
    );
  });

  it('should enable the tooltip of other steps that have one and disable it otherwise', () => {
    const tooltipOf = (index: number): TooltipDirective =>
      fixture.debugElement
        .queryAll(By.directive(TooltipDirective))
        .find((tooltip) => entries()[index].contains(tooltip.nativeElement))!
        .injector.get(TooltipDirective);

    expect(tooltipOf(0).disabled()).toBe(false);
    expect(tooltipOf(0).title()).toBe('Type d’énergie');
    expect(tooltipOf(0).content()).toBe('Choisissez le type d’énergie.');
    expect(tooltipOf(3).disabled()).toBe(true);
  });

  it('should show the tooltip title and description when hovering a past step', async () => {
    stepButton(1).dispatchEvent(new MouseEvent('mouseenter'));
    await fixture.whenStable();
    await new Promise((resolve) => setTimeout(resolve, 350));

    const tooltip = document.body.querySelector('.actee-tooltip');
    expect(tooltip?.querySelector('.actee-tooltip__title')?.textContent).toBe(
      'Point de livraison',
    );
    expect(tooltip?.querySelector('.actee-tooltip__body')?.textContent).toBe(
      'Identifiez le compteur.',
    );
  });

  it('should emit the step number when clicking a past step', () => {
    stepButton(0).click();
    stepButton(1).click();

    expect(host.selected).toEqual([1, 2]);
  });

  it('should not emit when clicking a future step', () => {
    stepButton(3).click();

    expect(host.selected).toEqual([]);
  });

  it('should keep the current step when the number of steps changes mid-flow', async () => {
    host.currentStep.set(2);
    await fixture.whenStable();

    host.steps.set(FOUR_STEPS.slice(0, 3));
    await fixture.whenStable();

    expect(entries().length).toBe(3);
    expect(entries()[1].querySelector('[aria-current="step"]')).toBeTruthy();
    expect(stepButton(0).classList).toContain('tunnel-stepper__step--done');
    expect(stepButton(2).classList).toContain('tunnel-stepper__step--todo');
  });

  describe('when the step labels are hidden', () => {
    const tooltipOf = (index: number): TooltipDirective =>
      fixture.debugElement
        .queryAll(By.directive(TooltipDirective))
        .find((tooltip) => entries()[index].contains(tooltip.nativeElement))!
        .injector.get(TooltipDirective);

    const hideLabels = (): void =>
      fixture.nativeElement
        .querySelectorAll('.tunnel-stepper__label')
        .forEach((label: HTMLElement) => (label.style.display = 'none'));

    it('should enable the tooltip of a step without description on focus', async () => {
      hideLabels();
      stepButton(3).dispatchEvent(new FocusEvent('focus'));
      await fixture.whenStable();

      expect(tooltipOf(3).disabled()).toBe(false);
      expect(tooltipOf(3).title()).toBe('Répartition');
      expect(tooltipOf(3).content()).toBe('');
    });

    it('should keep the tooltip of a step without description disabled when labels are shown', async () => {
      stepButton(3).dispatchEvent(new MouseEvent('mouseenter'));
      await fixture.whenStable();

      expect(tooltipOf(3).disabled()).toBe(true);
    });
  });
});
