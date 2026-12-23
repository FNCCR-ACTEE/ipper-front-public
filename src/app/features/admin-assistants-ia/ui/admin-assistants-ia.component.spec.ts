import { ApplicationRef, provideZonelessChangeDetection, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { render, screen, within } from '@testing-library/angular';
import { Notification } from '@shared/components/notification/notification.component';
import { ApiBaseService } from '@core/services/api-base.service';
import { McpAuthorization } from '@domains/admin/mcp-authorizations/mcp-authorizations.models';
import { McpAuthorizationsStore } from '@domains/admin/mcp-authorizations/mcp-authorizations.store';
import {
  ServerConfig,
  ServerConfigApiService,
} from '@domains/authentication/server-config.api';
import { AuthenticationStore } from '@domains/authentication/authentication.store';
import { AdminAssistantsIaFacade } from '@features/admin-assistants-ia/admin-assistants-ia.facade';
import { AdminAssistantsIaStore } from '@features/admin-assistants-ia/admin-assistants-ia.store';
import { AdminAssistantsIaComponent } from './admin-assistants-ia.component';

const authorizationsUrl = (allUsers = true) =>
  `${ApiBaseService.buildApiUrl('mcp-oauth/authorizations')}?allUsers=${allUsers}`;

const mockAuthorizations: McpAuthorization[] = [
  {
    id: 'auth-1',
    userId: 'user-1',
    userEmail: 'jeanne.dupont@collectivite.fr',
    userName: 'Jeanne Dupont',
    clientId: 'https://claude.ai/oauth/claude-code-client-metadata',
    clientName: 'Claude Code',
    scopes: ['lecture', 'ecriture'],
    status: 'active',
    lastAuthorizedAt: '2026-11-04T09:00:00Z',
    lastUsedAt: '2026-11-04T10:00:00Z',
    revokedAt: null,
    revokedByUserId: null,
    createdAt: '2026-11-04T09:00:00Z',
    updatedAt: '2026-11-04T10:00:00Z',
  },
  {
    id: 'auth-2',
    userId: 'user-2',
    userEmail: 'paul.martin@collectivite.fr',
    userName: null,
    clientId: 'https://claude.ai/oauth/mcp-oauth-client-metadata',
    clientName: 'Claude',
    scopes: ['lecture'],
    status: 'revoked',
    lastAuthorizedAt: '2026-11-03T09:00:00Z',
    lastUsedAt: null,
    revokedAt: '2026-11-03T12:00:00Z',
    revokedByUserId: 'user-1',
    createdAt: '2026-11-03T09:00:00Z',
    updatedAt: '2026-11-03T12:00:00Z',
  },
];

const whenStable = () => TestBed.inject(ApplicationRef).whenStable();

describe('AdminAssistantsIaComponent', () => {
  let httpTesting: HttpTestingController;

  async function renderComponent(
    config: Partial<ServerConfig> = {},
    canManageAll = true,
    authorizationsFail = false,
    authorizations: McpAuthorization[] = mockAuthorizations,
  ): Promise<void> {
    const mockConfig: ServerConfig = {
      authProviderName: 'ProConnect',
      authorizationUrl: '',
      clientId: '',
      scope: 'openid',
      mcpUrl: 'https://dev.ipper.fr/api/mcp',
      mcpConnectorName: 'ipper-develop-oauth',
      ...config,
    };

    await render('<ipper-admin-assistants-ia /><actee-notification />', {
      imports: [AdminAssistantsIaComponent, Notification],
      providers: [
        provideZonelessChangeDetection(),
        provideHttpClient(),
        provideHttpClientTesting(),
        McpAuthorizationsStore,
        AdminAssistantsIaStore,
        AdminAssistantsIaFacade,
        {
          provide: ServerConfigApiService,
          useValue: {
            isLoading: signal(false),
            mcpUrl: signal(mockConfig.mcpUrl),
            mcpConnectorName: signal(mockConfig.mcpConnectorName),
          },
        },
        {
          provide: AuthenticationStore,
          useValue: { hasPermissions: () => canManageAll },
        },
      ],
    });

    httpTesting = TestBed.inject(HttpTestingController);

    // Satisfy the authorizations resource loader (every user, as an admin)
    TestBed.tick();
    const request = httpTesting.expectOne(authorizationsUrl(canManageAll));
    if (authorizationsFail) {
      request.flush(null, { status: 500, statusText: 'Internal Server Error' });
    } else {
      request.flush(authorizations);
    }
    await whenStable();
  }

  it('should display the page heading', async () => {
    // GIVEN the page
    await renderComponent();

    // THEN its heading is shown
    expect(screen.getByRole('heading', { name: 'Assistants IA' })).toBeInTheDocument();
  });

  it('should display the connector URL with its copy button', async () => {
    // GIVEN an environment where the assistants can connect
    await renderComponent();

    // THEN the URL and the Claude Code command are shown
    expect(screen.getByText('https://dev.ipper.fr/api/mcp')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: "Copier l'URL du connecteur" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Copier la commande Claude Code' }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        'claude mcp add --transport http ipper-develop-oauth https://dev.ipper.fr/api/mcp',
      ),
    ).toBeInTheDocument();
  });

  it('should list the connected applications with their user, rights and status', async () => {
    // GIVEN an admin who sees every authorization
    await renderComponent();

    // THEN each row shows the user, the assistant, the rights and the status
    // The instructions name the assistants too: look inside the table only
    // actee-data-table carries the table role on its host and on its inner table
    const table = within(screen.getAllByRole('table')[0]);
    expect(table.getByText('Jeanne Dupont')).toBeInTheDocument();
    expect(table.getByText('paul.martin@collectivite.fr')).toBeInTheDocument();
    expect(table.getByText('Claude Code')).toBeInTheDocument();
    expect(table.getByText('Claude')).toBeInTheDocument();
    expect(table.getByText('Écriture')).toBeInTheDocument();
    expect(table.getAllByText('Lecture').length).toBe(2);
    expect(table.getByText('Active')).toBeInTheDocument();
    expect(table.getByText('Révoquée')).toBeInTheDocument();
  });

  it('should show the user column to the admins only', async () => {
    // GIVEN a user who only sees their own authorizations
    await renderComponent({}, false);

    // THEN the table has no user column
    expect(
      screen.queryByRole('columnheader', { name: 'Utilisateur' }),
    ).not.toBeInTheDocument();
    expect(screen.getByText('Mes applications connectées')).toBeInTheDocument();
  });

  it('should offer to revoke the active authorizations only', async () => {
    // GIVEN one active and one revoked authorization
    await renderComponent();

    // THEN only the active one can be revoked
    const revokeButtons = screen.getAllByRole('button', { name: /Révoquer l'accès de/i });
    expect(revokeButtons.length).toBe(1);
    expect(revokeButtons[0]).toHaveAccessibleName("Révoquer l'accès de Claude Code");
  });

  it('should report a failed load instead of an empty list', async () => {
    // GIVEN a backend that fails to list the authorizations
    await renderComponent({}, true, true);

    // THEN an alert is shown, not the empty state
    expect(
      screen.getByText('Impossible de charger les applications connectées.'),
    ).toBeInTheDocument();
    expect(screen.queryByText('Aucune application connectée.')).not.toBeInTheDocument();
  });

  it('should explain how to connect an assistant when none is connected', async () => {
    // GIVEN no connected application on the platform
    await renderComponent({}, true, false, []);

    // THEN the empty state tells how to connect one, instead of the table
    expect(screen.getByRole('status')).toHaveTextContent('Aucune application connectée.');
    expect(
      screen.getByText("Copiez l'URL ci-dessus dans votre assistant pour le connecter."),
    ).toBeInTheDocument();
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
  });

  it('should explain when the assistants cannot connect', async () => {
    // GIVEN an environment without the OAuth connection
    await render('<ipper-admin-assistants-ia />', {
      imports: [AdminAssistantsIaComponent],
      providers: [
        provideZonelessChangeDetection(),
        provideHttpClient(),
        provideHttpClientTesting(),
        McpAuthorizationsStore,
        AdminAssistantsIaStore,
        AdminAssistantsIaFacade,
        {
          provide: ServerConfigApiService,
          useValue: {
            isLoading: signal(false),
            mcpUrl: signal(null),
            mcpConnectorName: signal(null),
          },
        },
        { provide: AuthenticationStore, useValue: { hasPermissions: () => true } },
      ],
    });
    TestBed.tick();
    TestBed.inject(HttpTestingController).expectOne(authorizationsUrl()).flush([]);
    await whenStable();

    // THEN the page says so instead of the connector URL
    expect(
      screen.getByText(/n'est pas activée sur cet environnement/),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: "Copier l'URL du connecteur" }),
    ).not.toBeInTheDocument();
  });
});
