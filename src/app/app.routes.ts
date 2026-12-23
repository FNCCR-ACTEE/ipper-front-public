import { inject } from '@angular/core';
import { Routes } from '@angular/router';
import { PageLayoutComponent } from '@shared/components/page-layout/page-layout.component';
import { trackAbandonGuard } from '@core/analytics/track-abandon';
import { noAccessGuard } from '@core/navigation/guards/no-access.guard';
import {
  welcomeTutorialGuard,
  welcomeTutorialRedirectGuard,
} from '@core/navigation/guards/welcome-tutorial.guard';
import { singleOpRedirectGuard } from '@core/navigation/guards/single-op-redirect.guard';
import { authGuard } from './core/navigation/guards/auth.guard';

import { opAdminGuard } from './core/navigation/guards/op-admin.guard';
import { opPermissionGuard } from './core/navigation/guards/op-permission.guard';
import { opSelectedGuard } from './core/navigation/guards/op-selected.guard';
import { declarationPerimetreGuard } from './core/navigation/guards/declaration-perimetre.guard';
import { magicLinkTokenGuard } from './core/navigation/guards/magic-link-token.guard';
import { mcpLoginErrorGuard } from './core/navigation/guards/mcp-login-error.guard';
import { organismeExcluGuard } from './core/navigation/guards/organisme-exclu.guard';
import { DECLARATIONS_PERIMETRE_TABS } from './features/declarations-perimetre/declarations-perimetre.model';
import { DeclarationsPerimetreTabsStore } from './features/declarations-perimetre/declarations-perimetre-tabs.store';
import { AccesDistantsFacade } from './features/acces-distants/acces-distants.facade';
import { AccesDistantsListStore } from './features/acces-distants/acces-distants.store';
import { CLES_API_TABS } from './features/cles-api/cles-api.model';
import { ClesApiTabsStore } from './features/cles-api/cles-api-tabs.store';
import { DEMANDES_AJOUTS_TABS } from './features/demandes-ajouts/demandes-ajouts.model';
import { DemandesAjoutsTabsStore } from './features/demandes-ajouts/demandes-ajouts-tabs.store';
import { MON_ESPACE_TABS } from './features/mon-espace/mon-espace.model';
import { IpperRoutes } from './core/navigation/navigation.service';
import {
  PERMISSION_ACTION,
  PERMISSION_MODULE,
} from './domains/authentication/authentication.models';

import { leaveEditModeGuard } from './features/site-table/edit/site-table-edit.guard';
import { MainComponent } from './views/main/main.component';

export const routes: Routes = [
  // --- Routes publiques (accessibles sans authentification) ---
  {
    path: 'login',
    loadComponent: () => import('./pages/login/login.page').then((m) => m.LoginPage),
    canActivate: [mcpLoginErrorGuard],
    title: 'IPPER - Login',
  },
  {
    path: 'logout',
    redirectTo: 'login',
    pathMatch: 'full',
  },
  {
    path: 'authorize',
    loadComponent: () =>
      import('./pages/authorize/authorize.page').then((m) => m.AuthorizePage),
  },
  {
    path: 'organisme-non-reconnu',
    canActivate: [organismeExcluGuard],
    loadComponent: () =>
      import('./pages/organisme-non-reconnu/organisme-non-reconnu.page').then(
        (m) => m.OrganismeNonReconnuPage,
      ),
    title: 'IPPER - Organisme non reconnu',
  },
  {
    path: 'magic-link',
    canActivate: [magicLinkTokenGuard],
    loadComponent: () =>
      import('./pages/magic-link/magic-link.page').then((m) => m.MagicLinkPage),
  },
  {
    path: 'forbidden',
    loadComponent: () =>
      import('./views/forbidden/forbidden.component').then((m) => m.ForbiddenComponent),
    title: 'Ipper - Accès refusé',
  },
  {
    path: 'politique-cookies',
    loadComponent: () =>
      import('./pages/cookie-policy/cookie-policy.page').then((m) => m.CookiePolicyPage),
    title: 'IPPER - Politique de cookies',
  },
  {
    path: 'legal',
    loadComponent: () => import('./pages/legal/legal.page').then((m) => m.LegalPage),
    children: [
      {
        path: 'mentions-legales',
        loadComponent: () =>
          import('./pages/legal/children/mentions-legales/mentions-legales.page').then(
            (m) => m.MentionsLegalesPage,
          ),
        title: 'IPPER - Mentions légales',
      },
      {
        path: 'politique-de-confidentialite',
        loadComponent: () =>
          import('./pages/legal/children/politique-confidentialite/politique-confidentialite.page').then(
            (m) => m.PolitiqueConfidentialitePage,
          ),
        title: 'IPPER - Politique de confidentialité',
      },
      {
        path: 'cgu',
        loadComponent: () =>
          import('./pages/legal/children/cgu/cgu.page').then((m) => m.CguPage),
        title: "IPPER - Conditions générales d'utilisation",
      },
      {
        path: 'cookies',
        loadComponent: () =>
          import('./pages/legal/children/cookies/cookies.page').then(
            (m) => m.CookiesPage,
          ),
        title: 'IPPER - Cookies',
      },
      {
        path: 'accessibilite',
        loadComponent: () =>
          import('./pages/legal/children/accessibilite/accessibilite.page').then(
            (m) => m.AccessibilitePage,
          ),
        title: 'IPPER - Accessibilite',
      },
    ],
  },

  // --- Routes authentifiées (protégées par authGuard) ---
  {
    path: '',
    canActivate: [authGuard],
    children: [
      {
        path: 'premiere-connexion',
        loadComponent: () =>
          import('./pages/first-connection/first-connection.page').then(
            (m) => m.FirstConnectionPage,
          ),
      },
      {
        path: 'no-access',
        loadComponent: () =>
          import('./pages/no-access/no-access.page').then((m) => m.NoAccessPage),
        title: 'IPPER - Aucun accès',
      },
      {
        path: 'organismes-publics',
        title: 'IPPER - Organismes publics',
        canActivate: [singleOpRedirectGuard],
        loadComponent: () =>
          import('./pages/organismes-publics/organismes-publics.page').then(
            (m) => m.OrganismesPublicsPage,
          ),
      },
      {
        path: 'app',
        component: MainComponent,
        canActivate: [noAccessGuard, opSelectedGuard],
        children: [
          {
            path: '',
            component: PageLayoutComponent,
            children: [
              {
                path: ':id/accueil',
                canActivate: [welcomeTutorialRedirectGuard],
                loadComponent: () =>
                  import('./pages/dashboard/dashboard.page').then((m) => m.DashboardPage),
                title: 'IPPER - Accueil',
                data: { footer: { minimized: false, sticky: false } },
              },
              {
                path: ':id/pdl',
                canActivate: [opPermissionGuard(PERMISSION_MODULE.ENERGIES_PDL, 'read')],
                loadComponent: () =>
                  import('./pages/pdl-list/pdl-list.page').then((m) => m.PdlListPage),
                title: 'IPPER - Points de livraisons',
                data: { footer: { minimized: true, sticky: true } },
                children: [
                  {
                    path: ':pdlId',
                    canActivate: [
                      opPermissionGuard(
                        PERMISSION_MODULE.ENERGIES_PDL,
                        PERMISSION_ACTION.READ,
                      ),
                    ],
                    data: { drawerTitle: 'Détails du PDL' },
                    loadComponent: () =>
                      import('./shared/components/drawer-layout/drawer-layout.component').then(
                        (m) => m.DrawerLayoutComponent,
                      ),
                    children: [
                      {
                        path: '',
                        loadComponent: () =>
                          import('./pages/pdl-details/pdl-details.page').then(
                            (m) => m.PdlDetailsPage,
                          ),
                        children: [
                          {
                            path: 'identite',
                            loadComponent: () =>
                              import('./features/identite-pdl/ui/identite-pdl.component').then(
                                (m) => m.IdentitePdlComponent,
                              ),
                          },
                          {
                            path: 'consommations',
                            loadComponent: () =>
                              import('./features/consommation-pdl/ui/consommation-pdl.component').then(
                                (m) => m.ConsommationPdlComponent,
                              ),
                          },
                        ],
                      },
                      {
                        path: '',
                        outlet: 'tabs',
                        loadComponent: () =>
                          import('./pages/pdl-details/nav/pdls-tabs.component').then(
                            (m) => m.PdlsTabsComponent,
                          ),
                      },
                    ],
                  },
                ],
              },
              {
                path: ':id/vehicules',
                canActivate: [
                  opPermissionGuard(PERMISSION_MODULE.FLOTTE_VEHICULES, 'read'),
                ],
                loadComponent: () =>
                  import('./pages/vehicules/vehicules.page').then((m) => m.VehiculesPage),
                title: 'IPPER - Véhicules',
                data: { footer: { minimized: true, sticky: false } },
              },
              {
                path: ':id/eclairage-public',
                canActivate: [
                  opPermissionGuard(PERMISSION_MODULE.ECLAIRAGE_PUBLIC, 'read'),
                ],
                loadComponent: () =>
                  import('./pages/eclairage-public/eclairage-public.page').then(
                    (m) => m.EclairagePublicPage,
                  ),
                title: 'IPPER - Eclairage public',
                data: { footer: { minimized: true, sticky: false } },
              },

              {
                path: ':id/sites',
                loadComponent: () =>
                  import('./pages/sites/sites.page').then((m) => m.SitesPage),
                title: 'IPPER - Sites',
                data: { footer: { minimized: true, sticky: true } },
                children: [
                  {
                    path: 'carte',
                    loadComponent: () =>
                      import('./features/sites-map-wrapper/ui/sites-map-wrapper.component').then(
                        (m) => m.SitesMapWrapperComponent,
                      ),
                  },
                  {
                    path: '',
                    loadComponent: () =>
                      import('./features/sites-wrapper/ui/sites-wrapper.component').then(
                        (m) => m.SitesWrapperComponent,
                      ),
                    canDeactivate: [leaveEditModeGuard],
                    children: [
                      {
                        path: ':siteId',
                        canActivate: [
                          opPermissionGuard(
                            PERMISSION_MODULE.SITES_BATIMENTS,
                            PERMISSION_ACTION.READ,
                          ),
                        ],
                        data: { drawerTitle: 'Détails du site' },
                        loadComponent: () =>
                          import('./shared/components/drawer-layout/drawer-layout.component').then(
                            (m) => m.DrawerLayoutComponent,
                          ),
                        children: [
                          {
                            path: '',
                            loadComponent: () =>
                              import('./pages/site-details/site-details.page').then(
                                (m) => m.SiteDetailsPage,
                              ),
                            children: [
                              {
                                path: 'identite',
                                loadComponent: () =>
                                  import('./features/identite-site/ui/identite-site.component').then(
                                    (m) => m.IdentiteSiteComponent,
                                  ),
                              },
                              {
                                path: 'batiment/:batimentId',
                                loadComponent: () =>
                                  import('./features/identite-batiment/ui/identite-batiment.component').then(
                                    (m) => m.IdentiteBatimentComponent,
                                  ),
                              },
                              {
                                path: 'consommation',
                                canActivate: [
                                  opPermissionGuard(
                                    PERMISSION_MODULE.ENERGIES_PDL,
                                    PERMISSION_ACTION.READ,
                                  ),
                                ],
                                loadComponent: () =>
                                  import('./features/consommation-site/ui/consommation-site.component').then(
                                    (m) => m.ConsommationSiteComponent,
                                  ),
                              },
                              {
                                path: 'historique',
                                loadComponent: () =>
                                  import('./pages/site-history/site-history.page').then(
                                    (m) => m.SiteHistoryPage,
                                  ),
                              },
                            ],
                          },

                          {
                            path: '',
                            outlet: 'tabs',
                            loadComponent: () =>
                              import('./pages/site-details/nav/site-tabs.component').then(
                                (m) => m.SiteTabsComponent,
                              ),
                          },
                        ],
                      },
                    ],
                  },
                ],
              },
              {
                path: ':id/gestion-equipe',
                canActivate: [
                  opPermissionGuard(
                    PERMISSION_MODULE.GESTION_EQUIPE,
                    PERMISSION_ACTION.READ,
                  ),
                ],
                loadComponent: () =>
                  import('./pages/team-management/team-management.page').then(
                    (m) => m.TeamManagementPage,
                  ),
                title: 'IPPER - Équipe & accès distants',
                providers: [AccesDistantsListStore, AccesDistantsFacade],
                children: [
                  {
                    path: 'acces-distants',
                    canActivate: [opAdminGuard],
                    children: [
                      {
                        path: '',
                        pathMatch: 'full',
                        children: [],
                      },
                      {
                        path: 'nouvelle',
                        data: {
                          drawerTitle: 'Nouvelle clé d’accès',
                          showApiDocs: true,
                          apiDocs: 'partner',
                        },
                        loadComponent: () =>
                          import('./shared/components/drawer-layout/drawer-layout.component').then(
                            (m) => m.DrawerLayoutComponent,
                          ),
                        children: [
                          {
                            path: '',
                            loadComponent: () =>
                              import('./features/acces-distants/ui/acces-distants-creation/acces-distants-creation.component').then(
                                (m) => m.AccesDistantsCreationComponent,
                              ),
                          },
                        ],
                      },
                      {
                        path: ':cleId/renouveler',
                        data: {
                          drawerTitle: 'Renouveler une clé',
                          showApiDocs: true,
                          apiDocs: 'partner',
                        },
                        loadComponent: () =>
                          import('./shared/components/drawer-layout/drawer-layout.component').then(
                            (m) => m.DrawerLayoutComponent,
                          ),
                        children: [
                          {
                            path: '',
                            loadComponent: () =>
                              import('./features/acces-distants/ui/acces-distants-creation/acces-distants-creation.component').then(
                                (m) => m.AccesDistantsCreationComponent,
                              ),
                          },
                        ],
                      },
                      {
                        path: ':cleId',
                        data: {
                          drawerTitle: 'Détails de la clé',
                          showApiDocs: true,
                          apiDocs: 'partner',
                        },
                        loadComponent: () =>
                          import('./shared/components/drawer-layout/drawer-layout.component').then(
                            (m) => m.DrawerLayoutComponent,
                          ),
                        children: [
                          {
                            path: '',
                            loadComponent: () =>
                              import('./features/acces-distants/ui/acces-distants-detail/acces-distants-detail.component').then(
                                (m) => m.AccesDistantsDetailComponent,
                              ),
                          },
                        ],
                      },
                    ],
                  },
                  {
                    path: ':userId',
                    data: { drawerTitle: 'Détails du membre' },
                    loadComponent: () =>
                      import('./shared/components/drawer-layout/drawer-layout.component').then(
                        (m) => m.DrawerLayoutComponent,
                      ),
                    children: [
                      {
                        path: '',
                        loadComponent: () =>
                          import('./pages/team-management-user/team-management-user.page').then(
                            (m) => m.TeamManagementUserPage,
                          ),
                      },
                    ],
                  },
                ],
                data: { footer: { minimized: true, sticky: false } },
              },
              {
                path: `:id/${IpperRoutes.MON_ESPACE}`,
                loadComponent: () =>
                  import('./pages/mon-espace/mon-espace.page').then(
                    (m) => m.MonEspacePage,
                  ),
                data: { footer: { minimized: true, sticky: false } },
                children: [
                  {
                    path: MON_ESPACE_TABS.PROFIL,
                    loadComponent: () =>
                      import('./pages/mon-espace/children/mon-profil/mon-profil.page').then(
                        (m) => m.MonProfilPage,
                      ),
                    title: 'IPPER - Mon profil',
                  },
                  {
                    path: MON_ESPACE_TABS.ORGANISME,
                    loadComponent: () =>
                      import('./pages/mon-espace/children/mon-organisme/mon-organisme.page').then(
                        (m) => m.MonOrganismePage,
                      ),
                    title: 'IPPER - Mon organisme',
                  },
                  {
                    path: '',
                    pathMatch: 'full',
                    redirectTo: MON_ESPACE_TABS.PROFIL,
                  },
                ],
              },
            ],
          },
          {
            path: ':id/bienvenue',
            canActivate: [welcomeTutorialGuard],
            loadComponent: () =>
              import('./pages/welcome-tutorial/welcome-tutorial.page').then(
                (m) => m.WelcomeTutorialPage,
              ),
            title: 'IPPER - Par où commencer ?',
          },
          {
            path: ':id/configuration-perimetre',
            canActivate: [declarationPerimetreGuard],
            loadComponent: () =>
              import('./pages/configuration-perimetre/configuration-perimetre.page').then(
                (m) => m.ConfigurationPerimetrePage,
              ),
            title: 'IPPER - Configuration du périmètre',
          },
          {
            path: ':id/creation-site',
            canActivate: [
              opPermissionGuard(
                PERMISSION_MODULE.SITES_BATIMENTS,
                PERMISSION_ACTION.WRITE,
              ),
            ],
            loadComponent: () =>
              import('./pages/creation-site/creation-site.page').then(
                (m) => m.CreationSitePage,
              ),
            canDeactivate: [
              trackAbandonGuard('site_creation_abandoned', 'sitesBatiments'),
            ],
            title: "IPPER - Création d'un site",
          },
          {
            path: ':id/localiser-sites',
            canActivate: [
              opPermissionGuard(
                PERMISSION_MODULE.SITES_BATIMENTS,
                PERMISSION_ACTION.WRITE,
              ),
            ],
            loadComponent: () =>
              import('./pages/localiser-site/localiser-site.page').then(
                (m) => m.LocaliserSitePage,
              ),
            canDeactivate: [
              trackAbandonGuard('site_localised_abandoned', 'sitesBatiments'),
            ],
            title: 'IPPER - Localiser un site',
            data: { footer: { minimized: true, sticky: false } },
          },
          {
            path: ':id/sites/:siteId/delete-site',
            canActivate: [
              opPermissionGuard(
                PERMISSION_MODULE.SITES_BATIMENTS,
                PERMISSION_ACTION.WRITE,
              ),
            ],
            loadComponent: () =>
              import('./pages/delete-site/delete-site.page').then(
                (m) => m.DeleteSitePage,
              ),
            title: "IPPER - Suppression d'un site",
          },
          {
            path: ':id/sites/:siteId/configurer-batiments',
            canActivate: [
              opPermissionGuard(
                PERMISSION_MODULE.SITES_BATIMENTS,
                PERMISSION_ACTION.WRITE,
              ),
            ],
            loadComponent: () =>
              import('./pages/configurer-batiment/configurer-batiment.page').then(
                (m) => m.ConfigurerBatimentPage,
              ),
            title: 'IPPER - Configurer les bâtiments',
          },
          {
            path: ':id/sites/:siteId/configurer-parcelles',
            canActivate: [
              opPermissionGuard(
                PERMISSION_MODULE.SITES_BATIMENTS,
                PERMISSION_ACTION.WRITE,
              ),
            ],
            loadComponent: () =>
              import('./pages/configurer-parcelles/configurer-parcelles.page').then(
                (m) => m.ConfigurerParcellesPage,
              ),
            title: 'IPPER - Configurer les parcelles',
          },
          {
            path: ':id/creation-pdl',
            canActivate: [opPermissionGuard(PERMISSION_MODULE.ENERGIES_PDL, 'write')],
            loadComponent: () =>
              import('./pages/creation-pdl/creation-pdl.page').then(
                (m) => m.CreationPdlPage,
              ),
            canDeactivate: [trackAbandonGuard('pdl_creation_abandoned', 'energiesPdl')],
            title: "IPPER - Création d'un point de livraison",
          },
          {
            path: ':id/pdl/:pdlId/edit-repartition',
            canActivate: [
              opPermissionGuard(PERMISSION_MODULE.ENERGIES_PDL, PERMISSION_ACTION.WRITE),
            ],
            loadComponent: () =>
              import('./pages/edit-pdl-repartition/edit-pdl-repartition.page').then(
                (m) => m.EditPdlRepartitionPage,
              ),
            title: 'IPPER - Modification de la répartition',
          },
          {
            path: ':id/pdl/:pdlId/edit-armoire',
            canActivate: [
              opPermissionGuard(PERMISSION_MODULE.ENERGIES_PDL, PERMISSION_ACTION.WRITE),
            ],
            loadComponent: () =>
              import('./pages/edit-pdl-armoire/edit-pdl-armoire.page').then(
                (m) => m.EditPdlArmoirePage,
              ),
            title: 'IPPER - Modification du rattachement',
          },
          {
            path: ':id/pdl/:pdlId/delete-pdl',
            canActivate: [
              opPermissionGuard(PERMISSION_MODULE.ENERGIES_PDL, PERMISSION_ACTION.WRITE),
            ],
            loadComponent: () =>
              import('./pages/delete-pdl/delete-pdl.page').then((m) => m.DeletePdlPage),
            title: "IPPER - Suppression d'un point de livraison",
          },
          {
            path: ':id/consentements',
            canActivate: [
              opPermissionGuard(
                PERMISSION_MODULE.GESTION_MANDATS,
                PERMISSION_ACTION.READ,
              ),
            ],
            loadComponent: () =>
              import('./pages/consentements/consentements.page').then(
                (m) => m.ConsentementsPage,
              ),
            title: 'IPPER - Consentements',
            children: [
              {
                path: 'points-de-livraison',
                canActivate: [
                  opPermissionGuard(
                    PERMISSION_MODULE.ENERGIES_PDL,
                    PERMISSION_ACTION.READ,
                  ),
                ],
                data: {
                  drawerTitle: 'Liste des compteurs communicants rattachés au compte',
                },
                loadComponent: () =>
                  import('./shared/components/drawer-layout/drawer-layout.component').then(
                    (m) => m.DrawerLayoutComponent,
                  ),
                children: [
                  {
                    path: '',
                    loadComponent: () =>
                      import('./pages/consentements-pdl/consentements-pdl.page').then(
                        (m) => m.ConsentementsPdlPage,
                      ),
                  },
                ],
              },
            ],
          },
        ],
      },
      {
        path: 'admin',
        loadComponent: () =>
          import('./pages/admin/admin.component').then((m) => m.AdminComponent),
        title: 'Ipper - Admin',
        canActivate: [
          opPermissionGuard(PERMISSION_MODULE.ADMINISTRATION, PERMISSION_ACTION.READ),
        ],
        children: [
          {
            path: 'utilisateurs',
            loadComponent: () =>
              import('./pages/admin-users/admin-users.page').then(
                (m) => m.AdminUsersPage,
              ),
            children: [
              {
                path: ':userId',
                data: { drawerTitle: 'Détails du membre' },
                loadComponent: () =>
                  import('./shared/components/drawer-layout/drawer-layout.component').then(
                    (m) => m.DrawerLayoutComponent,
                  ),
                children: [
                  {
                    path: '',
                    loadComponent: () =>
                      import('./pages/admin-user-details/admin-user-details.page').then(
                        (m) => m.AdminUserDetailsPage,
                      ),
                  },
                ],
              },
            ],
          },
          {
            path: 'demandes-ajouts',
            loadComponent: () =>
              import('./pages/admin-demandes-ajouts/admin-demandes-ajouts.page').then(
                (m) => m.AdminDemandesAjoutsPage,
              ),
            title: "IPPER - Demandes d'ajouts",
            children: [
              {
                path: DEMANDES_AJOUTS_TABS.PRIVES,
                loadComponent: () =>
                  import('./features/demandes-ajouts/ui/demandes-ajouts-prives/demandes-ajouts-prives.component').then(
                    (m) => m.DemandesAjoutsPrivesComponent,
                  ),
                children: [
                  {
                    path: ':userId',
                    title: 'IPPER - Demande de rattachement d’un organisme privé',
                    data: { drawerTitle: 'Demande de rattachement d’un organisme privé' },
                    loadComponent: () =>
                      import('./shared/components/drawer-layout/drawer-layout.component').then(
                        (m) => m.DrawerLayoutComponent,
                      ),
                    children: [
                      {
                        path: '',
                        loadComponent: () =>
                          import('./pages/admin-demande-acces-detail/admin-demande-acces-detail.page').then(
                            (m) => m.AdminDemandeAccesDetailPage,
                          ),
                      },
                    ],
                  },
                ],
              },
              {
                path: DEMANDES_AJOUTS_TABS.PUBLICS,
                loadComponent: () =>
                  import('./features/demandes-ajouts/ui/demandes-ajouts-publics/demandes-ajouts-publics.component').then(
                    (m) => m.DemandesAjoutsPublicsComponent,
                  ),
              },
              {
                path: '',
                pathMatch: 'full',
                redirectTo: () => inject(DemandesAjoutsTabsStore).lastTab(),
              },
            ],
          },
          {
            path: 'audits',
            loadComponent: () =>
              import('./pages/admin-audits/admin-audits.page').then((m) => m.AuditsPage),
            title: 'IPPER - Audits',
          },
          {
            path: 'taches',
            loadComponent: () =>
              import('./pages/admin-tasks/admin-tasks.page').then(
                (m) => m.AdminTasksPage,
              ),
            title: 'IPPER - Tâches administratives',
          },
          {
            path: 'cles-api',
            loadComponent: () =>
              import('./pages/admin-cles-api/admin-cles-api.page').then(
                (m) => m.AdminClesApiPage,
              ),
            title: 'IPPER - Clés API',
            children: [
              {
                path: CLES_API_TABS.INTERNES,
                loadComponent: () =>
                  import('./features/cles-api/ui/cles-api-internes/cles-api-internes.component').then(
                    (m) => m.ClesApiInternesComponent,
                  ),
                children: [
                  {
                    path: 'nouvelle',
                    title: 'IPPER - Nouvelle clé API interne',
                    data: {
                      drawerTitle: 'Nouvelle clé API interne',
                      showApiDocs: true,
                      apiKeyFormMode: 'create',
                    },
                    loadComponent: () =>
                      import('./shared/components/drawer-layout/drawer-layout.component').then(
                        (m) => m.DrawerLayoutComponent,
                      ),
                    children: [
                      {
                        path: '',
                        loadComponent: () =>
                          import('./features/cles-api/ui/cles-api-creation/cles-api-creation.component').then(
                            (m) => m.ClesApiCreationComponent,
                          ),
                      },
                    ],
                  },
                  {
                    path: 'modifier',
                    title: 'IPPER - Modifier une clé API interne',
                    data: {
                      drawerTitle: 'Modifier une clé interne',
                      showApiDocs: true,
                      apiKeyFormMode: 'edit',
                    },
                    loadComponent: () =>
                      import('./shared/components/drawer-layout/drawer-layout.component').then(
                        (m) => m.DrawerLayoutComponent,
                      ),
                    children: [
                      {
                        path: '',
                        loadComponent: () =>
                          import('./features/cles-api/ui/cles-api-creation/cles-api-creation.component').then(
                            (m) => m.ClesApiCreationComponent,
                          ),
                      },
                    ],
                  },
                  {
                    path: 'renouveler',
                    title: 'IPPER - Renouveler une clé API interne',
                    data: {
                      drawerTitle: 'Renouveler une clé interne',
                      showApiDocs: true,
                      apiKeyFormMode: 'renew',
                    },
                    loadComponent: () =>
                      import('./shared/components/drawer-layout/drawer-layout.component').then(
                        (m) => m.DrawerLayoutComponent,
                      ),
                    children: [
                      {
                        path: '',
                        loadComponent: () =>
                          import('./features/cles-api/ui/cles-api-creation/cles-api-creation.component').then(
                            (m) => m.ClesApiCreationComponent,
                          ),
                      },
                    ],
                  },
                ],
              },
              {
                path: CLES_API_TABS.COLLECTIVITES,
                loadComponent: () =>
                  import('./features/cles-api/ui/cles-api-collectivites/cles-api-collectivites.component').then(
                    (m) => m.ClesApiCollectivitesComponent,
                  ),
              },
              {
                path: '',
                pathMatch: 'full',
                redirectTo: () => inject(ClesApiTabsStore).lastTab(),
              },
            ],
          },
          {
            path: 'feature-flags',
            loadComponent: () =>
              import('./pages/admin-feature-flags/admin-feature-flags.page').then(
                (m) => m.AdminFeatureFlagsPage,
              ),
            title: 'IPPER - Feature flags',
          },
          {
            path: 'assistants-ia',
            loadComponent: () =>
              import('./pages/admin-assistants-ia/admin-assistants-ia.page').then(
                (m) => m.AdminAssistantsIaPage,
              ),
            title: 'IPPER - Assistants IA',
          },
          {
            path: 'declarations-perimetre',
            loadComponent: () =>
              import('./pages/admin-declarations-perimetre/admin-declarations-perimetre.page').then(
                (m) => m.AdminDeclarationsPerimetrePage,
              ),
            title: 'IPPER - Déclarations de périmètre',
            children: [
              {
                path: DECLARATIONS_PERIMETRE_TABS.VERIFICATIONS,
                loadComponent: () =>
                  import('./features/verifications-perimetre/ui/verifications-perimetre/verifications-perimetre.component').then(
                    (m) => m.VerificationsPerimetreComponent,
                  ),
                children: [
                  {
                    path: ':declarationId',
                    title: 'IPPER - Demande de vérification de périmètre',
                    data: { drawerTitle: 'Demande de vérification de périmètre' },
                    loadComponent: () =>
                      import('./shared/components/drawer-layout/drawer-layout.component').then(
                        (m) => m.DrawerLayoutComponent,
                      ),
                    children: [
                      {
                        path: '',
                        loadComponent: () =>
                          import('./pages/admin-verification-perimetre-detail/admin-verification-perimetre-detail.page').then(
                            (m) => m.AdminVerificationPerimetreDetailPage,
                          ),
                      },
                    ],
                  },
                ],
              },
              {
                path: DECLARATIONS_PERIMETRE_TABS.IMPORT,
                loadComponent: () =>
                  import('./features/admin-import-hors-plateforme/ui/admin-import-hors-plateforme.component').then(
                    (m) => m.AdminImportHorsPlateformeComponent,
                  ),
                title: 'IPPER - Import hors plateforme',
                canActivate: [
                  opPermissionGuard(
                    PERMISSION_MODULE.ADMINISTRATION,
                    PERMISSION_ACTION.WRITE,
                  ),
                ],
              },
              {
                path: '',
                pathMatch: 'full',
                redirectTo: () => inject(DeclarationsPerimetreTabsStore).lastTab(),
              },
            ],
          },
          // Compatibilité : lien des emails CSM (/admin/verifications-perimetre/{id})
          // et ancienne URL de l'import hors plateforme.
          {
            path: 'verifications-perimetre/:declarationId',
            redirectTo: `declarations-perimetre/${DECLARATIONS_PERIMETRE_TABS.VERIFICATIONS}/:declarationId`,
          },
          {
            path: 'verifications-perimetre',
            redirectTo: `declarations-perimetre/${DECLARATIONS_PERIMETRE_TABS.VERIFICATIONS}`,
          },
          {
            path: 'import-hors-plateforme',
            redirectTo: `declarations-perimetre/${DECLARATIONS_PERIMETRE_TABS.IMPORT}`,
          },
          { path: '', redirectTo: 'utilisateurs', pathMatch: 'prefix' },
        ],
      },
      {
        path: '**',
        redirectTo: 'app',
      },
    ],
  },
];
