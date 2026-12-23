import { Component, computed } from '@angular/core';
import { ButtonComponent } from '@shared/components/buttons/button/button.component';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { toSignal } from '@angular/core/rxjs-interop';
import { fromEvent } from 'rxjs';
import { map, startWith, throttleTime } from 'rxjs/operators';

@Component({
  selector: 'ipper-back-to-top',
  imports: [ButtonComponent, IconComponent],
  templateUrl: './back-to-top.component.html',
  styleUrl: './back-to-top.component.less',
})
export class BackToTopComponent {
  private scrollY = toSignal(
    fromEvent(window, 'scroll').pipe(
      throttleTime(100),
      map(() => window.scrollY),
      startWith(0),
    ),
    { initialValue: 0 },
  );

  protected isVisible = computed(() => this.scrollY() > 300);

  /**
   * Scroll to the top of the page
   */
  protected scrollToTop(): void {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
}
