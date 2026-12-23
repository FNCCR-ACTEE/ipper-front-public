import type { Mock } from 'vitest';
import {
  ComponentFixture,
  ComponentFixtureAutoDetect,
  TestBed,
} from '@angular/core/testing';
import { signal, WritableSignal } from '@angular/core';
import { By } from '@angular/platform-browser';
import { User } from '@domains/authentication/authentication.models';
import { OP, TypeOP } from '@domains/op/op.models';
import { FirstConnectionTunnelFacade } from '../../first-connection-tunnel.facade';
import { UserAccountInfoComponent } from './user-account-info.component';

describe('UserAccountInfoComponent', () => {
  let fixture: ComponentFixture<UserAccountInfoComponent>;
  let component: UserAccountInfoComponent;
  let userSignal: WritableSignal<User | null | undefined>;
  let opSignal: WritableSignal<OP | null>;
  let proconnectSirenSignal: WritableSignal<string>;
  let isPrivateOrganismeSignal: WritableSignal<boolean>;
  let mockFacade: {
    logout: Mock;
    contactSupport: Mock;
    user: WritableSignal<User | null | undefined>;
    op: WritableSignal<OP | null>;
    proconnectSiren: WritableSignal<string>;
    isPrivateOrganisme: WritableSignal<boolean>;
  };

  const mockUser: User = {
    id: 'user-123',
    email: 'test@example.com',
    isActive: true,
    isPending: false,
    created_at: '2024-01-01',
    proconnectSiret: '12345678901234',
    prenom: 'Jean',
    nom: 'Dupont',
    roles: [],
  };

  const mockOp: OP = {
    id: 'op-123',
    nom: 'Commune de Test',
    typeOp: TypeOP.COMMUNE,
    children: [],
  };

  beforeEach(async () => {
    userSignal = signal<User | null | undefined>(mockUser);
    opSignal = signal<OP | null>(mockOp);
    proconnectSirenSignal = signal<string>('123 456 789');
    isPrivateOrganismeSignal = signal<boolean>(false);

    mockFacade = {
      ...{
        logout: vi.fn().mockName('FirstConnectionTunnelFacade.logout'),
        contactSupport: vi.fn().mockName('FirstConnectionTunnelFacade.contactSupport'),
      },
      user: userSignal,
      op: opSignal,
      proconnectSiren: proconnectSirenSignal,
      isPrivateOrganisme: isPrivateOrganismeSignal,
    };

    await TestBed.configureTestingModule({
      imports: [UserAccountInfoComponent],
      providers: [
        { provide: ComponentFixtureAutoDetect, useValue: true },
        { provide: FirstConnectionTunnelFacade, useValue: mockFacade },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(UserAccountInfoComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  describe('data display', () => {
    it('should display the organisme public name', () => {
      const infoRows = fixture.debugElement.queryAll(By.css('.info-row'));
      const collectiviteRow = infoRows[0];
      const dd = collectiviteRow.query(By.css('dd'));
      expect(dd.nativeElement.textContent.trim()).toBe('Commune de Test');
    });

    it('should display the SIREN', () => {
      const infoRows = fixture.debugElement.queryAll(By.css('.info-row'));
      const sirenRow = infoRows[1];
      const dd = sirenRow.query(By.css('dd'));
      expect(dd.nativeElement.textContent.trim()).toBe('123 456 789');
    });

    it('should display the user nom', () => {
      const infoRows = fixture.debugElement.queryAll(By.css('.info-row'));
      const nomRow = infoRows[2];
      const dd = nomRow.query(By.css('dd'));
      expect(dd.nativeElement.textContent.trim()).toBe('Dupont');
    });

    it('should display the user prenom', () => {
      const infoRows = fixture.debugElement.queryAll(By.css('.info-row'));
      const prenomRow = infoRows[3];
      const dd = prenomRow.query(By.css('dd'));
      expect(dd.nativeElement.textContent.trim()).toBe('Jean');
    });

    it('should display the user email', () => {
      const infoRows = fixture.debugElement.queryAll(By.css('.info-row'));
      const emailRow = infoRows[4];
      const dd = emailRow.query(By.css('dd'));
      expect(dd.nativeElement.textContent.trim()).toBe('test@example.com');
    });
  });

  describe('reactivity', () => {
    it('should update when user signal changes', async () => {
      const updatedUser: User = {
        ...mockUser,
        nom: 'Martin',
        prenom: 'Pierre',
        email: 'pierre@example.com',
      };

      userSignal.set(updatedUser);
      await fixture.whenStable();

      const infoRows = fixture.debugElement.queryAll(By.css('.info-row'));
      expect(infoRows[2].query(By.css('dd')).nativeElement.textContent.trim()).toBe(
        'Martin',
      );
      expect(infoRows[3].query(By.css('dd')).nativeElement.textContent.trim()).toBe(
        'Pierre',
      );
      expect(infoRows[4].query(By.css('dd')).nativeElement.textContent.trim()).toBe(
        'pierre@example.com',
      );
    });

    it('should update when op signal changes', async () => {
      const updatedOp: OP = {
        ...mockOp,
        nom: 'Nouvelle Commune',
      };

      opSignal.set(updatedOp);
      await fixture.whenStable();

      const infoRows = fixture.debugElement.queryAll(By.css('.info-row'));
      expect(infoRows[0].query(By.css('dd')).nativeElement.textContent.trim()).toBe(
        'Nouvelle Commune',
      );
    });

    it('should update when proconnectSiren signal changes', async () => {
      proconnectSirenSignal.set('987 654 321');
      await fixture.whenStable();

      const infoRows = fixture.debugElement.queryAll(By.css('.info-row'));
      expect(infoRows[1].query(By.css('dd')).nativeElement.textContent.trim()).toBe(
        '987 654 321',
      );
    });
  });

  describe('null handling', () => {
    it('should handle null user gracefully', async () => {
      userSignal.set(null);
      await fixture.whenStable();

      const infoRows = fixture.debugElement.queryAll(By.css('.info-row'));
      expect(infoRows[2].query(By.css('dd')).nativeElement.textContent.trim()).toBe('');
    });

    it('should handle null op gracefully', async () => {
      opSignal.set(null);
      await fixture.whenStable();

      const infoRows = fixture.debugElement.queryAll(By.css('.info-row'));
      expect(infoRows[0].query(By.css('dd')).nativeElement.textContent.trim()).toBe('');
    });
  });

  describe('private organisme', () => {
    it('should not show the private organisme badge when isPrivateOrganisme is false', () => {
      const badge = fixture.debugElement.query(By.css('.info-row__prive actee-badge'));
      expect(badge).toBeNull();
    });

    it('should show the private organisme badge when isPrivateOrganisme is true', async () => {
      isPrivateOrganismeSignal.set(true);
      await fixture.whenStable();

      const badge = fixture.debugElement.query(By.css('.info-row__prive actee-badge'));
      expect(badge).not.toBeNull();
    });

    it('should not show the warning badge when isPrivateOrganisme is false', () => {
      const warning = fixture.debugElement.query(By.css('[role="status"]'));
      expect(warning).toBeNull();
    });

    it('should show the warning badge when isPrivateOrganisme is true', async () => {
      isPrivateOrganismeSignal.set(true);
      await fixture.whenStable();

      const warning = fixture.debugElement.query(By.css('[role="status"]'));
      expect(warning).not.toBeNull();
    });
  });

  describe('contact support action', () => {
    it('should call facade.contactSupport() with unknown_private_entity when link is clicked', async () => {
      isPrivateOrganismeSignal.set(true);
      await fixture.whenStable();

      const link = fixture.debugElement.query(By.css('.first-connect__warning a'));
      link.triggerEventHandler('click', null);
      await fixture.whenStable();

      expect(mockFacade.contactSupport).toHaveBeenCalledTimes(1);

      expect(mockFacade.contactSupport).toHaveBeenCalledWith('unknown_private_entity');
    });

    it('should call facade.contactSupport() when Enter key is pressed on the link', async () => {
      isPrivateOrganismeSignal.set(true);
      await fixture.whenStable();

      const link = fixture.debugElement.query(By.css('.first-connect__warning a'));
      link.triggerEventHandler('keyup.enter', null);
      await fixture.whenStable();

      expect(mockFacade.contactSupport).toHaveBeenCalledTimes(1);

      expect(mockFacade.contactSupport).toHaveBeenCalledWith('unknown_private_entity');
    });
  });

  describe('logout action', () => {
    it('should call facade.logout() when button is clicked', async () => {
      const buttonLink = fixture.debugElement.query(By.css('actee-button-link'));
      buttonLink.triggerEventHandler('clicked', null);
      await fixture.whenStable();

      expect(mockFacade.logout).toHaveBeenCalled();
    });

    it('should call facade.logout() once per click', async () => {
      const buttonLink = fixture.debugElement.query(By.css('actee-button-link'));

      buttonLink.triggerEventHandler('clicked', null);
      buttonLink.triggerEventHandler('clicked', null);
      await fixture.whenStable();

      expect(mockFacade.logout).toHaveBeenCalledTimes(2);
    });
  });
});
