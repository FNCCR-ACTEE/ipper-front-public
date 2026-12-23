import {
  ComponentFixture,
  ComponentFixtureAutoDetect,
  TestBed,
} from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { OP } from '@domains/op/op.models';
import { USER_ROLE } from '@domains/authentication/authentication.models';
import { TooltipDirective } from '@shared/directives/tooltip.directive';
import { getButton, getHeading } from '@testing/test-helpers';
import {
  buildMockFacade,
  MockTunnelFacade,
  MOCK_PENDING_USER,
  MOCK_KNOWN_OP,
  MOCK_PUBLIC_OP_EXTERNAL,
  MOCK_PRIVATE_ENTITY_OP,
} from '../models/first-connection-tunnel.mock';
import { JourneyType } from '../models/first-connection-tunnel.models';
import { FirstConnectionTunnelFacade } from '../first-connection-tunnel.facade';
import { FirstConnectionTunnelComponent } from './first-connection-tunnel.component';

describe('FirstConnectionTunnelComponent', () => {
  let fixture: ComponentFixture<FirstConnectionTunnelComponent>;
  let nativeEl: HTMLElement;
  let mockFacade: MockTunnelFacade;

  async function setup(overrides?: {
    journeyType?: JourneyType;
    op?: OP | null;
  }): Promise<void> {
    mockFacade = buildMockFacade(overrides);
    vi.spyOn(mockFacade, 'goToNext');
    vi.spyOn(mockFacade, 'goToPrevious');
    vi.spyOn(mockFacade, 'activateAndAttachRole');
    vi.spyOn(mockFacade, 'logout');
    vi.spyOn(mockFacade, 'openOpSelection');
    vi.spyOn(mockFacade, 'contactSupport');

    await TestBed.configureTestingModule({
      imports: [FirstConnectionTunnelComponent],
      providers: [{ provide: ComponentFixtureAutoDetect, useValue: true }],
    })
      .overrideComponent(FirstConnectionTunnelComponent, {
        set: {
          providers: [{ provide: FirstConnectionTunnelFacade, useValue: mockFacade }],
        },
      })
      .compileComponents();

    fixture = TestBed.createComponent(FirstConnectionTunnelComponent);
    await fixture.whenStable();
    nativeEl = fixture.nativeElement;
  }

  const getFooter = (): HTMLElement | null =>
    nativeEl.querySelector('[aria-label="Actions du tunnel"]');
  const getStepper = (): HTMLElement | null =>
    nativeEl.querySelector('nav[aria-label="Étapes du parcours"]');

  afterEach(() => TestBed.resetTestingModule());

  describe('known_op journey', () => {
    beforeEach(() => setup({ journeyType: 'known_op', op: MOCK_KNOWN_OP }));

    it('should create', () => {
      expect(fixture.componentInstance).toBeTruthy();
    });

    it('should render the known-op journey component', () => {
      expect(
        nativeEl.querySelector('ipper-known-op-journey'),
        'ipper-known-op-journey should be rendered',
      ).not.toBeNull();
    });

    it('should not render other journey components', () => {
      expect(
        nativeEl.querySelector('ipper-unknown-public-op'),
        'ipper-unknown-public-op should not be rendered',
      ).toBeNull();
      expect(
        nativeEl.querySelector('ipper-private-entity-journey'),
        'ipper-private-entity-journey should not be rendered',
      ).toBeNull();
    });

    it('should display the IPPER logo as the page heading', () => {
      const logo = getHeading(nativeEl, 1)?.querySelector('img');
      expect(logo?.getAttribute('alt'), 'should name the heading with the logo').toBe(
        'IPPER',
      );
      expect(logo?.getAttribute('src'), 'should load the logo').toContain(
        'images/logo.svg',
      );
    });

    it('should display the stepper with the current step', () => {
      const stepper = getStepper();
      expect(stepper, 'stepper should be visible').not.toBeNull();
      expect(stepper?.querySelector('[aria-current="step"]')?.textContent).toContain(
        'Votre identité',
      );
    });

    it('should call goToStep when a done step is selected in the stepper', async () => {
      vi.spyOn(mockFacade, 'goToStep');
      // Sans OP, le contenu de l'étape n'est pas rendu : seul le stepper nous intéresse.
      mockFacade.op.set(null);
      mockFacade.step.set(2);
      await fixture.whenStable();

      getButton(nativeEl, 'Revenir à l’étape 1 : Votre identité')?.click();
      await fixture.whenStable();

      expect(mockFacade.goToStep).toHaveBeenCalledWith(1);
    });

    it('should hide the stepper when isStepperShown is false', async () => {
      mockFacade.isStepperShown.set(false);
      await fixture.whenStable();

      expect(getStepper(), 'stepper should be hidden').toBeNull();
    });

    it('should display user email', () => {
      expect(nativeEl.textContent, 'should display mock user email').toContain(
        MOCK_PENDING_USER.email,
      );
    });

    it('should show the footer with step flow', () => {
      const footer = getFooter();
      expect(footer, 'footer should be visible for known_op journey').not.toBeNull();
    });

    it('should show Suivant button on step 1', () => {
      const suivantButton = getButton(nativeEl, 'Suivant');
      expect(suivantButton, 'Suivant button should be visible').not.toBeNull();
    });

    it('should not show Précédent button on step 1', () => {
      const precedentButton = getButton(nativeEl, 'Précédent');
      expect(precedentButton, 'Précédent button should be hidden on step 1').toBeNull();
    });

    it('should call goToNext when Suivant is clicked', async () => {
      getButton(nativeEl, 'Suivant')?.click();
      await fixture.whenStable();

      expect(mockFacade.goToNext).toHaveBeenCalled();
    });

    it('should show Précédent when canGoBack is true', async () => {
      mockFacade.canGoBack.set(true);
      await fixture.whenStable();

      const precedentButton = getButton(nativeEl, 'Précédent');
      expect(precedentButton, 'Précédent button should be visible').not.toBeNull();
    });

    it('should call goToPrevious when Précédent is clicked', async () => {
      mockFacade.canGoBack.set(true);
      await fixture.whenStable();

      getButton(nativeEl, 'Précédent')?.click();
      await fixture.whenStable();

      expect(mockFacade.goToPrevious).toHaveBeenCalled();
    });

    it('should show Valider button on last actionable step', async () => {
      mockFacade.isLastActionableStep.set(true);
      await fixture.whenStable();

      const validerButton = getButton(nativeEl, 'Valider');
      expect(validerButton, 'button should say Valider').not.toBeNull();
    });

    it('should call activateAndAttachRole when Valider is clicked', async () => {
      mockFacade.isLastActionableStep.set(true);
      mockFacade.canValidate.set(true);
      await fixture.whenStable();

      getButton(nativeEl, 'Valider')?.click();
      await fixture.whenStable();

      expect(mockFacade.activateAndAttachRole).toHaveBeenCalled();
    });

    it('should disable Valider while the submission is in progress', async () => {
      mockFacade.isLastActionableStep.set(true);
      mockFacade.canValidate.set(true);
      mockFacade.isSubmitting.set(true);
      await fixture.whenStable();

      const validerButton = getButton(nativeEl, 'Valider') as HTMLButtonElement | null;
      expect(validerButton?.disabled, 'Valider should be disabled while submitting').toBe(
        true,
      );
      expect(validerButton?.getAttribute('aria-busy')).toBe('true');
    });

    it('should not call activateAndAttachRole twice when Valider is clicked again while submitting', async () => {
      mockFacade.isLastActionableStep.set(true);
      mockFacade.canValidate.set(true);
      await fixture.whenStable();

      getButton(nativeEl, 'Valider')?.click();
      await fixture.whenStable();

      mockFacade.isSubmitting.set(true);
      await fixture.whenStable();

      getButton(nativeEl, 'Valider')?.click();
      await fixture.whenStable();

      expect(mockFacade.activateAndAttachRole).toHaveBeenCalledTimes(1);
    });

    it('should hide footer on last step', async () => {
      mockFacade.isLastStep.set(true);
      await fixture.whenStable();

      const footer = getFooter();
      expect(footer, 'footer should be hidden on last step').toBeNull();
    });

    describe('action button tooltip', () => {
      function getActionTooltip(): TooltipDirective | null {
        const el = fixture.debugElement.query(By.css('.tunnel-action-tooltip'));
        return el ? el.injector.get(TooltipDirective) : null;
      }

      it('should show "Vous devez choisir un rôle" on disabled Valider when no role is selected', async () => {
        mockFacade.isLastActionableStep.set(true);
        mockFacade.canValidate.set(false);
        mockFacade.selectedRole.set(null);
        await fixture.whenStable();

        const tooltip = getActionTooltip();
        expect(tooltip).not.toBeNull();
        expect(tooltip?.content()).toBe('Vous devez choisir un rôle');
        expect(tooltip?.disabled()).toBe(false);
      });

      it('should show the CGU tooltip on disabled Valider when a role is selected but CGU not accepted', async () => {
        mockFacade.isLastActionableStep.set(true);
        mockFacade.canValidate.set(false);
        mockFacade.selectedRole.set(USER_ROLE.ADMIN);
        mockFacade.cguAccepted.set(false);
        await fixture.whenStable();

        const tooltip = getActionTooltip();
        expect(tooltip?.content()).toBe('Vous devez accepter les conditions générales');
        expect(tooltip?.disabled()).toBe(false);
      });

      it('should disable the tooltip when Valider is enabled', async () => {
        mockFacade.isLastActionableStep.set(true);
        mockFacade.canValidate.set(true);
        mockFacade.selectedRole.set(USER_ROLE.ADMIN);
        mockFacade.cguAccepted.set(true);
        await fixture.whenStable();

        const tooltip = getActionTooltip();
        expect(tooltip?.content()).toBe('');
        expect(tooltip?.disabled()).toBe(true);
      });

      it('should show "Vous devez choisir un rôle" on disabled Suivant when no role is selected', async () => {
        mockFacade.isLastActionableStep.set(false);
        mockFacade.canProceed.set(false);
        mockFacade.selectedRole.set(null);
        await fixture.whenStable();

        const tooltip = getActionTooltip();
        expect(tooltip?.content()).toBe('Vous devez choisir un rôle');
        expect(tooltip?.disabled()).toBe(false);
      });

      it('should display the tooltip element in the DOM on mouseenter of the disabled action button', async () => {
        mockFacade.isLastActionableStep.set(true);
        mockFacade.canValidate.set(false);
        mockFacade.selectedRole.set(null);
        await fixture.whenStable();

        const span = nativeEl.querySelector('.tunnel-action-tooltip') as HTMLElement;
        expect(span).not.toBeNull();
        expect(span.classList.contains('tunnel-action-tooltip--disabled')).toBe(true);
        span.dispatchEvent(new MouseEvent('mouseenter'));
        await new Promise((resolve) => setTimeout(resolve, 500));
        await fixture.whenStable();

        const tooltipEl = document.querySelector('.actee-tooltip');
        expect(tooltipEl, 'tooltip element should be in the DOM').not.toBeNull();
        expect(tooltipEl?.textContent).toContain('Vous devez choisir un rôle');

        span.dispatchEvent(new MouseEvent('mouseleave'));
        await new Promise((resolve) => setTimeout(resolve, 300));
        await fixture.whenStable();
        expect(document.querySelector('.actee-tooltip')).toBeNull();
      });
    });

    it('should hide the footer on last step', async () => {
      mockFacade.isLastStep.set(true);
      await fixture.whenStable();

      expect(getFooter(), 'footer should be hidden on success step').toBeNull();
    });

    it('should show Terminer button on last step', async () => {
      mockFacade.isLastStep.set(true);
      await fixture.whenStable();

      const terminerButton = getButton(nativeEl, 'Terminer');
      expect(terminerButton, 'Terminer button should be visible').not.toBeNull();
    });

    it('should call openOpSelection when Terminer is clicked', async () => {
      mockFacade.isLastStep.set(true);
      await fixture.whenStable();

      getButton(nativeEl, 'Terminer')?.click();
      await fixture.whenStable();

      expect(mockFacade.openOpSelection).toHaveBeenCalled();
    });
  });

  describe('public_op_external journey', () => {
    beforeEach(() =>
      setup({ journeyType: 'public_op_external', op: MOCK_PUBLIC_OP_EXTERNAL }),
    );

    it('should render the unknown-public-op component', () => {
      expect(
        nativeEl.querySelector('ipper-unknown-public-op'),
        'ipper-unknown-public-op should be rendered',
      ).not.toBeNull();
    });

    it('should not render other journey components', () => {
      expect(
        nativeEl.querySelector('ipper-known-op-journey'),
        'ipper-known-op-journey should not be rendered',
      ).toBeNull();
      expect(
        nativeEl.querySelector('ipper-private-entity-journey'),
        'ipper-private-entity-journey should not be rendered',
      ).toBeNull();
    });

    it('should not show the footer', () => {
      const footer = getFooter();
      expect(footer, 'footer should not be visible for public_op_external').toBeNull();
    });
  });

  describe('private_entity journey', () => {
    beforeEach(() =>
      setup({ journeyType: 'private_entity', op: MOCK_PRIVATE_ENTITY_OP }),
    );

    it('should render the private-entity-journey component', () => {
      expect(
        nativeEl.querySelector('ipper-private-entity-journey'),
        'ipper-private-entity-journey should be rendered',
      ).not.toBeNull();
    });

    it('should not render other journey components', () => {
      expect(
        nativeEl.querySelector('ipper-known-op-journey'),
        'ipper-known-op-journey should not be rendered',
      ).toBeNull();
      expect(
        nativeEl.querySelector('ipper-unknown-public-op'),
        'ipper-unknown-public-op should not be rendered',
      ).toBeNull();
    });

    it('should not show the footer', () => {
      const footer = getFooter();
      expect(footer, 'footer should not be visible for private_entity').toBeNull();
    });
  });

  describe('logout', () => {
    beforeEach(() => setup({ journeyType: 'known_op', op: MOCK_KNOWN_OP }));

    it('should call logout when Se déconnecter is clicked', async () => {
      getButton(nativeEl, 'Se déconnecter')?.click();
      await fixture.whenStable();

      expect(mockFacade.logout).toHaveBeenCalled();
    });
  });
});
