import { inject, Injectable } from '@angular/core';
import { disabled, form, required } from '@angular/forms/signals';
import { FirstConnectionTunnelStore } from './first-connection-tunnel.store';

@Injectable()
export class CguOptInForm {
  private readonly _store = inject(FirstConnectionTunnelStore);

  readonly form = form(this._store.cguAccepted, (schema) => {
    required(schema);
    disabled(schema, ({ state }) => state.submitting());
  });
}
