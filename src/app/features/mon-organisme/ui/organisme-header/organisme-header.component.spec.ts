import { provideZonelessChangeDetection, signal } from '@angular/core';
import {
  ComponentFixture,
  ComponentFixtureAutoDetect,
  TestBed,
} from '@angular/core/testing';
import { MonOrganismeFacade } from '../../mon-organisme.facade';
import { OrganismeTypeLabel } from '../../mon-organisme.utils';
import { OrganismeHeaderComponent } from './organisme-header.component';

describe('OrganismeHeaderComponent', () => {
  let fixture: ComponentFixture<OrganismeHeaderComponent>;
  const parentType: OrganismeTypeLabel = {
    prefix: 'Organisme parent (OP) :',
    type: 'Communauté d’agglomération',
  };
  const organismeType = signal<OrganismeTypeLabel | null>(parentType);
  const inviteColleagues = vi.fn();

  const text = (selector: string): string | undefined =>
    fixture.nativeElement.querySelector(selector)?.textContent?.trim();

  beforeEach(async () => {
    organismeType.set(parentType);

    TestBed.configureTestingModule({
      imports: [OrganismeHeaderComponent],
      providers: [
        provideZonelessChangeDetection(),
        { provide: ComponentFixtureAutoDetect, useValue: true },
        {
          provide: MonOrganismeFacade,
          useValue: {
            organismeName: signal('Saumur Agglomération'),
            organismeInitials: signal('SA'),
            organismeColor: signal('rgb(1, 2, 3)'),
            organismeType,
            inviteColleagues,
          },
        },
      ],
    });
    fixture = TestBed.createComponent(OrganismeHeaderComponent);
    await fixture.whenStable();
  });

  it('should display the initials, name and type of the organisme', () => {
    expect(text('.organisme-header__avatar')).toBe('SA');
    expect(text('.organisme-header__name')).toBe('Saumur Agglomération');
    expect(text('.organisme-header__type')).toBe(
      'Organisme parent (OP) : Communauté d’agglomération',
    );
    expect(text('.organisme-header__type strong')).toBe('Communauté d’agglomération');
  });

  it('should hide the type when it is unknown', async () => {
    organismeType.set(null);
    await fixture.whenStable();

    expect(fixture.nativeElement.querySelector('.organisme-header__type')).toBeNull();
  });

  it('should open the invitation modal from the header button', () => {
    const button: HTMLButtonElement = fixture.nativeElement.querySelector(
      '.organisme-header__invite',
    );

    button.click();

    expect(button.textContent?.trim()).toBe('Inviter des collègues');
    expect(inviteColleagues).toHaveBeenCalled();
  });
});
