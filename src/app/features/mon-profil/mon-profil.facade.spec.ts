import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { DUMMY_USERS } from '@domains/team-management/team-management.utils';
import { ContactUtils } from '@shared/tools/contact.utils';
import { MonProfilFacade } from './mon-profil.facade';
import { MonProfilStore } from './mon-profil.store';

describe('MonProfilFacade', () => {
  let facade: MonProfilFacade;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        MonProfilFacade,
        {
          provide: MonProfilStore,
          useValue: {
            profile: signal(null),
            initials: signal('JD'),
            collectivite: signal(null),
            isAdmin: signal(true),
            permissionRows: signal([]),
          },
        },
      ],
    });
    facade = TestBed.inject(MonProfilFacade);
  });

  it('should expose the derived store values', () => {
    expect(facade.initials()).toBe('JD');
    expect(facade.isAdmin()).toBe(true);
    expect(facade.permissionRows()).toEqual([]);
  });

  it('should expose the support form of the contact link', () => {
    expect(facade.supportFormUrl).toBe(ContactUtils.supportFormUrl);
  });

  it('should expose the illustration users', () => {
    expect(facade.dummyUsers()).toBe(DUMMY_USERS);
  });
});
