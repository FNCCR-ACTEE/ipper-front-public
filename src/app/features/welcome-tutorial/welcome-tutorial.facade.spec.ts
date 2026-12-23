import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { IpperRoutes, NavigationService } from '@core/navigation/navigation.service';
import { MarkWelcomeTutorialAsSeenUseCase } from '@domains/welcome-tutorial/use-cases/mark-welcome-tutorial-as-seen.usecase';
import { WelcomeTutorialStore } from '@domains/welcome-tutorial/welcome-tutorial.store';
import { WelcomeTutorialStepsStore } from './welcome-tutorial-steps.store';
import { WelcomeTutorialFacade } from './welcome-tutorial.facade';

describe('WelcomeTutorialFacade', () => {
  const tutorialStore = {
    mode: signal(null),
    stepIndex: signal(0),
    open: vi.fn(),
    close: vi.fn(),
    goToPreviousStep: vi.fn(),
    goToNextStep: vi.fn(),
  };
  const goTo = vi.fn();
  const markAsSeen = { execute: vi.fn() };
  let facade: WelcomeTutorialFacade;

  beforeEach(() => {
    vi.clearAllMocks();
    TestBed.configureTestingModule({
      providers: [
        WelcomeTutorialFacade,
        WelcomeTutorialStepsStore,
        { provide: WelcomeTutorialStore, useValue: tutorialStore },
        { provide: NavigationService, useValue: { goTo } },
        { provide: MarkWelcomeTutorialAsSeenUseCase, useValue: markAsSeen },
      ],
    });
    facade = TestBed.inject(WelcomeTutorialFacade);
  });

  it('should open the tutorial from the home page', () => {
    facade.openFromHome();
    expect(tutorialStore.open).toHaveBeenCalledWith('home');
    expect(goTo).toHaveBeenCalledWith(IpperRoutes.WELCOME_TUTORIAL);
  });

  it('should mark the tutorial as seen when started', () => {
    facade.start();
    expect(markAsSeen.execute).toHaveBeenCalledOnce();
  });

  it('should delegate the step changes to the domain store', () => {
    facade.goToNext();
    expect(tutorialStore.goToNextStep).toHaveBeenCalledOnce();
    facade.goToPrevious();
    expect(tutorialStore.goToPreviousStep).toHaveBeenCalledOnce();
  });

  it('should leave to the home page', () => {
    facade.exit();
    expect(goTo).toHaveBeenCalledWith(IpperRoutes.DASHBOARD);
  });

  it('should close the tutorial', () => {
    facade.close();
    expect(tutorialStore.close).toHaveBeenCalledOnce();
  });
});
