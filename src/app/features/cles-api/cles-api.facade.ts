import { computed, DestroyRef, inject, Injectable, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs';
import { ClesApiStore } from '@domains/admin/cles-api/cles-api.store';
import { AdminRoutes } from '@features/admin-sidebar/admin-sidebar.facade';
import { injectModal } from '@shared/components/modal/modal.service';
import { NotificationService } from '@shared/components/notification/notification.service';
import { ApiKeyRow, ClesApiTab, CLES_API_TABS } from './cles-api.model';
import { ClesApiTabsStore } from './cles-api-tabs.store';
import { RevokeApiKeyModalComponent } from './ui/revoke-api-key-modal/revoke-api-key-modal.component';

@Injectable()
export class ClesApiFacade {
  private readonly _tabsStore = inject(ClesApiTabsStore);
  private readonly _store = inject(ClesApiStore);
  private readonly _router = inject(Router);
  private readonly _destroyRef = inject(DestroyRef);
  private readonly _modal = injectModal();
  private readonly _notification = inject(NotificationService);
  private readonly _currentUrl = signal(this._router.url);

  public readonly activeTab = computed(() => this._tabFromUrl(this._currentUrl()));
  public readonly showCreateButton = computed(
    () => this.activeTab() === CLES_API_TABS.INTERNES,
  );

  constructor() {
    this._router.events
      .pipe(
        filter((event): event is NavigationEnd => event instanceof NavigationEnd),
        takeUntilDestroyed(this._destroyRef),
      )
      .subscribe((event) => this._currentUrl.set(event.urlAfterRedirects));
  }

  public goTo(tab: ClesApiTab): void {
    if (tab === this.activeTab()) {
      return;
    }
    this._tabsStore.setLastTab(tab);
    void this._router.navigate(['/admin', AdminRoutes.CLES_API, tab]);
  }

  public rememberTab(tab: ClesApiTab): void {
    this._tabsStore.setLastTab(tab);
  }

  public createKey(): void {
    void this._router.navigate([
      '/admin',
      AdminRoutes.CLES_API,
      CLES_API_TABS.INTERNES,
      'nouvelle',
    ]);
  }

  public editKey(key: ApiKeyRow): void {
    this._openKey(key.id, 'modifier');
  }

  public renewKey(key: ApiKeyRow): void {
    this._openKey(key.id, 'renouveler');
  }

  public async revokeKey(key: ApiKeyRow, organisme?: string): Promise<void> {
    const confirmed = await this._modal.open<boolean>({
      type: 'open',
      component: RevokeApiKeyModalComponent,
      title: "Révoquer l'accès à cette clé ?",
      data: { name: key.name, organisme },
    });
    if (!confirmed) {
      return;
    }

    const result = await this._store.revoke(key.id);
    if (result.status === 'success') {
      this._notification.success({
        label: 'Accès révoqué avec succès.',
        description: `L'accès à la clé ${key.name} a bien été révoqué.`,
      });
      return;
    }
    if (result.status === 'error') {
      this._notification.error({
        description: "Impossible de révoquer l'accès à cette clé.",
      });
    }
  }

  private _openKey(id: string, action: 'modifier' | 'renouveler'): void {
    void this._router.navigate(
      ['/admin', AdminRoutes.CLES_API, CLES_API_TABS.INTERNES, action],
      { queryParams: { cle: id } },
    );
  }

  private _tabFromUrl(url: string): ClesApiTab {
    if (url.includes(CLES_API_TABS.COLLECTIVITES)) {
      return CLES_API_TABS.COLLECTIVITES;
    }
    if (url.includes(CLES_API_TABS.INTERNES)) {
      return CLES_API_TABS.INTERNES;
    }
    return this._tabsStore.lastTab();
  }
}
