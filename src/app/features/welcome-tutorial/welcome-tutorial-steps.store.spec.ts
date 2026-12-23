import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { WelcomeTutorialMode } from '@domains/welcome-tutorial/welcome-tutorial.models';
import { WelcomeTutorialStore } from '@domains/welcome-tutorial/welcome-tutorial.store';
import { WelcomeTutorialStepsStore } from './welcome-tutorial-steps.store';

describe('WelcomeTutorialStepsStore', () => {
  const mode = signal<WelcomeTutorialMode | null>('first-visit');
  const stepIndex = signal(0);
  let store: InstanceType<typeof WelcomeTutorialStepsStore>;

  beforeEach(() => {
    mode.set('first-visit');
    stepIndex.set(0);
    TestBed.configureTestingModule({
      providers: [
        WelcomeTutorialStepsStore,
        { provide: WelcomeTutorialStore, useValue: { mode, stepIndex } },
      ],
    });
    store = TestBed.inject(WelcomeTutorialStepsStore);
  });

  it('should list the four steps in order', () => {
    expect(store.steps().map(({ id }) => id)).toEqual([
      'sites',
      'consommations',
      'flotte',
      'aide',
    ]);
  });

  it('should describe the first step', () => {
    expect(store.currentStep().id).toBe('sites');
    expect(store.stepNumber()).toBe(1);
    expect(store.isFirstStep()).toBe(true);
    expect(store.isLastStep()).toBe(false);
  });

  it('should describe the last step', () => {
    stepIndex.set(3);
    expect(store.currentStep().id).toBe('aide');
    expect(store.stepNumber()).toBe(4);
    expect(store.isFirstStep()).toBe(false);
    expect(store.isLastStep()).toBe(true);
  });

  it('should know whether it was opened from the home page', () => {
    expect(store.isOpenedFromHome()).toBe(false);
    mode.set('home');
    expect(store.isOpenedFromHome()).toBe(true);
  });
});
