import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { ConsommationEauPdlFacade } from '../consommation-eau-pdl.facade';
import { ConsommationEauPdlComponent } from './consommation-eau-pdl.component';

describe('ConsommationEauPdlComponent', () => {
  it('should leave the edit mode when the screen is closed', () => {
    const leaveEditMode = vi.fn();
    TestBed.configureTestingModule({
      imports: [ConsommationEauPdlComponent],
      providers: [{ provide: ConsommationEauPdlFacade, useValue: { leaveEditMode } }],
    });
    TestBed.overrideComponent(ConsommationEauPdlComponent, {
      set: { imports: [], template: '' },
    });
    const fixture = TestBed.createComponent(ConsommationEauPdlComponent);
    expect(leaveEditMode).not.toHaveBeenCalled();

    fixture.destroy();

    expect(leaveEditMode).toHaveBeenCalledOnce();
  });
});
