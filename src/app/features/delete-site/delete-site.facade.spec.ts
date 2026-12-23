import type { Mock } from 'vitest';
import { computed, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { NavigationService } from '@core/navigation/navigation.service';
import { PointDeLivraison } from '@domains/pdls/models/pdls.model';
import { SiteStore } from '@domains/sites/sites.store';
import { NotificationService } from '@shared/components/notification/notification.service';
import { DeleteSiteFacade } from './delete-site.facade';
import { DeleteSiteStore } from './delete-site.store';

describe('DeleteSiteFacade', () => {
  const pdl = (id: string, siteCount = 1): PointDeLivraison =>
    ({
      id,
      distribution: {
        items: Array.from({ length: siteCount }, (_, i) => ({ siteId: `s${i}` })),
      },
    }) as PointDeLivraison;

  let sitePdls: ReturnType<typeof signal<PointDeLivraison[]>>;
  let isDeletePending: ReturnType<typeof signal<boolean>>;
  let siteStoreMock: { setSelectedSiteId: Mock; deleteSite: Mock };
  let navigationMock: { goToPreviousMainPage: Mock; navigate: Mock };
  let notificationMock: { success: Mock };

  const setup = (pdls: PointDeLivraison[] = []): DeleteSiteFacade => {
    sitePdls = signal(pdls);
    isDeletePending = signal(false);
    siteStoreMock = {
      setSelectedSiteId: vi.fn(),
      deleteSite: vi.fn().mockResolvedValue({ status: 'success' }),
    };
    navigationMock = { goToPreviousMainPage: vi.fn(), navigate: vi.fn() };
    notificationMock = { success: vi.fn() };

    TestBed.configureTestingModule({
      providers: [
        DeleteSiteFacade,
        {
          provide: DeleteSiteStore,
          useValue: {
            sitePdls,
            sitePdlsLength: computed(() => sitePdls().length),
            hasPdls: computed(() => sitePdls().length > 0),
            siteName: signal('Mairie'),
            isDeletePending,
          },
        },
        { provide: SiteStore, useValue: siteStoreMock },
        { provide: NavigationService, useValue: navigationMock },
        { provide: NotificationService, useValue: notificationMock },
      ],
    });

    return TestBed.inject(DeleteSiteFacade);
  };

  const labels = (facade: DeleteSiteFacade): string[] =>
    facade.steps().map((step) => step.label);

  describe('steps', () => {
    it('should list 3 steps when the site has PDLs', () => {
      expect(labels(setup([pdl('a')]))).toEqual([
        'Motif de suppression',
        'PDL rattachés',
        'Suppression définitive',
      ]);
    });

    it('should list 2 steps when the site has no PDL', () => {
      expect(labels(setup())).toEqual(['Motif de suppression', 'Suppression définitive']);
    });

    it('should switch to 3 steps when the PDLs load after the facade creation', () => {
      const facade = setup();
      sitePdls.set([pdl('a')]);
      expect(facade.steps()).toHaveLength(3);
      facade.goToNextStep();
      expect(facade.isLastStep()).toBe(false);
    });
  });

  describe('initial state', () => {
    it('should start at step 1 with the "error" reason and an active step', () => {
      const facade = setup([pdl('a')]);
      expect(facade.currentStep()).toBe(1);
      expect(facade.reason()).toBe('error');
      expect(facade.isStepActive()).toBe(true);
      expect(facade.isLastStep()).toBe(false);
    });
  });

  describe('PDL choices', () => {
    it('should pre-select multi-site PDLs to dissociate', () => {
      const facade = setup([pdl('a', 2), pdl('b')]);
      expect(facade.isDissociate('a')).toBe(true);
      expect(facade.isDissociate('b')).toBe(false);
    });

    it('should pre-select multi-site PDLs loaded after the facade creation', () => {
      const facade = setup();
      sitePdls.set([pdl('a', 2)]);
      expect(facade.isDissociate('a')).toBe(true);
    });

    it('should switch a PDL between dissociate and delete', () => {
      const facade = setup([pdl('a')]);
      facade.addToDelete('a');
      expect(facade.isDelete('a')).toBe(true);
      expect(facade.isDissociate('a')).toBe(false);
      expect(facade.deletedPdls()).toEqual(['a']);
      facade.addToDissociate('a');
      expect(facade.isDelete('a')).toBe(false);
      expect(facade.isDissociate('a')).toBe(true);
      expect(facade.deletedPdls()).toEqual([]);
    });

    it('should activate the PDL step only once every PDL has a choice', () => {
      const facade = setup([pdl('a'), pdl('b', 2)]);
      facade.goToNextStep();
      expect(facade.isStepActive()).toBe(false);
      facade.addToDelete('a');
      expect(facade.isStepActive()).toBe(true);
    });
  });

  describe('navigation', () => {
    it('should reach the last step of a site with PDLs on step 3', () => {
      const facade = setup([pdl('a')]);
      facade.goToNextStep();
      expect(facade.isLastStep()).toBe(false);
      facade.goToNextStep();
      expect(facade.isLastStep()).toBe(true);
    });

    it('should reach the last step of a site without PDL on step 2', () => {
      const facade = setup();
      facade.goToNextStep();
      expect(facade.isLastStep()).toBe(true);
      expect(facade.isStepActive()).toBe(true);
    });

    it('should go back to a past step and keep the PDL choices', () => {
      const facade = setup([pdl('a')]);
      facade.goToNextStep();
      facade.addToDelete('a');
      facade.goToNextStep();
      facade.goToStep(2);
      expect(facade.currentStep()).toBe(2);
      expect(facade.isDelete('a')).toBe(true);
    });

    it('should ignore the current step, future steps and out of range values', () => {
      const facade = setup([pdl('a')]);
      facade.goToNextStep();
      facade.goToStep(2);
      facade.goToStep(3);
      facade.goToStep(0);
      expect(facade.currentStep()).toBe(2);
    });

    it('should ignore any step while the deletion is pending', () => {
      const facade = setup([pdl('a')]);
      facade.goToNextStep();
      isDeletePending.set(true);
      facade.goToStep(1);
      expect(facade.currentStep()).toBe(2);
    });
  });

  describe('setSelectedSiteId', () => {
    it('should select the site in the domain store', () => {
      setup().setSelectedSiteId('site-1');
      expect(siteStoreMock.setSelectedSiteId).toHaveBeenCalledWith('site-1');
    });
  });

  describe('leaveTunnel', () => {
    it('should go back to the previous main page', () => {
      setup().leaveTunnel();
      expect(navigationMock.goToPreviousMainPage).toHaveBeenCalled();
    });
  });

  describe('deleteSite', () => {
    it('should delete the site with the PDLs to delete, notify and navigate to the sites', async () => {
      const facade = setup([pdl('a'), pdl('b')]);
      facade.addToDelete('a');
      facade.addToDissociate('b');
      await facade.deleteSite();
      expect(siteStoreMock.deleteSite).toHaveBeenCalledWith(['a']);
      expect(notificationMock.success).toHaveBeenCalledWith({
        description: 'Le site a bien été supprimé',
      });
      expect(navigationMock.navigate).toHaveBeenCalledWith(['sites']);
    });

    it('should neither notify nor navigate when the deletion fails', async () => {
      const facade = setup();
      siteStoreMock.deleteSite.mockResolvedValue({ status: 'error' });
      await facade.deleteSite();
      expect(notificationMock.success).not.toHaveBeenCalled();
      expect(navigationMock.navigate).not.toHaveBeenCalled();
    });
  });
});
