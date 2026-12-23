import { provideZonelessChangeDetection, signal } from '@angular/core';
import {
  ComponentFixture,
  ComponentFixtureAutoDetect,
  TestBed,
} from '@angular/core/testing';
import { MonOrganismeFacade } from '../../mon-organisme.facade';
import { TeamMemberAvatar } from '../../mon-organisme.utils';
import { EquipeCardComponent } from './equipe-card.component';

describe('EquipeCardComponent', () => {
  let fixture: ComponentFixture<EquipeCardComponent>;
  const hasTeam = signal(true);
  const teamLoadFailed = signal(false);
  const canManageTeam = signal(true);
  const facade = {
    hasTeam,
    teamLoadFailed,
    canManageTeam,
    teamMembers: signal<TeamMemberAvatar[]>([
      { initials: 'CW', fullName: 'Clémence White', isAdmin: true },
      { initials: 'KS', fullName: 'Kristof Sona', isAdmin: false },
    ]),
    teamSummary: signal('2 utilisateurs dont 1 administrateur.'),
    manageTeam: vi.fn().mockName('MonOrganismeFacade.manageTeam'),
  };

  const avatars = (): HTMLElement[] =>
    Array.from(fixture.nativeElement.querySelectorAll('.equipe-card__avatar'));

  beforeEach(async () => {
    hasTeam.set(true);
    teamLoadFailed.set(false);
    canManageTeam.set(true);
    facade.manageTeam.mockClear();

    TestBed.configureTestingModule({
      imports: [EquipeCardComponent],
      providers: [
        provideZonelessChangeDetection(),
        { provide: ComponentFixtureAutoDetect, useValue: true },
        { provide: MonOrganismeFacade, useValue: facade },
      ],
    });
    fixture = TestBed.createComponent(EquipeCardComponent);
    await fixture.whenStable();
  });

  it('should display every member with its initials and the summary', () => {
    expect(
      avatars().map((avatar) => avatar.querySelector('[aria-hidden]')?.textContent),
    ).toEqual(['CW', 'KS']);
    expect(
      avatars().map((avatar) => avatar.querySelector('.sr-only')?.textContent),
    ).toEqual(['Clémence White', 'Kristof Sona']);
    expect(avatars()[0].classList).toContain('equipe-card__avatar--admin');
    expect(avatars()[1].classList).not.toContain('equipe-card__avatar--admin');
    expect(
      fixture.nativeElement.querySelector('.equipe-card__summary').textContent.trim(),
    ).toBe('2 utilisateurs dont 1 administrateur.');
  });

  it('should open the team management page', () => {
    fixture.nativeElement.querySelector('button').click();

    expect(facade.manageTeam).toHaveBeenCalled();
  });

  it('should hide the team management button without the permission', async () => {
    canManageTeam.set(false);
    await fixture.whenStable();

    expect(fixture.nativeElement.querySelector('ipper-details-card')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('button')).toBeNull();
  });

  it('should show the card with an empty content until the team is loaded', async () => {
    hasTeam.set(false);
    await fixture.whenStable();

    expect(fixture.nativeElement.querySelector('ipper-details-card')).not.toBeNull();
    expect(avatars()).toHaveLength(0);
    expect(fixture.nativeElement.querySelector('.equipe-card__summary')).toBeNull();
  });

  it('should replace the members with a message when the team fails to load', async () => {
    teamLoadFailed.set(true);
    await fixture.whenStable();

    expect(avatars()).toHaveLength(0);
    expect(
      fixture.nativeElement.querySelector('.equipe-card__error').textContent.trim(),
    ).toBe('L’équipe n’a pas pu être chargée.');
  });
});
