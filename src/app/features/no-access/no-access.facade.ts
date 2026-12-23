import { inject, Injectable } from '@angular/core';
import { LogoutUseCase } from '@domains/authentication/use-cases/logout.usecase';
import { Router } from '@angular/router';
import { NoAccessStore } from './no-access.store';

@Injectable()
export class NoAccessFacade {
  private readonly _noAccessStore = inject(NoAccessStore);
  private readonly _logoutUseCase = inject(LogoutUseCase);
  private readonly _router = inject(Router);

  public readonly connectedUserEmail = this._noAccessStore.connectedUserEmail;
  public readonly isPrivateOrganisme = this._noAccessStore.isPrivateOrganisme;

  public async disconnect(): Promise<void> {
    await this._logoutUseCase.execute();
  }

  public openFirstConnexion(): void {
    this._router.navigate(['premiere-connexion']);
  }
}
