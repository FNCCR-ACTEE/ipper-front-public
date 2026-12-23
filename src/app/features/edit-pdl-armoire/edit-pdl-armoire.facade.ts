import { effect, inject, Injectable, signal, untracked } from '@angular/core';
import { NavigationService } from '@core/navigation/navigation.service';
import { PdlSignalFormService } from '@domains/pdls/form/pdl-form.service';
import { PdlsStore } from '@domains/pdls/pdls.store';
import { NotificationService } from '@shared/components/notification/notification.service';
import { EditPdlArmoireStore } from './edit-pdl-armoire.store';

@Injectable()
export class EditPdlArmoireFacade {
  private readonly _store = inject(EditPdlArmoireStore);
  private readonly _pdlsStore = inject(PdlsStore);
  private readonly _formService = inject(PdlSignalFormService);
  private readonly _notification = inject(NotificationService);
  private readonly _navigation = inject(NavigationService);

  private readonly _pdlId = signal<string | null>(null);
  private _isHydrated = false;

  public readonly pdl = this._store.pdl;
  public readonly typeEnergieInfo = this._store.typeEnergieInfo;
  public readonly pdlName = this._store.pdlName;
  public readonly pdlIdentifier = this._store.pdlIdentifier;
  public readonly canSave = this._store.canSave;
  public readonly isArmoireCleared = this._store.isArmoireCleared;
  public readonly armoireForm = this._formService.form.armoire;
  public readonly adresseSuggestions = this._formService.armoireAdresseSuggestions;

  constructor() {
    effect(() => {
      const pdl = this._store.pdl();
      if (!pdl || pdl.id !== this._pdlId() || this._isHydrated) return;
      this._isHydrated = true;
      untracked(() => {
        this._formService.setReadOnly(false);
        this._formService.hydrate(pdl);
      });
    });
  }

  public init(pdlId: string): void {
    this._pdlId.set(pdlId);
    this._pdlsStore.setSelectedPdl(pdlId);
  }

  public searchAdresse(text: string): void {
    this._formService.searchArmoireAdresse(text);
  }

  public quitWithoutSaving(): void {
    this._navigation.goToPreviousMainPage();
  }

  public async save(): Promise<void> {
    const pdl = this._store.pdl();
    const payload = this._store.armoirePayload();
    if (!pdl || !payload) {
      this._goToIdentite();
      return;
    }
    const result = await this._pdlsStore.saveArmoire(pdl, payload);
    if (result.status === 'success') {
      this._notification.success({
        description: `Le rattachement du compteur « ${this.pdlIdentifier()} » a bien été modifié.`,
      });
      this._goToIdentite();
    }
  }

  private _goToIdentite(): void {
    const pdlId = this.pdl()?.id;
    if (pdlId) {
      this._navigation.navigate(['pdl', pdlId, 'identite']);
    }
  }
}
