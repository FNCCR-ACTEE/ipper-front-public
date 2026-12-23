import { ComponentFixtureAutoDetect, TestBed } from '@angular/core/testing';
import { IpperRoutes, NavigationService } from '@core/navigation/navigation.service';
import { WelcomeTutorialStore } from '@domains/welcome-tutorial/welcome-tutorial.store';
import { WelcomeTutorialFacade } from '@features/welcome-tutorial/welcome-tutorial.facade';
import { WelcomeTutorialStepsStore } from '@features/welcome-tutorial/welcome-tutorial-steps.store';
import { WelcomeTutorialButtonComponent } from './welcome-tutorial-button.component';

describe('WelcomeTutorialButtonComponent', () => {
  it('should open the tutorial from the home page', async () => {
    const open = vi.fn();
    const goTo = vi.fn();
    await TestBed.configureTestingModule({
      imports: [WelcomeTutorialButtonComponent],
      providers: [
        { provide: ComponentFixtureAutoDetect, useValue: true },
        WelcomeTutorialFacade,
        WelcomeTutorialStepsStore,
        {
          provide: WelcomeTutorialStore,
          useValue: { open, mode: () => null, stepIndex: () => 0 },
        },
        { provide: NavigationService, useValue: { goTo } },
      ],
    }).compileComponents();
    const fixture = TestBed.createComponent(WelcomeTutorialButtonComponent);
    await fixture.whenStable();

    const button: HTMLButtonElement = fixture.nativeElement.querySelector('button');
    expect(button.textContent).toContain('Par où commencer');
    button.click();

    expect(open).toHaveBeenCalledWith('home');
    expect(goTo).toHaveBeenCalledWith(IpperRoutes.WELCOME_TUTORIAL);
  });
});
