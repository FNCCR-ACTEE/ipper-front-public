import { ComponentFixture, TestBed } from '@angular/core/testing';
import { testProviders } from '@testing/ds-test-helpers';
import { ActeePaginatorComponent } from '@shared/components/paginator/paginator.component';

describe('ActeePaginatorComponent', () => {
  let component: ActeePaginatorComponent;
  let fixture: ComponentFixture<ActeePaginatorComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ActeePaginatorComponent],
      providers: [...testProviders],
    }).compileComponents();

    fixture = TestBed.createComponent(ActeePaginatorComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  describe('Component Creation', () => {
    it('should create', () => {
      expect(component).toBeTruthy();
    });

    it('should initialize with default values', () => {
      expect(component.length()).toBe(0);
      expect(component.pageSize()).toBe(10);
      expect(component.pageIndex()).toBe(0);
    });
  });

  describe('totalPages', () => {
    it('should calculate correctly (100 items, pageSize 10 = 10 pages)', async () => {
      component.length.set(100);
      component.pageSize.set(10);
      await fixture.whenStable();

      expect(component.totalPages()).toBe(10);
    });

    it('should return 1 when length is 0', async () => {
      component.length.set(0);
      await fixture.whenStable();

      expect(component.totalPages()).toBe(1);
    });

    it('should round up (25 items, pageSize 10 = 3 pages)', async () => {
      component.length.set(25);
      component.pageSize.set(10);
      await fixture.whenStable();

      expect(component.totalPages()).toBe(3);
    });

    it('should calculate correctly for single page', async () => {
      component.length.set(5);
      component.pageSize.set(10);
      await fixture.whenStable();

      expect(component.totalPages()).toBe(1);
    });
  });

  describe('hasPreviousPage / hasNextPage', () => {
    beforeEach(async () => {
      component.length.set(100);
      component.pageSize.set(10);
      await fixture.whenStable();
    });

    it('hasPreviousPage should be false at page 0', () => {
      component.pageIndex.set(0);
      expect(component.hasPreviousPage()).toBe(false);
    });

    it('hasPreviousPage should be true at page > 0', () => {
      component.pageIndex.set(5);
      expect(component.hasPreviousPage()).toBe(true);
    });

    it('hasNextPage should be false at last page', () => {
      component.pageIndex.set(9); // Last page (0-indexed)
      expect(component.hasNextPage()).toBe(false);
    });

    it('hasNextPage should be true before last page', () => {
      component.pageIndex.set(5);
      expect(component.hasNextPage()).toBe(true);
    });
  });

  describe('navigation', () => {
    beforeEach(async () => {
      component.length.set(100);
      component.pageSize.set(10);
      component.pageIndex.set(5);
      await fixture.whenStable();
    });

    it('previousPage() should decrement pageIndex', () => {
      component.previousPage();
      expect(component.pageIndex()).toBe(4);
    });

    it('previousPage() should do nothing at page 0', () => {
      component.pageIndex.set(0);
      component.previousPage();
      expect(component.pageIndex()).toBe(0);
    });

    it('nextPage() should increment pageIndex', () => {
      component.nextPage();
      expect(component.pageIndex()).toBe(6);
    });

    it('nextPage() should do nothing at last page', () => {
      component.pageIndex.set(9);
      component.nextPage();
      expect(component.pageIndex()).toBe(9);
    });

    it('goToPage() should set pageIndex correctly', () => {
      component.goToPage(3);
      expect(component.pageIndex()).toBe(3);
    });

    it('goToPage() should ignore negative indices', () => {
      component.goToPage(-1);
      expect(component.pageIndex()).toBe(5); // Unchanged
    });

    it('goToPage() should ignore indices beyond last page', () => {
      component.goToPage(15);
      expect(component.pageIndex()).toBe(5); // Unchanged
    });
  });

  describe('visiblePages (fenêtre glissante)', () => {
    describe('with 2 pages (all displayed)', () => {
      beforeEach(async () => {
        component.length.set(20);
        component.pageSize.set(10);
        await fixture.whenStable();
      });

      it('page 1: [1] 2', () => {
        component.pageIndex.set(0);
        expect(component.visiblePages()).toEqual([1, 2]);
      });

      it('page 2: 1 [2]', () => {
        component.pageIndex.set(1);
        expect(component.visiblePages()).toEqual([1, 2]);
      });
    });

    describe('with 5 pages (all displayed)', () => {
      beforeEach(async () => {
        component.length.set(50);
        component.pageSize.set(10);
        await fixture.whenStable();
      });

      it('page 1: [1] 2 3 4 5', () => {
        component.pageIndex.set(0);
        expect(component.visiblePages()).toEqual([1, 2, 3, 4, 5]);
      });

      it('page 3: 1 2 [3] 4 5', () => {
        component.pageIndex.set(2);
        expect(component.visiblePages()).toEqual([1, 2, 3, 4, 5]);
      });

      it('page 5: 1 2 3 4 [5]', () => {
        component.pageIndex.set(4);
        expect(component.visiblePages()).toEqual([1, 2, 3, 4, 5]);
      });
    });

    describe('with 6 pages', () => {
      beforeEach(async () => {
        component.length.set(60);
        component.pageSize.set(10);
        await fixture.whenStable();
      });

      // D'après les exemples du plan :
      // page 1: [1] 2 3 ... 6
      // page 2: 1 [2] 3 ... 6
      // page 3: 1 2 [3] 4 5 6
      // page 4: 1 2 3 [4] 5 6
      // page 5: 1 ... 4 [5] 6
      // page 6: 1 ... 4 5 [6]

      it('page 1: [1] 2 3 4 ... 6', () => {
        component.pageIndex.set(0);
        // windowStart=2, windowEnd=4, proche début → 1, 2, 3, 4, ..., 6
        expect(component.visiblePages()).toEqual([1, 2, 3, 4, '...', 6]);
      });

      it('page 2: 1 [2] 3 4 ... 6', () => {
        component.pageIndex.set(1);
        expect(component.visiblePages()).toEqual([1, 2, 3, 4, '...', 6]);
      });

      it('page 3: 1 2 [3] 4 5 6', () => {
        component.pageIndex.set(2);
        expect(component.visiblePages()).toEqual([1, 2, 3, 4, 5, 6]);
      });

      it('page 4: 1 2 3 [4] 5 6', () => {
        component.pageIndex.set(3);
        expect(component.visiblePages()).toEqual([1, 2, 3, 4, 5, 6]);
      });

      it('page 5: 1 ... 3 4 [5] 6', () => {
        component.pageIndex.set(4);
        // windowStart=4, windowEnd=5, proche fin → 1, ..., 3, 4, 5, 6
        expect(component.visiblePages()).toEqual([1, '...', 3, 4, 5, 6]);
      });

      it('page 6: 1 ... 3 4 5 [6]', () => {
        component.pageIndex.set(5);
        expect(component.visiblePages()).toEqual([1, '...', 3, 4, 5, 6]);
      });
    });

    describe('with 7 pages', () => {
      beforeEach(async () => {
        component.length.set(70);
        component.pageSize.set(10);
        await fixture.whenStable();
      });

      it('page 1: [1] 2 3 ... 7', () => {
        component.pageIndex.set(0);
        expect(component.visiblePages()).toEqual([1, 2, 3, 4, '...', 7]);
      });

      it('page 3: 1 2 [3] 4 ... 7', () => {
        component.pageIndex.set(2);
        expect(component.visiblePages()).toEqual([1, 2, 3, 4, '...', 7]);
      });

      it('page 4: 1 2 3 [4] 5 6 7', () => {
        component.pageIndex.set(3);
        expect(component.visiblePages()).toEqual([1, 2, 3, 4, 5, 6, 7]);
      });

      it('page 5: 1 ... 4 [5] 6 7', () => {
        component.pageIndex.set(4);
        expect(component.visiblePages()).toEqual([1, '...', 4, 5, 6, 7]);
      });

      it('page 6: 1 ... 5 [6] 7', () => {
        component.pageIndex.set(5);
        expect(component.visiblePages()).toEqual([1, '...', 4, 5, 6, 7]);
      });
    });

    describe('with 8 pages', () => {
      beforeEach(async () => {
        component.length.set(80);
        component.pageSize.set(10);
        await fixture.whenStable();
      });

      it('page 1: [1] 2 3 ... 8', () => {
        component.pageIndex.set(0);
        expect(component.visiblePages()).toEqual([1, 2, 3, 4, '...', 8]);
      });

      it('page 4: 1 2 3 [4] 5 ... 8', () => {
        component.pageIndex.set(3);
        expect(component.visiblePages()).toEqual([1, 2, 3, 4, 5, '...', 8]);
      });

      it('page 5: 1 ... 4 [5] 6 7 8', () => {
        component.pageIndex.set(4);
        expect(component.visiblePages()).toEqual([1, '...', 4, 5, 6, 7, 8]);
      });

      it('page 7: 1 ... 6 [7] 8', () => {
        component.pageIndex.set(6);
        expect(component.visiblePages()).toEqual([1, '...', 5, 6, 7, 8]);
      });
    });

    describe('with 36 pages', () => {
      beforeEach(async () => {
        component.length.set(360);
        component.pageSize.set(10);
        await fixture.whenStable();
      });

      it('page 1: [1] 2 3 ... 36', () => {
        component.pageIndex.set(0);
        expect(component.visiblePages()).toEqual([1, 2, 3, 4, '...', 36]);
      });

      it('page 3: 1 2 [3] 4 ... 36', () => {
        component.pageIndex.set(2);
        expect(component.visiblePages()).toEqual([1, 2, 3, 4, '...', 36]);
      });

      it('page 4: 1 2 3 [4] 5 ... 36', () => {
        component.pageIndex.set(3);
        expect(component.visiblePages()).toEqual([1, 2, 3, 4, 5, '...', 36]);
      });

      it('page 15: 1 ... 14 [15] 16 ... 36', () => {
        component.pageIndex.set(14);
        expect(component.visiblePages()).toEqual([1, '...', 14, 15, 16, '...', 36]);
      });

      it('page 33: 1 ... 32 [33] 34 35 36', () => {
        component.pageIndex.set(32);
        expect(component.visiblePages()).toEqual([1, '...', 32, 33, 34, 35, 36]);
      });

      it('page 34: 1 ... 33 [34] 35 36', () => {
        component.pageIndex.set(33);
        expect(component.visiblePages()).toEqual([1, '...', 33, 34, 35, 36]);
      });

      it('page 35: 1 ... 34 [35] 36', () => {
        component.pageIndex.set(34);
        expect(component.visiblePages()).toEqual([1, '...', 33, 34, 35, 36]);
      });

      it('page 36: 1 ... 34 35 [36]', () => {
        component.pageIndex.set(35);
        expect(component.visiblePages()).toEqual([1, '...', 33, 34, 35, 36]);
      });
    });
  });
});
