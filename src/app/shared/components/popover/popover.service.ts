import { computed, Injectable, Injector, signal, Type } from '@angular/core';
import { ElementPosition } from '../../tools/element-positionning';

export interface PopoverRequest {
  component: Type<unknown>;
  position?: ElementPosition;
  targetBoundingRect: DOMRect;
  target: HTMLElement;
  data?: unknown;
  onEmit?: (value: unknown) => void;
  injector?: Injector;
}

@Injectable({
  providedIn: 'root',
})
export class PopoverService {
  private readonly _request = signal<PopoverRequest | null>(null);

  public readonly request = this._request.asReadonly();
  public readonly openedTarget = computed(() => this._request()?.target ?? null);

  public open(request: PopoverRequest): void {
    this._request.set(request);
  }

  public close(): void {
    this._request.set(null);
  }
}
