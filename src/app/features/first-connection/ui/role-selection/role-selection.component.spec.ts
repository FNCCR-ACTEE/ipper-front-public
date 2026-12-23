import type { Mock } from 'vitest';
import {
  ComponentFixture,
  ComponentFixtureAutoDetect,
  TestBed,
} from '@angular/core/testing';
import { Injector, signal, WritableSignal } from '@angular/core';
import { By } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import { form, FieldTree } from '@angular/forms/signals';
import { USER_ROLE, UserRole } from '@domains/authentication/authentication.models';
import { OP, TypeOP } from '@domains/op/op.models';
import { FirstConnectionTunnelFacade } from '../../first-connection-tunnel.facade';
import { MOCK_ROLE_PERMISSIONS } from '../../models/first-connection-tunnel.mock';
import { RolePermission } from '../../models/first-connection-tunnel.models';
import { RoleSelectionComponent } from './role-selection.component';

describe('RoleSelectionComponent', () => {
  let fixture: ComponentFixture<RoleSelectionComponent>;
  let component: RoleSelectionComponent;
  let opSignal: WritableSignal<OP | null>;
  let proconnectSirenSignal: WritableSignal<string>;
  let selectedRoleSignal: WritableSignal<UserRole | null>;
  let hasChildrenSignal: WritableSignal<boolean>;
  let permissionsSignal: WritableSignal<RolePermission[]>;
  let mockFacade: {
    selectRole: Mock;
    op: WritableSignal<OP | null>;
    proconnectSiren: WritableSignal<string>;
    selectedRole: WritableSignal<UserRole | null>;
    hasChildren: WritableSignal<boolean>;
    permissions: WritableSignal<RolePermission[]>;
    cguForm?: FieldTree<boolean>;
  };

  const mockOp: OP = {
    id: 'op-123',
    nom: 'Commune de Test',
    typeOp: TypeOP.COMMUNE,
    children: [],
  };

  beforeEach(async () => {
    opSignal = signal<OP | null>(mockOp);
    proconnectSirenSignal = signal<string>('123 456 789');
    selectedRoleSignal = signal<UserRole | null>(null);
    hasChildrenSignal = signal(false);
    permissionsSignal = signal<RolePermission[]>(MOCK_ROLE_PERMISSIONS);

    mockFacade = {
      ...{
        selectRole: vi.fn().mockName('FirstConnectionTunnelFacade.selectRole'),
      },
      op: opSignal,
      proconnectSiren: proconnectSirenSignal,
      selectedRole: selectedRoleSignal,
      hasChildren: hasChildrenSignal,
      permissions: permissionsSignal,
    };

    await TestBed.configureTestingModule({
      imports: [RoleSelectionComponent],
      providers: [
        { provide: ComponentFixtureAutoDetect, useValue: true },
        provideRouter([]),
        { provide: FirstConnectionTunnelFacade, useValue: mockFacade },
      ],
    }).compileComponents();

    mockFacade.cguForm = form(signal(false), {
      injector: TestBed.inject(Injector),
    });

    fixture = TestBed.createComponent(RoleSelectionComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  function getCards() {
    return fixture.debugElement.queryAll(By.css('actee-button-card'));
  }

  function getPermissions(cardIndex: number) {
    return getCards()[cardIndex].queryAll(By.css('.role-card__permission'));
  }

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  describe('data display', () => {
    it('should display the organisme public name in the header', () => {
      const orgName = fixture.debugElement.query(By.css('.role-selection__org-name'));
      expect(orgName.nativeElement.textContent.trim()).toBe('Commune de Test');
    });

    it('should display the SIREN in the header', () => {
      const orgSiren = fixture.debugElement.query(By.css('.role-selection__org-siren'));
      expect(orgSiren.nativeElement.textContent.trim()).toBe('SIREN 123 456 789');
    });

    it('should display the ProConnect badge above the title', () => {
      const header = fixture.debugElement.query(By.css('.role-selection__header'));
      expect(header.nativeElement.textContent).toContain('Récupéré via ProConnect');
    });

    it('should include the organisme name in the title and the question', () => {
      const h1 = fixture.debugElement.query(By.css('.title h1'));
      expect(h1.nativeElement.textContent.trim()).toBe('Votre rôle pour Commune de Test');
      const label = fixture.debugElement.query(By.css('.role-selection__label'));
      expect(label.nativeElement.textContent).toContain('Commune de Test');
    });

    it('should display the maquette subtitle', () => {
      const subtitle = fixture.debugElement.query(By.css('.title .subtitle'));
      expect(subtitle.nativeElement.textContent).toContain(
        'Ce choix définit ce que vous pourrez faire dans IPPER.',
      );
    });
  });

  describe('role selection', () => {
    it('should call facade.selectRole with "user" when member card is clicked', async () => {
      const buttonCards = getCards();
      buttonCards[0].triggerEventHandler('clicked', null);
      await fixture.whenStable();

      expect(mockFacade.selectRole).toHaveBeenCalledWith(USER_ROLE.USER);
    });

    it('should call facade.selectRole with "admin" when admin card is clicked', async () => {
      const buttonCards = getCards();
      buttonCards[1].triggerEventHandler('clicked', null);
      await fixture.whenStable();

      expect(mockFacade.selectRole).toHaveBeenCalledWith(USER_ROLE.ADMIN);
    });

    it('should display "Membre" as the first card label and "Administrateur" as the second', () => {
      const buttonCards = getCards();
      expect(buttonCards[0].nativeElement.textContent).toContain('Membre');
      expect(buttonCards[1].nativeElement.textContent).toContain('Administrateur');
      expect(buttonCards[0].nativeElement.textContent).not.toContain('utilisateur');
    });

    it('should set member card as active when selectedRole is "user"', async () => {
      selectedRoleSignal.set(USER_ROLE.USER);
      await fixture.whenStable();

      const buttonCards = getCards();
      expect(buttonCards[0].attributes['aria-checked']).toBe('true');
      expect(buttonCards[1].attributes['aria-checked']).toBe('false');
    });

    it('should set admin card as active when selectedRole is "admin"', async () => {
      selectedRoleSignal.set(USER_ROLE.ADMIN);
      await fixture.whenStable();

      const buttonCards = getCards();
      expect(buttonCards[0].attributes['aria-checked']).toBe('false');
      expect(buttonCards[1].attributes['aria-checked']).toBe('true');
    });

    it('should have no card selected on arrival', () => {
      const buttonCards = getCards();
      expect(buttonCards[0].attributes['aria-checked']).toBe('false');
      expect(buttonCards[1].attributes['aria-checked']).toBe('false');
    });
  });

  describe('permissions list', () => {
    it('should display the facade permissions on each card', () => {
      expect(getPermissions(0)).toHaveLength(3);
      expect(getPermissions(1)).toHaveLength(3);
    });

    it('should display 4 permissions when the facade exposes a 4th, with the adherentes line last', async () => {
      permissionsSignal.set([
        ...MOCK_ROLE_PERMISSIONS,
        {
          label: 'Déclarer / modifier la liste des collectivités adhérentes',
          allowedForMember: false,
        },
      ]);
      await fixture.whenStable();

      for (const cardIndex of [0, 1]) {
        const permissions = getPermissions(cardIndex);
        expect(permissions).toHaveLength(4);
        const lastLabel = permissions[3].nativeElement.textContent;
        expect(lastLabel).toContain(
          'Déclarer / modifier la liste des collectivités adhérentes',
        );
      }
    });

    it('should not display the adherentes line when the facade does not expose it', () => {
      for (const cardIndex of [0, 1]) {
        const labels = getPermissions(cardIndex)
          .map((p) => p.nativeElement.textContent)
          .join(' ');
        expect(labels).not.toContain('collectivités adhérentes');
      }
    });

    it('should show only the first permission allowed on the member card', () => {
      const permissions = getPermissions(0);
      expect(
        permissions[0].query(By.css('actee-icon.checkmark')),
        'first permission should have a checkmark',
      ).not.toBeNull();
      expect(permissions[0].classes['role-card__permission--denied']).toBeFalsy();
      expect(
        permissions[0].query(By.css('.role-card__permission-badge--denied')),
      ).toBeNull();

      for (const permission of permissions.slice(1)) {
        expect(
          permission.query(By.css('actee-icon.close')),
          'denied permission should have a cross',
        ).not.toBeNull();
        expect(permission.classes['role-card__permission--denied']).toBe(true);
        expect(
          permission.query(By.css('.role-card__permission-badge--denied')),
          'denied permission badge should have the denied modifier',
        ).not.toBeNull();
      }
    });

    it('should show all displayed permissions allowed on the admin card', () => {
      const permissions = getPermissions(1);
      for (const permission of permissions) {
        expect(permission.query(By.css('actee-icon.checkmark'))).not.toBeNull();
        expect(permission.classes['role-card__permission--denied']).toBeFalsy();
        expect(
          permission.query(By.css('.role-card__permission-badge--denied')),
        ).toBeNull();
      }
    });
  });

  describe('maquette wording', () => {
    it('should display the question with the organisme name and a required marker', () => {
      const label = fixture.debugElement.query(By.css('.role-selection__label'));
      expect(label.nativeElement.textContent).toContain(
        "Veuillez sélectionner le rôle qui correspond à votre utilisation d'IPPER pour",
      );
      expect(label.nativeElement.textContent).toContain('Commune de Test ?');
      expect(label.query(By.css('span')).nativeElement.textContent.trim()).toBe('*');
    });

    it('should display the taglines of both roles', () => {
      const [member, admin] = getCards();
      expect(member.nativeElement.textContent).toContain(
        'Je travaille sur les données de mon organisme',
      );
      expect(admin.nativeElement.textContent).toContain(
        'Je pilote la plateforme IPPER pour mon organisme',
      );
    });

    it('should display the required fields legend inside the panel', () => {
      const legend = fixture.debugElement.query(By.css('.role-selection__legend'));
      expect(legend.nativeElement.textContent).toContain('Les champs marqués d’un');
      expect(legend.nativeElement.textContent).toContain('sont requis.');
    });
  });

  describe('warning badge visibility', () => {
    it('should not render the warning badge when no role is selected', () => {
      expect(fixture.debugElement.query(By.css('.role-selection__warning'))).toBeNull();
    });

    it('should not render the warning badge when member role is selected', async () => {
      selectedRoleSignal.set(USER_ROLE.USER);
      await fixture.whenStable();

      expect(fixture.debugElement.query(By.css('.role-selection__warning'))).toBeNull();
    });

    it('should render the warning badge when admin role is selected', async () => {
      selectedRoleSignal.set(USER_ROLE.ADMIN);
      await fixture.whenStable();

      expect(
        fixture.debugElement.query(By.css('.role-selection__warning')),
      ).not.toBeNull();
    });
  });

  describe('null handling', () => {
    it('should handle null op gracefully', async () => {
      opSignal.set(null);
      await fixture.whenStable();

      const orgName = fixture.debugElement.query(By.css('.role-selection__org-name'));
      expect(orgName.nativeElement.textContent.trim()).toBe('');
    });
  });
});
