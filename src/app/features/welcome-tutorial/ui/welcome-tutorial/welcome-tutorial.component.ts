import { NgOptimizedImage } from '@angular/common';
import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  inject,
  OnDestroy,
  OnInit,
  viewChild,
} from '@angular/core';
import { WelcomeTutorialFacade } from '@features/welcome-tutorial/welcome-tutorial.facade';
import { ButtonDirective } from '@shared/components/buttons/button/button.directive';
import { IconComponent } from '@shared/components/icons/icon/icon.component';

@Component({
  selector: 'ipper-welcome-tutorial',
  imports: [NgOptimizedImage, ButtonDirective, IconComponent],
  templateUrl: './welcome-tutorial.component.html',
  styleUrl: './welcome-tutorial.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class]': 'currentStep().id',
    '(document:keydown.escape)': 'exit()',
  },
})
export class WelcomeTutorialComponent implements OnInit, OnDestroy {
  private readonly _facade = inject(WelcomeTutorialFacade);
  private readonly _heading = viewChild.required<ElementRef<HTMLElement>>('heading');

  protected readonly steps = this._facade.steps;
  protected readonly faqUrl = this._facade.faqUrl;
  protected readonly supportFormUrl = this._facade.supportFormUrl;
  protected readonly currentStep = this._facade.currentStep;
  protected readonly stepNumber = this._facade.stepNumber;
  protected readonly isFirstStep = this._facade.isFirstStep;
  protected readonly isLastStep = this._facade.isLastStep;
  protected readonly isOpenedFromHome = this._facade.isOpenedFromHome;

  constructor() {
    afterNextRender(() => this.focusHeading());
  }

  ngOnInit(): void {
    this._facade.start();
  }

  ngOnDestroy(): void {
    this._facade.close();
  }

  protected goToPrevious(): void {
    this._facade.goToPrevious();
    if (this.isFirstStep()) {
      this.focusHeading();
    }
  }

  protected goToNextOrExit(): void {
    if (this.isLastStep()) {
      this._facade.exit();
    } else {
      this._facade.goToNext();
    }
  }

  protected exit(): void {
    this._facade.exit();
  }

  private focusHeading(): void {
    this._heading().nativeElement.focus();
  }
}
