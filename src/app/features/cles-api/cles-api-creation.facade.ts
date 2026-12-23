import { computed, effect, inject, Injectable, signal } from '@angular/core';
import { submit } from '@angular/forms/signals';
import { ActivatedRoute, Router } from '@angular/router';
import { ClesApiStore } from '@domains/admin/cles-api/cles-api.store';
import { ApiKey, CreatedApiKey } from '@domains/admin/cles-api/cles-api.models';
import {
  API_KEY_FORM_MODE,
  ApiKeyDuration,
  ApiKeyFormMode,
  ApiKeyPortee,
} from '@domains/admin/cles-api/form/create-api-key.model';
import { formModelFromApiKey } from '@domains/admin/cles-api/form/create-api-key.payload';
import { CreateApiKeyFormService } from '@domains/admin/cles-api/form/create-api-key.service';
import { OpSearchStore } from '@domains/op/op-search.store';
import { OpSearchHit } from '@domains/op/op.models';
import { AdminRoutes } from '@features/admin-sidebar/admin-sidebar.facade';
import { NotificationService } from '@shared/components/notification/notification.service';
import { formatShortDate } from '@shared/tools/tools';
import { CLES_API_TABS } from './cles-api.model';
import { toApiKeyRow } from './cles-api.utils';

const COPY_FAILED_MESSAGE =
  'La copie automatique a échoué. Sélectionnez la clé et copiez-la manuellement.';

@Injectable()
export class ClesApiCreationFacade {
  private readonly _formService = inject(CreateApiKeyFormService);
  private readonly _store = inject(ClesApiStore);
  private readonly _opSearch = inject(OpSearchStore);
  private readonly _notification = inject(NotificationService);
  private readonly _router = inject(Router);
  private readonly _route = inject(ActivatedRoute);
  private readonly _created = signal<CreatedApiKey | null>(null);
  private readonly _saved = signal(false);
  private readonly _copied = signal(false);
  private readonly _copyError = signal<string | null>(null);
  private readonly _source = signal<ApiKey | null>(null);
  private readonly _prefilled = signal(false);

  readonly mode: ApiKeyFormMode = readFormMode(this._route);
  readonly keyId = readKeyId(this._route);
  readonly form = this._formService.form;
  readonly canComment = this._formService.canComment;
  readonly query = signal('');
  readonly results = computed(() => {
    const selected = new Set(
      this._formService.model().organismes.map((organisme) => organisme.siren),
    );
    return this._opSearch.results().filter((hit) => !selected.has(hit.siren));
  });
  readonly searching = this._opSearch.searching;
  readonly searchFailed = this._opSearch.searchFailed;
  readonly saving = computed(() =>
    this.mode === API_KEY_FORM_MODE.EDIT
      ? this._store.updateIsPending()
      : this._store.createIsPending(),
  );
  readonly error = computed(() => {
    if (this.saving()) {
      return null;
    }
    if (this.mode === API_KEY_FORM_MODE.EDIT) {
      return this._store.updateError() ? 'Impossible de modifier la clé API.' : null;
    }
    return this._store.createError() ? 'Impossible de créer la clé API.' : null;
  });
  readonly created = this._created.asReadonly();
  readonly saved = this._saved.asReadonly();
  readonly copied = this._copied.asReadonly();
  readonly copyError = this._copyError.asReadonly();
  readonly source = this._source.asReadonly();
  readonly sourceName = computed(() => this._source()?.name ?? '');
  readonly sourceStatus = computed(() => this._source()?.status ?? '');
  readonly sourceStatusLabel = computed(() => {
    const key = this._source();
    return key ? toApiKeyRow(key).statusLabel : '';
  });
  readonly expiryNotice = computed(() => {
    const key = this._source();
    if (!key) {
      return null;
    }
    const date = formatShortDate(key.expiresAt);
    const expiry = date
      ? `Expire le ${date}.`
      : "Cette clé n'a pas de date d'expiration.";
    return `${expiry} La durée ne se modifie pas : pour changer l'échéance, renouvelez la clé. Les modifications s'appliquent immédiatement, sans changer le secret de la clé.`;
  });
  readonly missingKey = computed(
    () =>
      this._needsExistingKey() &&
      !this._prefilled() &&
      !this._store.isLoading() &&
      !this._store.keys().some((key) => key.id === this.keyId),
  );
  readonly pendingKey = computed(
    () => this._needsExistingKey() && !this._prefilled() && !this.missingKey(),
  );

  constructor() {
    this._opSearch.search('');
    effect(() => {
      this._opSearch.search(this.query());
    });
    effect(() => {
      if (!this._needsExistingKey() || this._prefilled()) {
        return;
      }
      const key = this._store.keys().find((item) => item.id === this.keyId);
      if (!key) {
        return;
      }
      this._formService.replace(formModelFromApiKey(key));
      this._source.set(key);
      this._prefilled.set(true);
    });
  }

  setQuery(query: string): void {
    this.query.set(query);
  }

  setPortee(portee: ApiKeyPortee): void {
    this._formService.setPortee(portee);
  }

  setDuration(duration: ApiKeyDuration): void {
    this._formService.setDuration(duration);
  }

  selectOrganisme(organisme: OpSearchHit): void {
    this._formService.addOrganisme(organisme);
    this.query.set('');
  }

  removeOrganisme(siren: string): void {
    this._formService.removeOrganisme(siren);
  }

  cancel(): void {
    this._opSearch.search('');
    this._goToList();
  }

  submit(): void {
    submit(this.form, {
      action: async () => {
        if (this.mode === API_KEY_FORM_MODE.EDIT) {
          await this._save();
          return;
        }
        await this._create();
      },
    });
  }

  async copySecret(): Promise<void> {
    const secret = this._created()?.secret;
    if (!secret) {
      return;
    }
    try {
      await navigator.clipboard.writeText(secret);
      this._copied.set(true);
      this._copyError.set(null);
    } catch {
      this._copied.set(false);
      this._copyError.set(COPY_FAILED_MESSAGE);
    }
  }

  finish(): void {
    if (this.mode === API_KEY_FORM_MODE.RENEW) {
      const name = this._created()?.name;
      if (name) {
        this._notification.success({
          description: `La clé API « ${name} » a été renouvelée. L'ancienne clé reste active jusqu'à son échéance.`,
        });
      }
    } else if (this.mode === API_KEY_FORM_MODE.CREATE) {
      const name = this._created()?.name;
      if (name) {
        this._notification.success({
          description: `La clé API « ${name} » a été créée.`,
        });
      }
    }
    this._opSearch.search('');
    this._goToList();
  }

  private _needsExistingKey(): boolean {
    return this.mode !== API_KEY_FORM_MODE.CREATE;
  }

  private async _create(): Promise<void> {
    const response = await this._store.create(this._formService.payload());
    if (response.status !== 'success') {
      return;
    }
    this._created.set({
      ...response.value,
      name: response.value.name || this._formService.model().name.trim(),
    });
  }

  private async _save(): Promise<void> {
    if (!this.keyId) {
      return;
    }
    const response = await this._store.update({
      id: this.keyId,
      payload: this._formService.updatePayload(),
    });
    if (response.status !== 'success') {
      return;
    }
    this._saved.set(true);
    this._notification.success({
      label: 'Modifications enregistrées',
      description: "Le secret de la clé n'a pas changé.",
    });
  }

  private _goToList(): void {
    void this._router.navigate(['/admin', AdminRoutes.CLES_API, CLES_API_TABS.INTERNES]);
  }
}

function readFormMode(route: ActivatedRoute): ApiKeyFormMode {
  const mode = route.parent?.snapshot.data['apiKeyFormMode'];
  if (mode === API_KEY_FORM_MODE.EDIT || mode === API_KEY_FORM_MODE.RENEW) {
    return mode;
  }
  return API_KEY_FORM_MODE.CREATE;
}

function readKeyId(route: ActivatedRoute): string | null {
  return (
    route.snapshot.queryParamMap.get('cle') ??
    route.parent?.snapshot.queryParamMap.get('cle') ??
    route.snapshot.paramMap.get('keyId') ??
    route.parent?.snapshot.paramMap.get('keyId') ??
    null
  );
}
