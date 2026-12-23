import { computed, inject, Injectable } from '@angular/core';
import { NavigationService } from '@core/navigation/navigation.service';
import {
  dismissConsentBanner,
  dismissedConsentBannerPdlIds,
} from '@core/session/consent-banner-dismissal';
import { AuthenticationStore } from '@domains/authentication/authentication.store';
import { OpStore } from '@domains/op/op.store';
import { ProposerAdministrateurFacade } from '@features/proposer-administrateur/proposer-administrateur.facade';
import {
  BandeauMailtoIdentity,
  contacterSupportMailto,
  relancerAdminMailto,
} from './bandeau-consentement-mail.utils';
import { BandeauConsentementStore } from './bandeau-consentement.store';

@Injectable()
export class BandeauConsentementFacade {
  private readonly _store = inject(BandeauConsentementStore);
  private readonly _navigation = inject(NavigationService);
  private readonly _authStore = inject(AuthenticationStore);
  private readonly _opStore = inject(OpStore);
  private readonly _proposerAdministrateur = inject(ProposerAdministrateurFacade);

  public readonly variante = this._store.variante;
  public readonly isLoading = this._store.isLoading;

  private readonly _identity = computed((): BandeauMailtoIdentity => {
    const user = this._authStore.user();
    return {
      collectivite: this._opStore.selectedOpData()?.nom || 'ma collectivité',
      prenom: user?.prenom ?? '',
      nom: user?.nom ?? '',
      email: user?.email ?? '',
    };
  });

  public readonly relancerHref = computed(() =>
    relancerAdminMailto(this._store.bandeau()?.adminEmails ?? [], this._identity()),
  );

  public readonly supportHref = computed(() => contacterSupportMailto(this._identity()));

  public activate(): void {
    this._navigation.navigate(['consentements']);
  }

  public proposerAdministrateur(): void {
    void this._proposerAdministrateur.open();
  }

  public isDismissed(pdlId: string | null): boolean {
    if (!pdlId) {
      return false;
    }
    return dismissedConsentBannerPdlIds().has(pdlId);
  }

  public dismiss(pdlId: string): void {
    dismissConsentBanner(pdlId);
  }
}
