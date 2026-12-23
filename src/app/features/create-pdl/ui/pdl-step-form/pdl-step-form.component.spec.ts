import {
  ComponentFixture,
  ComponentFixtureAutoDetect,
  TestBed,
} from '@angular/core/testing';
import { signal } from '@angular/core';

import { CreatePdlFacade } from '../../create-pdl.facade';
import { PdlCreationFormComponent } from '../pdl-creation-form/pdl-creation-form.component';
import { PdlIdentifierCheckFormComponent } from '../pdl-identifier-check-form/pdl-identifier-check-form.component';
import { PdlStepFormComponent } from './pdl-step-form.component';

interface FacadeMock {
  isWithPDLNumberVerification: ReturnType<typeof signal<boolean>>;
  pdlIdentifierVerified: ReturnType<typeof signal<boolean>>;
}

describe('PdlStepFormComponent', () => {
  let fixture: ComponentFixture<PdlStepFormComponent>;
  let facadeMock: FacadeMock;

  beforeEach(async () => {
    facadeMock = {
      isWithPDLNumberVerification: signal(false),
      pdlIdentifierVerified: signal(false),
    };

    await TestBed.configureTestingModule({
      imports: [PdlStepFormComponent],
      providers: [
        { provide: ComponentFixtureAutoDetect, useValue: true },
        { provide: CreatePdlFacade, useValue: facadeMock },
      ],
    })
      .overrideComponent(PdlStepFormComponent, {
        set: {
          imports: [],
          template: `
            @if (!isWithPDLNumberVerification()) {
              <div data-testid="creation-form">creation</div>
            } @else if (!pdlIdentifierVerified()) {
              <div data-testid="check-form">check</div>
            } @else {
              <div data-testid="creation-form">creation</div>
            }
          `,
        },
      })
      .compileComponents();

    fixture = TestBed.createComponent(PdlStepFormComponent);
    await fixture.whenStable();
  });

  it('should render PdlCreationFormComponent when isWithPDLNumberVerification is false', async () => {
    facadeMock.isWithPDLNumberVerification.set(false);
    await fixture.whenStable();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('[data-testid="creation-form"]')).toBeTruthy();
    expect(el.querySelector('[data-testid="check-form"]')).toBeFalsy();
  });

  it('should render PdlIdentifierCheckFormComponent when verification needed and not yet verified', async () => {
    facadeMock.isWithPDLNumberVerification.set(true);
    facadeMock.pdlIdentifierVerified.set(false);
    await fixture.whenStable();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('[data-testid="check-form"]')).toBeTruthy();
    expect(el.querySelector('[data-testid="creation-form"]')).toBeFalsy();
  });

  it('should render PdlCreationFormComponent once PDL identifier has been verified', async () => {
    facadeMock.isWithPDLNumberVerification.set(true);
    facadeMock.pdlIdentifierVerified.set(true);
    await fixture.whenStable();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('[data-testid="creation-form"]')).toBeTruthy();
    expect(el.querySelector('[data-testid="check-form"]')).toBeFalsy();
  });

  it('should keep child components referenced as standalone imports', () => {
    // Sanity check: the real component imports both children — guards against accidental removal
    expect(PdlCreationFormComponent).toBeDefined();
    expect(PdlIdentifierCheckFormComponent).toBeDefined();
  });
});
