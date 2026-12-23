import type { Mock } from 'vitest';
import {
  ComponentFixture,
  ComponentFixtureAutoDetect,
  TestBed,
} from '@angular/core/testing';
import { signal } from '@angular/core';

import { OP, OpFavorite, TypeOP } from '@domains/op/op.models';
import { CollectivitesAdherentesFacade } from '@features/collectivites-adherentes/collectivites-adherentes.facade';
import { ScenarioCollectivitesAdherentes } from '@features/collectivites-adherentes/collectivites-adherentes.scenario';
import { OpSelectorFacade } from '../op-selector.facade';
import { OpSelectorComponent } from './op-selector.component';

describe('OpSelectorComponent', () => {
  let component: OpSelectorComponent;
  let fixture: ComponentFixture<OpSelectorComponent>;
  let facadeMock: {
    setSearchQuery: Mock;
    clearSearch: Mock;
    close: Mock;
    openFavoriteSelection: Mock;
    selectOp: Mock;
    isOpened: ReturnType<typeof signal<boolean>>;
    isNavigationMinimized: ReturnType<typeof signal<boolean>>;
    searchQuery: ReturnType<typeof signal<string>>;
    selectedOp: ReturnType<typeof signal<OP | null>>;
    selectedOpId: ReturnType<typeof signal<string | null>>;
    opFavoriteListLength: ReturnType<typeof signal<number>>;
    opList: ReturnType<typeof signal<OP[] | OpFavorite[]>>;
  };
  const scenario = signal<ScenarioCollectivitesAdherentes | null>(null);
  const collectivitesAdherentesFacadeMock = {
    scenario,
    organisme: signal('Organisation Alpha'),
    adminCount: signal(1),
    otherUsersCount: signal(0),
    collectivitesCount: signal(34),
    invitations: signal([]),
    isNotifying: signal(false),
    openDeclaration: vi.fn(),
    notifyAdmins: vi.fn(),
    proposeAdmin: vi.fn(),
    contactSupport: vi.fn(),
    trackInvitations: vi.fn(),
    refresh: vi.fn(),
  };

  const mockOpList: OP[] = [
    { id: '1', nom: 'Organisation Alpha', typeOp: TypeOP.COMMUNE, children: [] },
    { id: '2', nom: 'Organisation Beta', typeOp: TypeOP.CC, children: [] },
  ];

  beforeEach(async () => {
    scenario.set(null);
    facadeMock = {
      setSearchQuery: vi.fn().mockName('OpSelectorFacade.setSearchQuery'),
      clearSearch: vi.fn().mockName('OpSelectorFacade.clearSearch'),
      close: vi.fn().mockName('OpSelectorFacade.close'),
      openFavoriteSelection: vi.fn().mockName('OpSelectorFacade.openFavoriteSelection'),
      selectOp: vi.fn().mockName('OpSelectorFacade.selectOp'),
      isOpened: signal(false),
      isNavigationMinimized: signal(false),
      searchQuery: signal(''),
      selectedOp: signal(null),
      selectedOpId: signal('1'),
      opFavoriteListLength: signal(2),
      opList: signal(mockOpList),
    };

    await TestBed.configureTestingModule({
      imports: [OpSelectorComponent],
      providers: [{ provide: ComponentFixtureAutoDetect, useValue: true }],
    })
      .overrideComponent(OpSelectorComponent, {
        set: {
          providers: [
            { provide: OpSelectorFacade, useValue: facadeMock },
            {
              provide: CollectivitesAdherentesFacade,
              useValue: collectivitesAdherentesFacadeMock,
            },
          ],
        },
      })
      .compileComponents();

    fixture = TestBed.createComponent(OpSelectorComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  describe('Component Creation', () => {
    it('should create', () => {
      expect(component).toBeTruthy();
    });
  });

  describe('template bindings', () => {
    const getRenderedOpItems = async (): Promise<string[]> => {
      await fixture.whenStable();
      const items = fixture.nativeElement.querySelectorAll('actee-dropover-item');
      return Array.from(items).map((el) => (el as HTMLElement).textContent?.trim() ?? '');
    };

    it('should display op list from facade', async () => {
      const items = await getRenderedOpItems();

      expect(items.length).toBe(2);
      expect(items).toEqual(['Organisation Alpha', 'Organisation Beta']);
    });

    it('should display favorite count from facade', () => {
      const title = fixture.nativeElement.querySelector('.op-selector-title');

      expect(title.textContent).toContain('(2)');
    });

    it('should apply opened class when isOpened is true', async () => {
      facadeMock.isOpened.set(true);
      await fixture.whenStable();

      const selector = fixture.nativeElement.querySelector('.op-selector');

      expect(selector.classList.contains('opened')).toBe(true);
    });

    it('should apply minimized class when isNavigationMinimized is true', async () => {
      facadeMock.isNavigationMinimized.set(true);
      await fixture.whenStable();

      const selector = fixture.nativeElement.querySelector('.op-selector');

      expect(selector.classList.contains('minimized')).toBe(true);
    });
  });

  describe('collectivités adhérentes', () => {
    const query = (selector: string): HTMLElement | null =>
      fixture.nativeElement.querySelector(selector);

    beforeEach(async () => {
      collectivitesAdherentesFacadeMock.refresh.mockClear();
      facadeMock.isOpened.set(true);
      await fixture.whenStable();
    });

    it('should show nothing and keep the status untouched while closed', async () => {
      collectivitesAdherentesFacadeMock.refresh.mockClear();
      facadeMock.isOpened.set(false);
      scenario.set(ScenarioCollectivitesAdherentes.DECLARED_ADMIN);
      await fixture.whenStable();

      expect(query('.barre')).toBeNull();
      expect(query('.encart')).toBeNull();
      expect(collectivitesAdherentesFacadeMock.refresh).not.toHaveBeenCalled();
    });

    it('should reload the status each time it opens', async () => {
      expect(collectivitesAdherentesFacadeMock.refresh).toHaveBeenCalled();

      facadeMock.isOpened.set(false);
      await fixture.whenStable();
      collectivitesAdherentesFacadeMock.refresh.mockClear();
      facadeMock.isOpened.set(true);
      await fixture.whenStable();

      expect(collectivitesAdherentesFacadeMock.refresh).toHaveBeenCalled();
    });

    it.each([
      [ScenarioCollectivitesAdherentes.DECLARED_ADMIN, '.barre'],
      [ScenarioCollectivitesAdherentes.UNDECLARED_ADMIN, '.encart'],
    ])('should close when the declaration opens in scenario %s', async (value, block) => {
      scenario.set(value);
      await fixture.whenStable();

      query(`${block} button`)?.click();

      expect(facadeMock.close).toHaveBeenCalledTimes(1);
    });

    it('should show nothing while the status is unknown', () => {
      expect(query('.barre')).toBeNull();
      expect(query('.encart')).toBeNull();
    });

    it('should show the bottom bar when declared', async () => {
      scenario.set(ScenarioCollectivitesAdherentes.DECLARED_ADMIN);
      await fixture.whenStable();

      expect(query('.barre')?.textContent).toContain('34 collectivités adhérentes');
      expect(query('.encart')).toBeNull();
    });

    it('should show the drawer banner when not declared', async () => {
      scenario.set(ScenarioCollectivitesAdherentes.UNDECLARED_ADMIN);
      await fixture.whenStable();

      expect(query('.encart')?.textContent).toContain(
        'Déclarer les collectivités adhérentes',
      );
      expect(query('.barre')).toBeNull();
    });

    it('should keep the favorites list and search alongside the bar', async () => {
      scenario.set(ScenarioCollectivitesAdherentes.DECLARED_ADMIN);
      await fixture.whenStable();

      expect(fixture.nativeElement.querySelectorAll('actee-dropover-item').length).toBe(
        2,
      );
      expect(query('.op-selector-search actee-input')).not.toBeNull();
    });
  });

  describe('setSearchQuery', () => {
    it('should delegate to facade', () => {
      component.setSearchQuery('test');

      expect(facadeMock.setSearchQuery).toHaveBeenCalledWith('test');
    });
  });

  describe('clearSearch', () => {
    it('should delegate to facade', () => {
      component.clearSearch();

      expect(facadeMock.clearSearch).toHaveBeenCalled();
    });
  });

  describe('openFavoriteSelection', () => {
    it('should delegate to facade', () => {
      component.openFavoriteSelection();

      expect(facadeMock.openFavoriteSelection).toHaveBeenCalled();
    });
  });

  describe('selectOp', () => {
    it('should delegate to facade with the op id', () => {
      component.selectOp('op-123');

      expect(facadeMock.selectOp).toHaveBeenCalledWith('op-123');
    });
  });

  describe('onDocumentClick', () => {
    let mockOpSelectorElement: HTMLElement;

    beforeEach(() => {
      mockOpSelectorElement = document.createElement('div');
      mockOpSelectorElement.className = 'op-selector';

      vi.spyOn(mockOpSelectorElement, 'getBoundingClientRect').mockReturnValue({
        left: 100,
        right: 200,
        top: 50,
        bottom: 150,
        width: 100,
        height: 100,
        x: 100,
        y: 50,
        toJSON: () => ({}),
      } as DOMRect);

      vi.spyOn(component['_elementRef'].nativeElement, 'querySelector').mockReturnValue(
        mockOpSelectorElement,
      );
    });

    it('should close when clicking outside and selector is visible', () => {
      vi.spyOn(component['_elementRef'].nativeElement, 'contains').mockReturnValue(false);
      const mockTarget = document.createElement('div');

      component.onDocumentClick(mockTarget);

      expect(facadeMock.close).toHaveBeenCalled();
    });

    it('should not close when clicking inside a modal', () => {
      const modal = document.createElement('ipper-modal');
      const modalButton = modal.appendChild(document.createElement('button'));

      component.onDocumentClick(modalButton);

      expect(facadeMock.close).not.toHaveBeenCalled();
    });

    it('should not close when clicking inside the component', () => {
      vi.spyOn(component['_elementRef'].nativeElement, 'contains').mockReturnValue(true);
      const mockTarget = document.createElement('div');

      component.onDocumentClick(mockTarget);

      expect(facadeMock.close).not.toHaveBeenCalled();
    });

    it('should not close when selector left position is 0 (not visible)', () => {
      vi.spyOn(component['_elementRef'].nativeElement, 'contains').mockReturnValue(false);
      (mockOpSelectorElement.getBoundingClientRect as Mock).mockReturnValue({
        left: 0,
        right: 100,
        top: 50,
        bottom: 150,
        width: 100,
        height: 100,
        x: 0,
        y: 50,
        toJSON: () => ({}),
      } as DOMRect);

      const mockTarget = document.createElement('div');

      component.onDocumentClick(mockTarget);

      expect(facadeMock.close).not.toHaveBeenCalled();
    });

    it('should not close when selector left position is negative', () => {
      vi.spyOn(component['_elementRef'].nativeElement, 'contains').mockReturnValue(false);
      (mockOpSelectorElement.getBoundingClientRect as Mock).mockReturnValue({
        left: -50,
        right: 50,
        top: 50,
        bottom: 150,
        width: 100,
        height: 100,
        x: -50,
        y: 50,
        toJSON: () => ({}),
      } as DOMRect);

      const mockTarget = document.createElement('div');

      component.onDocumentClick(mockTarget);

      expect(facadeMock.close).not.toHaveBeenCalled();
    });
  });
});
