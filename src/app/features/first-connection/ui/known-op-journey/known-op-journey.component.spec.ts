import {
  ComponentFixture,
  ComponentFixtureAutoDetect,
  TestBed,
} from '@angular/core/testing';
import { Injector, signal } from '@angular/core';
import { By } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import { form } from '@angular/forms/signals';
import {
  buildMockFacade,
  MockTunnelFacade,
} from '../../models/first-connection-tunnel.mock';
import { FirstConnectionTunnelFacade } from '../../first-connection-tunnel.facade';
import { KnownOpJourneyComponent } from './known-op-journey.component';

describe('KnownOpJourneyComponent', () => {
  let fixture: ComponentFixture<KnownOpJourneyComponent>;
  let mockFacade: MockTunnelFacade;

  async function setup(step = 1, isSuccess = false): Promise<void> {
    mockFacade = buildMockFacade();
    mockFacade.step.set(step);
    mockFacade.isSuccess.set(isSuccess);

    await TestBed.configureTestingModule({
      imports: [KnownOpJourneyComponent],
      providers: [
        { provide: ComponentFixtureAutoDetect, useValue: true },
        provideRouter([]),
        { provide: FirstConnectionTunnelFacade, useValue: mockFacade },
      ],
    }).compileComponents();

    mockFacade.cguForm = form(signal(false), {
      injector: TestBed.inject(Injector),
    });

    fixture = TestBed.createComponent(KnownOpJourneyComponent);
    await fixture.whenStable();
  }

  afterEach(() => TestBed.resetTestingModule());

  describe('step 1 - user account info', () => {
    beforeEach(() => setup(1));

    it('should render ipper-user-account-info', () => {
      const userInfo = fixture.debugElement.query(By.css('ipper-user-account-info'));
      expect(userInfo, 'should show user account info on step 1').not.toBeNull();
    });

    it('should not render other step components', () => {
      expect(
        fixture.debugElement.query(By.css('ipper-role-selection')),
        'role selection should not be rendered on step 1',
      ).toBeNull();
      expect(
        fixture.debugElement.query(By.css('ipper-first-connection-success')),
        'success should not be rendered on step 1',
      ).toBeNull();
    });
  });

  describe('step 2 - role selection', () => {
    beforeEach(() => setup(2));

    it('should render ipper-role-selection', () => {
      const roleSelection = fixture.debugElement.query(By.css('ipper-role-selection'));
      expect(roleSelection, 'should show role selection on step 2').not.toBeNull();
    });

    it('should not render other step components', () => {
      expect(
        fixture.debugElement.query(By.css('ipper-user-account-info')),
        'user account info should not be rendered on step 2',
      ).toBeNull();
      expect(
        fixture.debugElement.query(By.css('ipper-first-connection-success')),
        'success should not be rendered on step 2',
      ).toBeNull();
    });
  });

  describe('step 3 - children management', () => {
    beforeEach(() => setup(3));

    it('should render ipper-children-management', () => {
      const childrenManagement = fixture.debugElement.query(
        By.css('ipper-children-management'),
      );
      expect(
        childrenManagement,
        'should show children management on step 3',
      ).not.toBeNull();
    });

    it('should not render other step components', () => {
      expect(
        fixture.debugElement.query(By.css('ipper-role-selection')),
        'role selection should not be rendered on step 3',
      ).toBeNull();
      expect(
        fixture.debugElement.query(By.css('ipper-first-connection-success')),
        'success should not be rendered on step 3',
      ).toBeNull();
    });
  });

  describe('step 4 - success', () => {
    it('should show loader when isSuccess is false', async () => {
      await setup(4, false);

      const loader = fixture.debugElement.query(By.css('[role="status"]'));
      expect(loader, 'loader should be visible when waiting for success').not.toBeNull();

      const success = fixture.debugElement.query(
        By.css('ipper-first-connection-success'),
      );
      expect(success, 'success component should not be rendered yet').toBeNull();
    });

    it('should show success component when isSuccess is true', async () => {
      await setup(4, true);

      const success = fixture.debugElement.query(
        By.css('ipper-first-connection-success'),
      );
      expect(success, 'success component should be rendered').not.toBeNull();

      const loader = fixture.debugElement.query(By.css('[role="status"]'));
      expect(loader, 'loader should be hidden').toBeNull();
    });

    it('should transition from loader to success', async () => {
      await setup(4, false);

      expect(
        fixture.debugElement.query(By.css('[role="status"]')),
        'loader should be visible initially',
      ).not.toBeNull();

      mockFacade.isSuccess.set(true);
      await fixture.whenStable();

      expect(
        fixture.debugElement.query(By.css('ipper-first-connection-success')),
        'success should appear after isSuccess becomes true',
      ).not.toBeNull();
      expect(
        fixture.debugElement.query(By.css('[role="status"]')),
        'loader should disappear',
      ).toBeNull();
    });
  });

  describe('null op handling', () => {
    it('should not render any step when op is null', async () => {
      await setup(1);
      mockFacade.op.set(null);
      await fixture.whenStable();

      expect(
        fixture.debugElement.query(By.css('ipper-user-account-info')),
        'nothing should render when op is null',
      ).toBeNull();
    });
  });

  describe('step navigation', () => {
    it('should switch from step 1 to step 2', async () => {
      await setup(1);

      expect(
        fixture.debugElement.query(By.css('ipper-user-account-info')),
      ).not.toBeNull();

      mockFacade.step.set(2);
      await fixture.whenStable();

      expect(fixture.debugElement.query(By.css('ipper-user-account-info'))).toBeNull();
      expect(fixture.debugElement.query(By.css('ipper-role-selection'))).not.toBeNull();
    });
  });
});
