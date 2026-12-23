import { inject, Injectable } from '@angular/core';
import { OpStore } from '@domains/op/op.store';
import { RoleChoice } from '../authentication.models';
import { AuthenticationApiService } from '../authentication.api';
import { AuthenticationStore } from '../authentication.store';

@Injectable({ providedIn: 'root' })
export class FirstConnectionUseCase {
  private readonly _authApi = inject(AuthenticationApiService);
  private readonly _authStore = inject(AuthenticationStore);
  private readonly _opStore = inject(OpStore);

  async execute(
    userId: string,
    roleChoice: RoleChoice,
    cguAccepted: boolean,
  ): Promise<string | null> {
    try {
      const userOrganismes = await this._authApi.completeFirstConnection(
        userId,
        roleChoice,
        cguAccepted,
      );
      this._authStore.setFirstConnectionSuccess();
      await this._opStore.reloadOpList();
      return userOrganismes.organismes[0].id;
    } catch (error: unknown) {
      const message =
        (error as { error?: { detail?: string } })?.error?.detail ||
        (error as Error)?.message ||
        'Erreur lors de la création du compte';
      this._authStore.setFirstConnectionError(message);
      return null;
    }
  }
}
