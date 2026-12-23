import { inject, Injectable } from '@angular/core';
import { AuthenticationStore } from '@domains/authentication/authentication.store';
import { WELCOME_TUTORIAL_SEEN_PREFERENCE } from '../welcome-tutorial.models';
import { WelcomeTutorialStore } from '../welcome-tutorial.store';

@Injectable({ providedIn: 'root' })
export class MarkWelcomeTutorialAsSeenUseCase {
  private readonly _tutorialStore = inject(WelcomeTutorialStore);
  private readonly _authStore = inject(AuthenticationStore);

  execute(): void {
    const user = this._authStore.user();
    if (!user || !this._tutorialStore.shouldShow()) return;
    this._tutorialStore.addSeenUser(user.id);
    this._authStore.updatePreferences({ [WELCOME_TUTORIAL_SEEN_PREFERENCE]: true });
  }
}
