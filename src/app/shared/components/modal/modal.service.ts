import { inject, Injectable, Injector, signal, Type } from '@angular/core';
import { Subject } from 'rxjs';

export interface ModalOpenEvent<K = unknown> {
  type: 'open';
  component: Type<unknown>;
  title?: string;
  size?: 'xsmall' | 'small' | 'large';
  hideCloseButton?: boolean;
  /** Croix seule, sans le libellé « Fermer ». */
  closeIconOnly?: boolean;
  data?: K;
}

export interface ModalEvent<K = unknown> extends ModalOpenEvent<K> {
  injector?: Injector;
}

export interface ModalClose<T = unknown> {
  type: 'close';
  value?: T;
  callback?: () => void;
}

@Injectable({
  providedIn: 'root',
})
export class ModalService {
  public events = new Subject<ModalEvent | ModalClose<unknown> | undefined>();
  public data = signal<unknown>(undefined);
  private pendingResolve?: (value: unknown | PromiseLike<unknown>) => void;

  /**
   * Ouvre une instance du composant passé en paramètre dans une modale
   */
  public open<T = unknown, K = unknown>(event: ModalEvent<K>): Promise<T | undefined> {
    // Resolve any pending promise if a new modal is opened before the previous one closes
    this.resolvePending(undefined);
    this.data.set(event.data);

    return new Promise<T | undefined>((resolve) => {
      this.pendingResolve = resolve as (value: unknown) => void;

      this.events.next({
        ...event,
        size: event.size || 'small',
      });
    });
  }

  /**
   * Ferme l'instance courante de la modale
   */
  public close(event?: ModalClose<unknown>): void {
    this.events.next(event);
    this.resolvePending(event?.value);
    this.data.set(undefined);
  }

  private resolvePending(value: unknown | undefined): void {
    if (!this.pendingResolve) {
      return;
    }

    this.pendingResolve(value);
    this.pendingResolve = undefined;
  }
}

export function injectModal() {
  const service = inject(ModalService);
  const injector = inject(Injector);

  return {
    open<T = unknown, K = unknown>(event: ModalOpenEvent<K>): Promise<T | undefined> {
      return service.open<T, K>({ ...event, injector });
    },
    close(event?: ModalClose<unknown>): void {
      service.close(event);
    },
    data: service.data,
  };
}
