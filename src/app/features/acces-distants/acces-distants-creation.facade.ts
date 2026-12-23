import { computed, effect, inject, Injectable, signal } from '@angular/core';
import { submit } from '@angular/forms/signals';
import { ActivatedRoute, Router } from '@angular/router';
import { SwaggerAccessService } from '@core/services/swagger-access.service';
import { AccesDistantsStore } from '@domains/acces-distants/acces-distants.store';
import {
  buildOpApiKeyPayload,
  opApiKeyFormFromKey,
  opApiKeyScopes,
} from '@domains/acces-distants/form/create-op-api-key.payload';
import { OpApiKeyDuration } from '@domains/acces-distants/form/create-op-api-key.model';
import { CreateOpApiKeyFormService } from '@domains/acces-distants/form/create-op-api-key.service';
import { expirationDate } from '@domains/admin/cles-api/form/create-api-key.payload';
import {
  API_KEY_STATUS,
  ApiKey,
  CreatedApiKey,
} from '@domains/admin/cles-api/cles-api.models';
import { AuthenticationStore } from '@domains/authentication/authentication.store';
import { OpStore } from '@domains/op/op.store';
import { formatShortDate } from '@shared/tools/tools';
import {
  ACTIVE_KEY_LIMIT_MESSAGE,
  activeKeyRenewNotice,
  createdOpApiKeyRecap,
  MAX_ACTIVE_OP_API_KEYS,
} from './acces-distants.utils';
import { accesDistantsTeamRoot } from './acces-distants-navigation';
import { AccesDistantsListStore } from './acces-distants.store';

const CREATE_ERROR = 'Impossible de créer la clé.';

@Injectable()
export class AccesDistantsCreationFacade {
  private readonly _formService = inject(CreateOpApiKeyFormService);
  private readonly _domain = inject(AccesDistantsStore);
  private readonly _list = inject(AccesDistantsListStore);
  private readonly _opStore = inject(OpStore);
  private readonly _auth = inject(AuthenticationStore);
  private readonly _swagger = inject(SwaggerAccessService);
  private readonly _router = inject(Router);
  private readonly _route = inject(ActivatedRoute);
  private readonly _renewKeyId = readRenewKeyId(this._route);
  private readonly _prefilled = signal(false);
  private readonly _created = signal<CreatedApiKey | null>(null);
  private readonly _serverError = signal<string | null>(null);
  private readonly _copyError = signal<string | null>(null);

  readonly form = this._formService.form;
  readonly model = this._formService.model;
  readonly saving = this._domain.createIsPending;
  readonly serverError = this._serverError.asReadonly();
  readonly recap = computed(() => {
    const created = this._created();
    if (!created) {
      return null;
    }
    const model = this._formService.model();
    const user = this._auth.connectedUser();
    const author = user ? `${user.prenom} ${user.nom}`.trim() : null;
    return createdOpApiKeyRecap({
      created,
      fallbackScopes: opApiKeyScopes(model),
      fallbackComment: model.comment.trim() || null,
      fallbackExpiresAt: expirationDate(model.duration),
      fallbackAuthor: author,
      createdAt: new Date().toISOString(),
    });
  });
  readonly copyError = this._copyError.asReadonly();
  readonly renewing = this._renewKeyId !== null;
  readonly source = computed(() => this._renewableKey());
  readonly sourceName = computed(() => this.source()?.name ?? '');
  readonly renewNotice = computed(() => {
    const key = this.source();
    if (!key || key.status !== API_KEY_STATUS.ACTIVE) {
      return null;
    }
    return activeKeyRenewNotice(key.keyPrefix, formatShortDate(key.expiresAt) ?? '—');
  });
  readonly missingSource = computed(() => {
    if (!this._renewKeyId || this._domain.isLoading()) {
      return false;
    }
    return this._renewableKey() === null;
  });

  constructor() {
    effect(() => {
      const key = this.source();
      if (!key || this._prefilled()) {
        return;
      }
      this._formService.replace(opApiKeyFormFromKey(key));
      this._prefilled.set(true);
    });
  }

  setDuration(duration: OpApiKeyDuration): void {
    this._formService.setDuration(duration);
  }

  cancel(): void {
    this._close();
  }

  submit(): void {
    submit(this.form, {
      action: async () => {
        this._serverError.set(null);
        if (this._domain.activeCount() >= MAX_ACTIVE_OP_API_KEYS) {
          this._serverError.set(ACTIVE_KEY_LIMIT_MESSAGE);
          return;
        }
        const ownerOpId = this._opStore.selectedOpId();
        if (!ownerOpId) {
          this._serverError.set(CREATE_ERROR);
          return;
        }
        const response = await this._domain.create(
          buildOpApiKeyPayload(this._formService.model(), ownerOpId),
        );
        if (response.status !== 'success') {
          this._serverError.set(CREATE_ERROR);
          return;
        }
        const name = response.value.name || this._formService.model().name.trim();
        this._created.set({
          ...response.value,
          name,
        });
        const source = this.source();
        this._list.noticeCreatedKey({
          name,
          renewedFrom:
            source?.status === API_KEY_STATUS.ACTIVE
              ? {
                  prefix: source.keyPrefix,
                  expiresAtLabel: formatShortDate(source.expiresAt) ?? '—',
                }
              : null,
        });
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
      this._copyError.set(null);
    } catch {
      this._copyError.set(
        'La copie automatique a échoué. Sélectionnez la clé et copiez-la manuellement.',
      );
    }
  }

  finish(): void {
    this._close();
  }

  openPartnerDocs(): void {
    this._swagger.openPartnerApiDocs();
  }

  private _close(): void {
    const root = accesDistantsTeamRoot(this._router.url);
    void this._router.navigateByUrl(`${root}/acces-distants`);
  }

  private _renewableKey(): ApiKey | null {
    if (!this._renewKeyId) {
      return null;
    }
    const key = this._domain.keys().find((item) => item.id === this._renewKeyId);
    if (!key || key.status === API_KEY_STATUS.REVOKED) {
      return null;
    }
    return key;
  }
}

function readRenewKeyId(route: ActivatedRoute): string | null {
  let current: ActivatedRoute | null = route;
  while (current) {
    const id = current.snapshot.paramMap.get('cleId');
    if (id) {
      return id;
    }
    current = current.parent;
  }
  return null;
}
