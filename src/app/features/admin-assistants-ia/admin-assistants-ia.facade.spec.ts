import { MutationResult } from '@angular-architects/ngrx-toolkit';
import { ApplicationRef, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { NotificationService } from '@shared/components/notification/notification.service';
import { McpAuthorization } from '@domains/admin/mcp-authorizations/mcp-authorizations.models';
import { McpAuthorizationsStore } from '@domains/admin/mcp-authorizations/mcp-authorizations.store';
import { AuthenticationStore } from '@domains/authentication/authentication.store';
import {
  ServerConfig,
  ServerConfigApiService,
} from '@domains/authentication/server-config.api';
import { ModalService } from '@shared/components/modal/modal.service';
import { AdminAssistantsIaFacade } from './admin-assistants-ia.facade';
import { AdminAssistantsIaStore } from './admin-assistants-ia.store';

const AUTHORIZATION: McpAuthorization = {
  id: 'auth-1',
  userId: 'user-1',
  userEmail: 'jeanne.dupont@collectivite.fr',
  userName: 'Jeanne Dupont',
  clientId: 'https://claude.ai/oauth/claude-code-client-metadata',
  clientName: 'Claude Code',
  scopes: ['lecture', 'ecriture'],
  status: 'active',
  lastAuthorizedAt: '2026-11-04T09:00:00Z',
  lastUsedAt: null,
  revokedAt: null,
  revokedByUserId: null,
  createdAt: '2026-11-04T09:00:00Z',
  updatedAt: '2026-11-04T09:00:00Z',
};

const CONFIG: ServerConfig = {
  authProviderName: 'ProConnect',
  authorizationUrl: '',
  clientId: '',
  scope: 'openid',
  mcpUrl: 'https://dev.ipper.fr/api/mcp',
  mcpConnectorName: 'ipper-develop-oauth',
};

describe('AdminAssistantsIaFacade', () => {
  const setup = async ({
    authorizations = [AUTHORIZATION],
    canManageAll = true,
    config = CONFIG,
    revokeResult = { status: 'success', value: AUTHORIZATION },
    confirmed = true,
  }: {
    authorizations?: McpAuthorization[];
    canManageAll?: boolean;
    config?: ServerConfig;
    revokeResult?: MutationResult<McpAuthorization>;
    confirmed?: boolean;
  } = {}) => {
    const authorizationsStore = {
      authorizations: signal(authorizations),
      isLoading: signal(false),
      error: signal<unknown>(undefined),
      setAllUsers: vi.fn(),
      reload: vi.fn(),
      revoke: vi.fn(async (): Promise<MutationResult<McpAuthorization>> => revokeResult),
    };
    const notification = { success: vi.fn(), error: vi.fn() };
    const modal = {
      open: vi.fn().mockResolvedValue(confirmed),
      close: vi.fn(),
      data: signal<unknown>(undefined),
    };
    const hasPermissions = vi.fn().mockReturnValue(canManageAll);

    TestBed.configureTestingModule({
      providers: [
        { provide: McpAuthorizationsStore, useValue: authorizationsStore },
        { provide: AuthenticationStore, useValue: { hasPermissions } },
        {
          provide: ServerConfigApiService,
          useValue: {
            isLoading: signal(false),
            mcpUrl: signal(config.mcpUrl),
            mcpConnectorName: signal(config.mcpConnectorName),
          },
        },
        { provide: NotificationService, useValue: notification },
        { provide: ModalService, useValue: modal },
        AdminAssistantsIaStore,
        AdminAssistantsIaFacade,
      ],
    });

    const facade = TestBed.inject(AdminAssistantsIaFacade);
    await TestBed.inject(ApplicationRef).whenStable();
    return { facade, authorizationsStore, notification, modal, hasPermissions };
  };

  it('should list every user for an ipper_admin', async () => {
    // GIVEN a user holding the global administration delete permission
    // WHEN the facade is created
    const { facade, authorizationsStore, hasPermissions } = await setup();

    // THEN the store lists every user's authorizations
    expect(hasPermissions).toHaveBeenCalledWith('administration', 'delete', null);
    expect(authorizationsStore.setAllUsers).toHaveBeenCalledWith(true);
    expect(facade.canManageAll()).toBe(true);
  });

  it('should build the Claude Code command from the connector URL', async () => {
    // GIVEN the connector URL of the environment
    // WHEN the command is built
    const { facade } = await setup();

    // THEN it adds the connector over HTTP under the name the server proposes
    expect(facade.claudeCodeCommand()).toBe(
      'claude mcp add --transport http ipper-develop-oauth https://dev.ipper.fr/api/mcp',
    );
  });

  it('should fall back to ipper-oauth when the server proposes no name', async () => {
    // GIVEN a backend that predates the connector name
    // WHEN the command is built
    const { facade } = await setup({ config: { ...CONFIG, mcpConnectorName: null } });

    // THEN it uses the generic OAuth name
    expect(facade.claudeCodeCommand()).toBe(
      'claude mcp add --transport http ipper-oauth https://dev.ipper.fr/api/mcp',
    );
  });

  it('should build no command without connector URL', async () => {
    // GIVEN an environment without the OAuth connection
    // WHEN the command is built
    const { facade } = await setup({ config: { ...CONFIG, mcpUrl: null } });

    // THEN it is empty
    expect(facade.claudeCodeCommand()).toBe('');
  });

  describe('copyConnectorUrl', () => {
    afterEach(() => vi.unstubAllGlobals());

    it('should copy the URL and notify', async () => {
      // GIVEN a clipboard
      const { facade, notification } = await setup();
      const writeText = vi.fn().mockResolvedValue(undefined);
      vi.stubGlobal('navigator', { clipboard: { writeText } });

      // WHEN the URL is copied
      await facade.copyConnectorUrl();

      // THEN the clipboard holds it and the user is told
      expect(writeText).toHaveBeenCalledWith('https://dev.ipper.fr/api/mcp');
      expect(notification.success).toHaveBeenCalled();
    });

    it('should notify when the clipboard is unavailable', async () => {
      // GIVEN a clipboard that refuses
      const { facade, notification } = await setup();
      vi.stubGlobal('navigator', {
        clipboard: { writeText: vi.fn().mockRejectedValue(new Error('denied')) },
      });

      // WHEN the URL is copied
      await facade.copyConnectorUrl();

      // THEN the user is told to copy it by hand
      expect(notification.error).toHaveBeenCalled();
    });
  });

  describe('copyClaudeCodeCommand', () => {
    afterEach(() => vi.unstubAllGlobals());

    it('should copy the Claude Code command', async () => {
      // GIVEN a clipboard
      const { facade, notification } = await setup();
      const writeText = vi.fn().mockResolvedValue(undefined);
      vi.stubGlobal('navigator', { clipboard: { writeText } });

      // WHEN the command is copied
      await facade.copyClaudeCodeCommand();

      // THEN the clipboard holds the full command
      expect(writeText).toHaveBeenCalledWith(
        'claude mcp add --transport http ipper-develop-oauth https://dev.ipper.fr/api/mcp',
      );
      expect(notification.success).toHaveBeenCalled();
    });
  });

  describe('revoke', () => {
    it('should revoke after confirmation and notify', async () => {
      // GIVEN a confirmed modal
      const { facade, authorizationsStore, notification, modal } = await setup();

      // WHEN an authorization is revoked
      await facade.revoke(facade.rows()[0]);

      // THEN the store revokes it and the user is told
      expect(modal.open).toHaveBeenCalled();
      expect(authorizationsStore.revoke).toHaveBeenCalledWith('auth-1');
      expect(notification.success).toHaveBeenCalledWith({
        description: 'Accès de Claude Code révoqué.',
      });
    });

    it('should do nothing when the modal is cancelled', async () => {
      // GIVEN a cancelled modal
      const { facade, authorizationsStore, notification } = await setup({
        confirmed: false,
      });

      // WHEN an authorization is revoked
      await facade.revoke(facade.rows()[0]);

      // THEN nothing happens
      expect(authorizationsStore.revoke).not.toHaveBeenCalled();
      expect(notification.success).not.toHaveBeenCalled();
    });

    it('should notify when the revocation fails', async () => {
      // GIVEN a store that fails
      const { facade, notification } = await setup({
        revokeResult: { status: 'error', error: new Error('409') },
      });

      // WHEN an authorization is revoked
      await facade.revoke(facade.rows()[0]);

      // THEN the user is told
      expect(notification.error).toHaveBeenCalledWith({
        description: 'Échec de la révocation.',
      });
    });
  });

  describe('rows', () => {
    it('should name the client as it declared itself, else by its id', async () => {
      // GIVEN a named client and an unnamed one
      const { facade } = await setup({
        authorizations: [
          AUTHORIZATION,
          {
            ...AUTHORIZATION,
            id: 'auth-2',
            clientName: '  ',
            lastAuthorizedAt: '2026-11-03T09:00:00Z',
          },
        ],
      });

      // THEN the rows carry the declared name, else the OAuth id
      expect(facade.rows().map((row) => row.clientLabel)).toEqual([
        'Claude Code',
        'https://claude.ai/oauth/claude-code-client-metadata',
      ]);
    });

    it('should name the user, else show the email', async () => {
      // GIVEN a user without name
      const { facade } = await setup({
        authorizations: [{ ...AUTHORIZATION, userName: null }],
      });

      // THEN the email is shown
      expect(facade.rows()[0].userLabel).toBe('jeanne.dupont@collectivite.fr');
    });

    it('should list the most recent authorizations first', async () => {
      // GIVEN an older authorization listed first
      const { facade } = await setup({
        authorizations: [
          { ...AUTHORIZATION, id: 'old', lastAuthorizedAt: '2026-11-01T09:00:00Z' },
          AUTHORIZATION,
        ],
      });

      // THEN the most recent one comes first
      expect(facade.rows().map((row) => row.id)).toEqual(['auth-1', 'old']);
    });

    it('should keep the IPPER rights only, in their display order', async () => {
      // GIVEN an authorization stored with ProConnect's login scopes too
      const { facade } = await setup({
        authorizations: [
          {
            ...AUTHORIZATION,
            scopes: ['openid', 'ecriture', 'email', 'lecture'],
          } as unknown as McpAuthorization,
        ],
      });

      // THEN only lecture and ecriture are shown
      expect(facade.rows()[0].scopeLabels).toEqual(['Lecture', 'Écriture']);
    });

    it('should translate the statuses', async () => {
      // GIVEN an active and a revoked authorization
      const { facade } = await setup({
        authorizations: [
          AUTHORIZATION,
          {
            ...AUTHORIZATION,
            id: 'auth-2',
            status: 'revoked',
            lastAuthorizedAt: '2026-11-03T09:00:00Z',
          },
        ],
      });

      // THEN each row carries its label and badge
      expect(facade.rows().map((row) => row.statusLabel)).toEqual(['Active', 'Révoquée']);
      expect(facade.rows()[0].statusBadge).toEqual({
        color: 'var(--signal-success-alpha-20)',
        icon: 'checkmark',
      });
      expect(facade.rows()[1].statusBadge).toEqual({
        color: 'var(--signal-error-85)',
        icon: 'close',
      });
    });
  });
});
