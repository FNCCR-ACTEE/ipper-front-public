import { TestBed } from '@angular/core/testing';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideHttpClient } from '@angular/common/http';
import { TaskRunsStore } from '@domains/admin/task-runs/task-runs.store';
import { AdminTaskRun } from '@domains/admin/task-runs/task-runs.models';
import { AdminTasksStore } from '@features/admin-tasks/admin-tasks.store';
import { AdminTasksFacade } from './admin-tasks.facade';

describe('AdminTasksFacade', () => {
  let facade: AdminTasksFacade;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        AdminTasksFacade,
        AdminTasksStore,
        TaskRunsStore,
      ],
    });

    facade = TestBed.inject(AdminTasksFacade);
  });

  it('should be created', () => {
    expect(facade).toBeTruthy();
  });

  describe('triggeredByLabel', () => {
    const baseRun: AdminTaskRun = {
      id: 'run-1',
      procrastinateJobId: 42,
      taskName: 'recompute-all-sites',
      status: 'succeeded',
      triggeredById: 'user-1',
      triggeredByName: 'Jeanne Dupont',
      result: null,
      error: null,
      startedAt: '2026-07-28T09:00:00Z',
      finishedAt: '2026-07-28T09:05:00Z',
      createdAt: '2026-07-28T09:00:00Z',
      updatedAt: '2026-07-28T09:05:00Z',
    };

    it('should return the name provided by the API', () => {
      expect(facade.triggeredByLabel(baseRun)).toBe('Jeanne Dupont');
    });

    it('should trim the provided name', () => {
      const run = { ...baseRun, triggeredByName: '  Jeanne Dupont  ' };
      expect(facade.triggeredByLabel(run)).toBe('Jeanne Dupont');
    });

    it('should fall back to the user id when no name is provided', () => {
      const run = { ...baseRun, triggeredByName: null };
      expect(facade.triggeredByLabel(run)).toBe('user-1');
    });

    it('should return an em dash when the run has no triggering user', () => {
      const run = { ...baseRun, triggeredById: null, triggeredByName: null };
      expect(facade.triggeredByLabel(run)).toBe('—');
    });
  });

  describe('statusLabel', () => {
    it('should return French label for pending', () => {
      expect(facade.statusLabel('pending')).toBe('En attente');
    });

    it('should return French label for running', () => {
      expect(facade.statusLabel('running')).toBe('En cours');
    });

    it('should return French label for succeeded', () => {
      expect(facade.statusLabel('succeeded')).toBe('Succès');
    });

    it('should return French label for failed', () => {
      expect(facade.statusLabel('failed')).toBe('Échec');
    });
  });

  describe('statusBadgeColor', () => {
    it('should return info for pending', () => {
      expect(facade.statusBadgeColor('pending')).toBe('info');
    });

    it('should return warning for running', () => {
      expect(facade.statusBadgeColor('running')).toBe('warning');
    });

    it('should return success for succeeded', () => {
      expect(facade.statusBadgeColor('succeeded')).toBe('success');
    });

    it('should return error for failed', () => {
      expect(facade.statusBadgeColor('failed')).toBe('error');
    });
  });
});
