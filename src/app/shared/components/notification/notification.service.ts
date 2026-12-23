import { Injectable } from '@angular/core';
import { Subject } from 'rxjs';

export enum NotificationType {
  SUCCESS = 'success',
  WARNING = 'warning',
  ERROR = 'error',
  INFO = 'info',
  DEFAULT = 'default',
}

export interface NotifCommon {
  label?: string;
  description?: string;
  duration?: number;
}

export interface NotifDefault extends NotifCommon {
  label: string;
  type: NotificationType.DEFAULT;
}

export interface NotifSuccess extends NotifCommon {
  label: string;
  type: NotificationType.SUCCESS;
}

export interface NotifError extends NotifCommon {
  label: string;
  type: NotificationType.ERROR;
}

export interface NotifWarning extends NotifCommon {
  label: string;
  type: NotificationType.WARNING;
}

export interface NotifInfo extends NotifCommon {
  label: string;
  type: NotificationType.INFO;
}

@Injectable({
  providedIn: 'root',
})
export class NotificationService {
  public notification$ = new Subject<
    NotifSuccess | NotifError | NotifWarning | NotifInfo | NotifDefault
  >();

  public open(notifConfig: NotifCommon): void {
    this.notification$.next({
      ...notifConfig,
      label: notifConfig.label || 'Notification',
      type: NotificationType.DEFAULT,
    });
  }

  public success(notifConfig: NotifCommon): void {
    this.notification$.next({
      ...notifConfig,
      label: notifConfig.label || 'Succès',
      type: NotificationType.SUCCESS,
    });
  }

  public warning(notifConfig: NotifCommon): void {
    this.notification$.next({
      ...notifConfig,
      label: notifConfig.label || 'Attention',
      type: NotificationType.WARNING,
    });
  }

  public error(notifConfig: NotifCommon): void {
    this.notification$.next({
      ...notifConfig,
      label: notifConfig.label || 'Erreur',
      type: NotificationType.ERROR,
    });
  }

  public info(notifConfig: NotifCommon): void {
    this.notification$.next({
      ...notifConfig,
      label: notifConfig.label || 'Information',
      type: NotificationType.INFO,
    });
  }
}
