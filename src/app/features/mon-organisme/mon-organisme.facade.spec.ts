import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { IpperRoutes, NavigationService } from '@core/navigation/navigation.service';
import { InviterColleguesFacade } from '@features/inviter-collegues/inviter-collegues.facade';
import { ProposerAdministrateurFacade } from '@features/proposer-administrateur/proposer-administrateur.facade';
import { MonOrganismeFacade } from './mon-organisme.facade';
import { MonOrganismeStore } from './mon-organisme.store';

describe('MonOrganismeFacade', () => {
  let facade: MonOrganismeFacade;
  const goTo = vi.fn();
  const open = vi.fn();
  const openInvitation = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();

    TestBed.configureTestingModule({
      providers: [
        MonOrganismeFacade,
        {
          provide: MonOrganismeStore,
          useValue: {
            organismeName: signal('Saumur Agglomération'),
            organismeInitials: signal('SA'),
            organismeColor: signal('rgb(1, 2, 3)'),
            organismeType: signal({ prefix: 'Organisme public (OP) :', type: 'Commune' }),
            siren: signal('213905234'),
            administratorsTitle: signal('Administrateur(s) (0)'),
            administratorNames: signal(''),
            hasNoAdministrator: signal(true),
            hasTeam: signal(true),
            teamLoadFailed: signal(false),
            canManageTeam: signal(true),
            teamMembers: signal([]),
            teamSummary: signal('0 utilisateur dont 0 administrateur.'),
          },
        },
        { provide: NavigationService, useValue: { goTo } },
        { provide: ProposerAdministrateurFacade, useValue: { open } },
        { provide: InviterColleguesFacade, useValue: { open: openInvitation } },
      ],
    });
    facade = TestBed.inject(MonOrganismeFacade);
  });

  it('should expose the derived store values', () => {
    expect(facade.organismeName()).toBe('Saumur Agglomération');
    expect(facade.hasNoAdministrator()).toBe(true);
  });

  it('should open the proposer administrateur modal', () => {
    open.mockResolvedValue(undefined);

    facade.proposeAdmin();

    expect(open).toHaveBeenCalled();
  });

  it('should open the invitation modal', () => {
    openInvitation.mockResolvedValue(undefined);

    facade.inviteColleagues();

    expect(openInvitation).toHaveBeenCalled();
  });

  it('should open the team management page', () => {
    facade.manageTeam();

    expect(goTo).toHaveBeenCalledWith(IpperRoutes.GESTION_EQUIPE);
  });
});
