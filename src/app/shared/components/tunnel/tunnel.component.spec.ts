import {
  ComponentFixture,
  ComponentFixtureAutoDetect,
  TestBed,
} from '@angular/core/testing';
import { Component } from '@angular/core';
import { By } from '@angular/platform-browser';

import { TunnelComponent } from './tunnel.component';
import { HeaderTunnelComponent } from './header-tunnel.component';
import { FooterTunnelDirective } from './footer-tunnel.directive';

@Component({
  selector: 'ipper-test-tunnel-host',
  imports: [TunnelComponent, HeaderTunnelComponent, FooterTunnelDirective],
  template: `
    <ipper-tunnel>
      <ipper-header-tunnel [currentStep]="1" [totalSteps]="3">
        <span>Header Content</span>
      </ipper-header-tunnel>

      <p>Main Content</p>

      <ipper-footer-tunnel>
        <button>Précédent</button>
        <button>Suivant</button>
      </ipper-footer-tunnel>
    </ipper-tunnel>
  `,
})
class TestHostComponent {}

describe('TunnelComponent', () => {
  let fixture: ComponentFixture<TestHostComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [
        TunnelComponent,
        HeaderTunnelComponent,
        FooterTunnelDirective,
        TestHostComponent,
      ],
      providers: [{ provide: ComponentFixtureAutoDetect, useValue: true }],
    }).compileComponents();

    fixture = TestBed.createComponent(TestHostComponent);
    await fixture.whenStable();
  });

  describe('Content Projection', () => {
    it('should project header-tunnel component', () => {
      const header = fixture.debugElement.query(By.directive(HeaderTunnelComponent));
      expect(header).toBeTruthy();
      expect(header.nativeElement.textContent).toContain('Header Content');
    });

    it('should project main content', () => {
      const mainContent = fixture.debugElement.query(By.css('p'));
      expect(mainContent.nativeElement.textContent).toBe('Main Content');
    });

    it('should project footer-tunnel directive', () => {
      const footer = fixture.debugElement.query(By.directive(FooterTunnelDirective));
      expect(footer).toBeTruthy();

      const buttons = footer.queryAll(By.css('button'));
      expect(buttons.length).toBe(2);
      expect(buttons[0].nativeElement.textContent).toBe('Précédent');
      expect(buttons[1].nativeElement.textContent).toBe('Suivant');
    });
  });
});
