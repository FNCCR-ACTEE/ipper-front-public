import { provideZonelessChangeDetection, signal } from '@angular/core';
import { ComponentFixtureAutoDetect, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { USER_ROLE } from '@domains/authentication/authentication.models';
import { TypeOP } from '@domains/op/op.models';
import { DUMMY_USERS } from '@domains/team-management/team-management.utils';
import { TeamManagementListFacade } from '@features/team-management-list/team-management-list.facade';
import { UserCollectiviteView, UserDetailView } from '@shared/models/user-details.model';
import { screen } from '@testing-library/angular';
import { MonProfilFacade } from '../../mon-profil.facade';
import { MonProfilComponent } from './mon-profil.component';

const SUPPORT_FORM_URL = 'https://support.example/requests/new';

const COLLECTIVITE: UserCollectiviteView = {
  id: '213905234',
  nom: 'Saumur Agglomération',
  siren: '213905234',
  typeOp: TypeOP.CA,
  currentRole: USER_ROLE.READER,
  displayRoleLabel: 'Lecteur',
  isAdminRole: false,
  permissionRows: [],
};

const PROFILE = {
  id: 'u1',
  prenom: 'Kristof',
  nom: 'Sona',
  email: 'k.sona@saumuragglo.com',
  lastLoginLabel: '10/01/2025',
  createdAtLabel: '02/01/2025',
  collectivites: [COLLECTIVITE],
} as unknown as UserDetailView;

describe('MonProfilComponent', () => {
  const profile = signal<UserDetailView | null>(PROFILE);

  beforeEach(async () => {
    profile.set(PROFILE);
    const userCardFacade = {
      roleLabel: () => 'Lecteur',
      isAdmin: () => false,
      cardLinkLabel: () => '',
      badgeColor: () => '',
      iconColor: () => '',
      getIconName: () => 'user',
    };

    TestBed.configureTestingModule({
      imports: [MonProfilComponent],
      providers: [
        provideZonelessChangeDetection(),
        provideRouter([]),
        { provide: ComponentFixtureAutoDetect, useValue: true },
        {
          provide: MonProfilFacade,
          useValue: {
            profile,
            initials: signal('KS'),
            collectivite: signal(COLLECTIVITE),
            isAdmin: signal(false),
            permissionRows: signal([]),
            dummyUsers: signal(DUMMY_USERS),
            supportFormUrl: SUPPORT_FORM_URL,
          },
        },
        { provide: TeamManagementListFacade, useValue: userCardFacade },
      ],
    });
    const fixture = TestBed.createComponent(MonProfilComponent);
    document.body.appendChild(fixture.nativeElement);
    await fixture.whenStable();
  });

  afterEach(() => document.body.replaceChildren());

  it('should show the connected user with its last login', () => {
    expect(
      screen.getByRole('heading', { level: 3, name: 'Kristof Sona' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Dernière connexion :')).toHaveTextContent(
      'Dernière connexion : 10/01/2025',
    );
  });

  it('should label the fields for the user and not for a team member', () => {
    expect(screen.getByText('Nom de l’utilisateur')).toBeInTheDocument();
    expect(screen.getByText('Prénom de l’utilisateur')).toBeInTheDocument();
    expect(screen.getByText('Rôle de l’utilisateur')).toBeInTheDocument();
    expect(
      screen.getByText(
        'Les permissions affichées ci-dessous sont déterminées par le rôle de l’utilisateur.',
      ),
    ).toBeInTheDocument();
  });

  it('should show the collectivite, its SIREN and the role', () => {
    const roles = screen.getByRole('region', { name: 'Rôles et permissions' });

    expect(roles).toHaveTextContent('Saumur Agglomération');
    expect(roles).toHaveTextContent('213 905 234');
    expect(roles).toHaveTextContent('Lecteur');
  });

  it('should send the user to the support to change the role', () => {
    const roles = screen.getByRole('region', { name: 'Rôles et permissions' });
    const link = screen.getByRole('link', {
      name: 'Contactez le support (nouvel onglet)',
    });

    expect(roles).toHaveTextContent('Ce rôle ne correspond pas à vos missions ?');
    expect(roles).toContainElement(link);
    expect(link).toHaveAttribute('href', SUPPORT_FORM_URL);
    expect(link).toHaveAttribute('target', '_blank');
  });

  it('should be read only', () => {
    expect(screen.queryByRole('button', { name: /Modifier/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('combobox')).not.toBeInTheDocument();
  });
});
