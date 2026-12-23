import { inject, Injectable } from '@angular/core';
import { IpperRoutes, NavigationService } from '@core/navigation/navigation.service';
import { MarkWelcomeTutorialAsSeenUseCase } from '@domains/welcome-tutorial/use-cases/mark-welcome-tutorial-as-seen.usecase';
import { WelcomeTutorialStore } from '@domains/welcome-tutorial/welcome-tutorial.store';
import { ContactUtils } from '@shared/tools/contact.utils';
import { WelcomeTutorialStepsStore } from './welcome-tutorial-steps.store';

@Injectable()
export class WelcomeTutorialFacade {
  private readonly _tutorialStore = inject(WelcomeTutorialStore);
  private readonly _stepsStore = inject(WelcomeTutorialStepsStore);
  private readonly _markAsSeen = inject(MarkWelcomeTutorialAsSeenUseCase);
  private readonly _navigation = inject(NavigationService);

  public readonly steps = this._stepsStore.steps;
  public readonly faqUrl = ContactUtils.faqUrl;
  public readonly supportFormUrl = ContactUtils.supportFormUrl;

  public readonly currentStep = this._stepsStore.currentStep;
  public readonly stepNumber = this._stepsStore.stepNumber;
  public readonly isFirstStep = this._stepsStore.isFirstStep;
  public readonly isLastStep = this._stepsStore.isLastStep;
  public readonly isOpenedFromHome = this._stepsStore.isOpenedFromHome;

  public openFromHome(): void {
    this._tutorialStore.open('home');
    this._navigation.goTo(IpperRoutes.WELCOME_TUTORIAL);
  }

  public start(): void {
    this._markAsSeen.execute();
  }

  public goToPrevious(): void {
    this._tutorialStore.goToPreviousStep();
  }

  public goToNext(): void {
    this._tutorialStore.goToNextStep();
  }

  public exit(): void {
    this._navigation.goTo(IpperRoutes.DASHBOARD);
  }

  public close(): void {
    this._tutorialStore.close();
  }
}
