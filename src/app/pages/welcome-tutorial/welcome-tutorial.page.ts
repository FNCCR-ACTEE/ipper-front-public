import { ChangeDetectionStrategy, Component } from '@angular/core';
import { WelcomeTutorialStepsStore } from '@features/welcome-tutorial/welcome-tutorial-steps.store';
import { WelcomeTutorialFacade } from '@features/welcome-tutorial/welcome-tutorial.facade';
import { WelcomeTutorialComponent } from '@features/welcome-tutorial/ui/welcome-tutorial/welcome-tutorial.component';

@Component({
  selector: 'ipper-welcome-tutorial-page',
  imports: [WelcomeTutorialComponent],
  templateUrl: './welcome-tutorial.page.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [WelcomeTutorialFacade, WelcomeTutorialStepsStore],
})
export class WelcomeTutorialPage {}
