import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { BadgeComponent } from '@shared/components/badge/badge.component';
import { ButtonComponent } from '@shared/components/buttons/button/button.component';
import { FieldDescriptionDirective } from '@shared/components/forms/field-label/field-description.directive';
import { FieldLabelComponent } from '@shared/components/forms/field-label/field-label.component';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import {
  NotifDefault,
  NotifError,
  NotificationService,
  NotificationType,
  NotifInfo,
  NotifSuccess,
  NotifWarning,
} from '@shared/components/notification/notification.service';

@Component({
  selector: 'actee-notification',
  imports: [
    BadgeComponent,
    FieldLabelComponent,
    FieldDescriptionDirective,
    ButtonComponent,
    IconComponent,
  ],
  providers: [],
  templateUrl: './notification.component.html',
  styleUrl: './notification.component.less',
  host: {
    '[class.shown]': 'shown()',
  },
})
export class Notification {
  private _service = inject(NotificationService);
  protected readonly notificationType = signal<NotificationType | null>(null);
  protected readonly shown = signal<boolean>(false);
  protected readonly label = signal<string>('');
  protected readonly description = signal<string>('');
  private timer!: ReturnType<typeof setTimeout>;

  constructor() {
    this._service.notification$.pipe(takeUntilDestroyed()).subscribe((event) => {
      this.openNotification(event);
    });
  }

  protected readonly color = computed(() => {
    const notificationType = this.notificationType();

    switch (notificationType) {
      case NotificationType.SUCCESS:
        return 'var(--status-checked)';

      case NotificationType.WARNING:
        return 'var(--signal-warning-95)';

      case NotificationType.ERROR:
        return 'var(--status-invalid)';

      case NotificationType.INFO:
        return 'var(--surface-background-slight-main)';

      default:
        return 'white';
    }
  });

  protected closeNotification(): void {
    this.shown.set(false);
    setTimeout(() => {
      this.notificationType.set(null);
      this.label.set('');
      this.description.set('');
    }, 400);
  }

  private openNotification(
    event: NotifSuccess | NotifWarning | NotifError | NotifInfo | NotifDefault,
  ): void {
    clearTimeout(this.timer);
    this.notificationType.set(event.type);
    this.label.set(event.label);
    this.description.set(event.description ?? '');
    this.shown.set(true);
    this.timer = setTimeout(() => {
      this.closeNotification();
    }, event.duration || 5000);
  }
}
