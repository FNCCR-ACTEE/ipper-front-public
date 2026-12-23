import { Injectable, signal } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class TunnelLayoutService {
  private readonly _isTunnelActive = signal(false);

  public readonly isTunnelActive = this._isTunnelActive.asReadonly();

  public register(): void {
    this._isTunnelActive.set(true);
  }

  public unregister(): void {
    this._isTunnelActive.set(false);
  }
}
