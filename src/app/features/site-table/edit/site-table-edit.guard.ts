import { CanDeactivateFn } from '@angular/router';

export interface EditModeLeavable {
  leaveEditMode(): Promise<boolean>;
}

export const leaveEditModeGuard: CanDeactivateFn<EditModeLeavable> = (component) =>
  component.leaveEditMode();
