import { signal } from '@angular/core';
import { ComponentFixtureAutoDetect, TestBed } from '@angular/core/testing';
import { screen } from '@testing-library/angular';
import { SiteHeaderFacade } from '@features/site-header/site-header.facade';
import { EditModeStatusComponent } from './edit-mode-status.component';

const BANNER_TEXT = /Vous êtes en mode Édition/;

describe('EditModeStatusComponent', () => {
  const setup = async () => {
    const facade = {
      showEditBanner: signal(false),
      saveState: signal('idle'),
      minutesSinceLastSave: signal(null),
    };
    TestBed.configureTestingModule({
      imports: [EditModeStatusComponent],
      providers: [
        { provide: ComponentFixtureAutoDetect, useValue: true },
        { provide: SiteHeaderFacade, useValue: facade },
      ],
    });
    const fixture = TestBed.createComponent(EditModeStatusComponent);
    await fixture.whenStable();
    return { fixture, facade };
  };

  it('shows the edit banner only when the facade asks for it', async () => {
    const { fixture, facade } = await setup();
    expect(screen.queryByText(BANNER_TEXT)).not.toBeInTheDocument();

    facade.showEditBanner.set(true);
    await fixture.whenStable();

    expect(screen.getByText(BANNER_TEXT)).toBeInTheDocument();
  });
});
