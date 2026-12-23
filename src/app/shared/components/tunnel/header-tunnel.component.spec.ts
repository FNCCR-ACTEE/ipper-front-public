import {
  ComponentFixture,
  ComponentFixtureAutoDetect,
  TestBed,
} from '@angular/core/testing';
import { Component, inputBinding, signal } from '@angular/core';
import { By } from '@angular/platform-browser';

import { HeaderTunnelComponent } from './header-tunnel.component';

// Test host component for content projection and input testing
@Component({
  selector: 'ipper-test-header-tunnel-host',
  imports: [HeaderTunnelComponent],
  template: `
    <ipper-header-tunnel [currentStep]="currentStep()" [totalSteps]="totalSteps()">
      <div class="test-content">Test Header Content</div>
    </ipper-header-tunnel>
  `,
})
class TestHostComponent {
  currentStep = signal(1);
  totalSteps = signal(3);
}

// Host component for testing edge cases
@Component({
  selector: 'ipper-test-header-tunnel-default-host',
  imports: [HeaderTunnelComponent],
  template: `
    <ipper-header-tunnel>
      <div class="default-content">Default Header Content</div>
    </ipper-header-tunnel>
  `,
})
class TestHostDefaultComponent {}

describe('HeaderTunnelComponent', () => {
  let component: HeaderTunnelComponent;
  let fixture: ComponentFixture<HeaderTunnelComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HeaderTunnelComponent, TestHostComponent, TestHostDefaultComponent],
      providers: [{ provide: ComponentFixtureAutoDetect, useValue: true }],
    }).compileComponents();

    fixture = TestBed.createComponent(HeaderTunnelComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  describe('Component Creation', () => {
    it('should create', async () => {
      expect(component).toBeTruthy();
    });

    it('should have default input values', async () => {
      expect(component.currentStep()).toBe(1);
      expect(component.totalSteps()).toBe(1);
    });

    it('should initialize stepWidth computed signal', async () => {
      expect(component.stepWidth).toBeDefined();
      expect(typeof component.stepWidth).toBe('function');
    });
  });

  describe('Input Signals', () => {
    it('should accept currentStep input', async () => {
      // Test with ComponentRef for signal inputs
      const testFixture = TestBed.createComponent(HeaderTunnelComponent);
      const testComponent = testFixture.componentInstance;

      testFixture.componentRef.setInput('currentStep', 2);
      await testFixture.whenStable();

      expect(testComponent.currentStep()).toBe(2);
    });

    it('should accept totalSteps input', async () => {
      const testFixture = TestBed.createComponent(HeaderTunnelComponent);
      const testComponent = testFixture.componentInstance;

      testFixture.componentRef.setInput('totalSteps', 5);
      await testFixture.whenStable();

      expect(testComponent.totalSteps()).toBe(5);
    });

    it('should handle zero values', async () => {
      const testFixture = TestBed.createComponent(HeaderTunnelComponent);
      const testComponent = testFixture.componentInstance;

      testFixture.componentRef.setInput('currentStep', 0);
      testFixture.componentRef.setInput('totalSteps', 0);
      await testFixture.whenStable();

      expect(testComponent.currentStep()).toBe(0);
      expect(testComponent.totalSteps()).toBe(0);
    });

    it('should handle large numbers', async () => {
      const testFixture = TestBed.createComponent(HeaderTunnelComponent);
      const testComponent = testFixture.componentInstance;

      testFixture.componentRef.setInput('currentStep', 99);
      testFixture.componentRef.setInput('totalSteps', 100);
      await testFixture.whenStable();

      expect(testComponent.currentStep()).toBe(99);
      expect(testComponent.totalSteps()).toBe(100);
    });
  });

  describe('Step Width Calculation', () => {
    it('should return 100% when totalSteps is 0', async () => {
      const testFixture = TestBed.createComponent(HeaderTunnelComponent);
      const testComponent = testFixture.componentInstance;

      testFixture.componentRef.setInput('totalSteps', 0);
      await testFixture.whenStable();

      expect(testComponent.stepWidth()).toBe('100%');
    });

    it('should calculate correct percentage for step 1 of 3', async () => {
      const testFixture = TestBed.createComponent(HeaderTunnelComponent);
      const testComponent = testFixture.componentInstance;

      testFixture.componentRef.setInput('currentStep', 1);
      testFixture.componentRef.setInput('totalSteps', 3);
      await testFixture.whenStable();

      expect(testComponent.stepWidth()).toBe('33.333333333333336%');
    });

    it('should calculate correct percentage for step 2 of 3', async () => {
      const testFixture = TestBed.createComponent(HeaderTunnelComponent);
      const testComponent = testFixture.componentInstance;

      testFixture.componentRef.setInput('currentStep', 2);
      testFixture.componentRef.setInput('totalSteps', 3);
      await testFixture.whenStable();

      expect(testComponent.stepWidth()).toBe('66.66666666666667%');
    });

    it('should calculate correct percentage for completed steps', async () => {
      const testFixture = TestBed.createComponent(HeaderTunnelComponent);
      const testComponent = testFixture.componentInstance;

      testFixture.componentRef.setInput('currentStep', 3);
      testFixture.componentRef.setInput('totalSteps', 3);
      await testFixture.whenStable();

      expect(testComponent.stepWidth()).toBe('100%');
    });

    it('should handle step 1 of 1 (single step)', async () => {
      const testFixture = TestBed.createComponent(HeaderTunnelComponent);
      const testComponent = testFixture.componentInstance;

      testFixture.componentRef.setInput('currentStep', 1);
      testFixture.componentRef.setInput('totalSteps', 1);
      await testFixture.whenStable();

      expect(testComponent.stepWidth()).toBe('100%');
    });

    it('should handle step beyond total steps', async () => {
      const testFixture = TestBed.createComponent(HeaderTunnelComponent);
      const testComponent = testFixture.componentInstance;

      testFixture.componentRef.setInput('currentStep', 5);
      testFixture.componentRef.setInput('totalSteps', 3);
      await testFixture.whenStable();

      // Should calculate as if currentStep is 5 (even if beyond totalSteps)
      const result = testComponent.stepWidth();
      const percentage = parseFloat(result.replace('%', ''));
      expect(percentage).toBeCloseTo(166.66666666666666, 10);
    });

    it('should reactively update when inputs change', async () => {
      const testFixture = TestBed.createComponent(HeaderTunnelComponent);
      const testComponent = testFixture.componentInstance;

      testFixture.componentRef.setInput('currentStep', 1);
      testFixture.componentRef.setInput('totalSteps', 4);
      await testFixture.whenStable();

      expect(testComponent.stepWidth()).toBe('25%');

      // Change current step
      testFixture.componentRef.setInput('currentStep', 2);
      await testFixture.whenStable();

      expect(testComponent.stepWidth()).toBe('50%');

      // Change total steps
      testFixture.componentRef.setInput('totalSteps', 2);
      await testFixture.whenStable();

      expect(testComponent.stepWidth()).toBe('100%');
    });
  });

  describe('Template Structure', () => {
    it('should render header tunnel wrapper', async () => {
      const wrapper = fixture.debugElement.query(By.css('.header-tunnel-wrapper'));
      expect(wrapper).toBeTruthy();
    });

    it('should render header tunnel content area', async () => {
      const content = fixture.debugElement.query(By.css('.header-tunnel-content'));
      expect(content).toBeTruthy();
    });

    it('should render stepper element', async () => {
      const stepper = fixture.debugElement.query(By.css('.stepper'));
      expect(stepper).toBeTruthy();
    });

    it('should render step progress bar', async () => {
      const step = fixture.debugElement.query(By.css('.step'));
      expect(step).toBeTruthy();
    });

    it('should have ng-content for content projection', async () => {
      const content = fixture.debugElement.query(By.css('.header-tunnel-content'));
      expect(content).toBeTruthy();
      // ng-content is a placeholder that doesn't appear in rendered HTML
      expect(content.nativeElement).toBeTruthy();
    });
  });

  describe('Style Binding', () => {
    it('should bind stepWidth to step element width style', async () => {
      const testFixture = TestBed.createComponent(HeaderTunnelComponent);
      const testComponent = testFixture.componentInstance;

      testFixture.componentRef.setInput('currentStep', 2);
      testFixture.componentRef.setInput('totalSteps', 4);
      await testFixture.whenStable();

      const step = testFixture.debugElement.query(By.css('.step'));
      const expectedWidth = testComponent.stepWidth();

      expect(step.nativeElement.style.width).toBe(expectedWidth);
    });

    it('should update style when stepWidth changes', async () => {
      const testFixture = TestBed.createComponent(HeaderTunnelComponent);

      testFixture.componentRef.setInput('currentStep', 1);
      testFixture.componentRef.setInput('totalSteps', 2);
      await testFixture.whenStable();

      const step = testFixture.debugElement.query(By.css('.step'));
      expect(step.nativeElement.style.width).toBe('50%');

      // Update to next step
      testFixture.componentRef.setInput('currentStep', 2);
      await testFixture.whenStable();

      expect(step.nativeElement.style.width).toBe('100%');
    });
  });

  describe('Content Projection', () => {
    let hostFixture: ComponentFixture<TestHostComponent>;
    let hostComponent: TestHostComponent;

    beforeEach(async () => {
      hostFixture = TestBed.createComponent(TestHostComponent);
      hostComponent = hostFixture.componentInstance;
      await hostFixture.whenStable();
    });

    it('should project content into header tunnel content area', async () => {
      const projectedContent = hostFixture.debugElement.query(By.css('.test-content'));
      expect(projectedContent).toBeTruthy();
      expect(projectedContent.nativeElement.textContent.trim()).toBe(
        'Test Header Content',
      );
    });

    it('should maintain content projection structure', async () => {
      const headerTunnel = hostFixture.debugElement.query(By.css('ipper-header-tunnel'));
      const wrapper = hostFixture.debugElement.query(By.css('.header-tunnel-wrapper'));

      expect(headerTunnel).toBeTruthy();
      expect(wrapper).toBeTruthy();
      expect(wrapper.parent).toEqual(headerTunnel);
    });

    it('should work with inputs from host component', async () => {
      hostComponent.currentStep.set(2);
      hostComponent.totalSteps.set(4);
      await hostFixture.whenStable();

      const headerTunnelComponent = hostFixture.debugElement.query(
        By.css('ipper-header-tunnel'),
      ).componentInstance;
      expect(headerTunnelComponent.stepWidth()).toBe('50%');
    });

    it('should update when host component inputs change', async () => {
      const step = hostFixture.debugElement.query(By.css('.step'));
      // Comparaison numérique : Chrome arrondit la sérialisation CSS à 6
      // chiffres significatifs, jsdom conserve la valeur brute.
      expect(parseFloat(step.nativeElement.style.width)).toBeCloseTo(100 / 3, 4); // 1 of 3

      hostComponent.currentStep.set(3);
      await hostFixture.whenStable();

      expect(step.nativeElement.style.width).toBe('100%'); // 3 of 3
    });
  });

  describe('Default Values Behavior', () => {
    let defaultHostFixture: ComponentFixture<TestHostDefaultComponent>;

    beforeEach(async () => {
      defaultHostFixture = TestBed.createComponent(TestHostDefaultComponent);
      await defaultHostFixture.whenStable();
    });

    it('should use default values when no inputs provided', async () => {
      const headerTunnelComponent = defaultHostFixture.debugElement.query(
        By.css('ipper-header-tunnel'),
      ).componentInstance;

      expect(headerTunnelComponent.currentStep()).toBe(1);
      expect(headerTunnelComponent.totalSteps()).toBe(1);
      expect(headerTunnelComponent.stepWidth()).toBe('100%');
    });

    it('should render with default step width styling', async () => {
      const step = defaultHostFixture.debugElement.query(By.css('.step'));
      expect(step.nativeElement.style.width).toBe('100%');
    });
  });

  describe('Edge Cases', () => {
    it('should handle negative currentStep', async () => {
      const testFixture = TestBed.createComponent(HeaderTunnelComponent);
      const testComponent = testFixture.componentInstance;

      testFixture.componentRef.setInput('currentStep', -1);
      testFixture.componentRef.setInput('totalSteps', 3);
      await testFixture.whenStable();

      expect(testComponent.currentStep()).toBe(-1);
      expect(testComponent.stepWidth()).toBe('-33.333333333333336%');
    });

    it('should handle negative totalSteps', async () => {
      const testFixture = TestBed.createComponent(HeaderTunnelComponent);
      const testComponent = testFixture.componentInstance;

      testFixture.componentRef.setInput('currentStep', 1);
      testFixture.componentRef.setInput('totalSteps', -2);
      await testFixture.whenStable();

      expect(testComponent.totalSteps()).toBe(-2);
      expect(testComponent.stepWidth()).toBe('-50%');
    });

    it('should handle decimal values', async () => {
      const testFixture = TestBed.createComponent(HeaderTunnelComponent);
      const testComponent = testFixture.componentInstance;

      testFixture.componentRef.setInput('currentStep', 1.5);
      testFixture.componentRef.setInput('totalSteps', 2.5);
      await testFixture.whenStable();

      expect(testComponent.currentStep()).toBe(1.5);
      expect(testComponent.totalSteps()).toBe(2.5);
      expect(testComponent.stepWidth()).toBe('60%');
    });
  });

  describe('Signal Reactivity', () => {
    it('should be reactive to input signal changes', async () => {
      const testFixture = TestBed.createComponent(HeaderTunnelComponent);
      const testComponent = testFixture.componentInstance;

      testFixture.componentRef.setInput('currentStep', 1);
      testFixture.componentRef.setInput('totalSteps', 4);
      await testFixture.whenStable();

      // Initial step width
      expect(testComponent.stepWidth()).toBe('25%');

      // Change input and verify reactivity
      testFixture.componentRef.setInput('currentStep', 3);
      await testFixture.whenStable();

      expect(testComponent.stepWidth()).toBe('75%');
    });

    it('should maintain computed signal consistency', async () => {
      const testFixture = TestBed.createComponent(HeaderTunnelComponent);
      const testComponent = testFixture.componentInstance;

      testFixture.componentRef.setInput('currentStep', 3);
      testFixture.componentRef.setInput('totalSteps', 6);
      await testFixture.whenStable();

      // Multiple calls should return same value
      const width1 = testComponent.stepWidth();
      const width2 = testComponent.stepWidth();
      const width3 = testComponent.stepWidth();

      expect(width1).toBe(width2);
      expect(width2).toBe(width3);
      expect(width1).toBe('50%');
    });
  });

  describe('Component Lifecycle', () => {
    it('should initialize properly', async () => {
      const newFixture = TestBed.createComponent(HeaderTunnelComponent);
      await newFixture.whenStable();

      expect(newFixture.componentInstance).toBeTruthy();
      newFixture.destroy();
    });

    it('should destroy properly', async () => {
      expect(() => {
        fixture.destroy();
      }).not.toThrow();
    });

    it('should handle multiple create/destroy cycles', async () => {
      for (let i = 0; i < 3; i++) {
        const testFixture = TestBed.createComponent(HeaderTunnelComponent);
        await testFixture.whenStable();

        expect(testFixture.componentInstance).toBeTruthy();
        testFixture.destroy();
      }
    });
  });

  describe('CSS Classes', () => {
    it('should apply correct CSS classes', async () => {
      const wrapper = fixture.debugElement.query(By.css('.header-tunnel-wrapper'));
      const content = fixture.debugElement.query(By.css('.header-tunnel-content'));
      const stepper = fixture.debugElement.query(By.css('.stepper'));
      const step = fixture.debugElement.query(By.css('.step'));

      expect(wrapper.nativeElement.classList).toContain('header-tunnel-wrapper');
      expect(content.nativeElement.classList).toContain('header-tunnel-content');
      expect(stepper.nativeElement.classList).toContain('stepper');
      expect(step.nativeElement.classList).toContain('step');
    });
  });

  describe('Stepper bar option', () => {
    it('should show the stepper bar by default', () => {
      expect(fixture.debugElement.query(By.css('.stepper'))).toBeTruthy();
      expect(
        fixture.debugElement.query(By.css('.header-tunnel-wrapper--bordered')),
      ).toBeNull();
    });

    it('should hide the stepper bar and add a bottom border when disabled', async () => {
      const testFixture = TestBed.createComponent(HeaderTunnelComponent, {
        bindings: [inputBinding('showStepperBar', () => false)],
      });
      await testFixture.whenStable();

      expect(testFixture.debugElement.query(By.css('.stepper'))).toBeNull();
      expect(
        testFixture.debugElement.query(By.css('.header-tunnel-wrapper--bordered')),
      ).toBeTruthy();
    });
  });
});
