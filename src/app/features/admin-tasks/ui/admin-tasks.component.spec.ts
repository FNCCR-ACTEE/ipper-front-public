import { ApplicationRef, provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { fireEvent, render, screen } from '@testing-library/angular';
import { Notification } from '@shared/components/notification/notification.component';
import { ApiBaseService } from '@core/services/api-base.service';
import {
  AdminTaskRun,
  AdminTaskRunListResponse,
} from '@domains/admin/task-runs/task-runs.models';
import { TaskRunsStore } from '@domains/admin/task-runs/task-runs.store';
import { AdminTasksFacade } from '@features/admin-tasks/admin-tasks.facade';
import { AdminTasksStore } from '@features/admin-tasks/admin-tasks.store';
import { AdminTasksComponent } from './admin-tasks.component';

const taskRunsUrl = ApiBaseService.buildApiUrl('admin/task-runs');
const taskRunsUrlWithParams = `${taskRunsUrl}?limit=20`;

const mockTaskRuns: AdminTaskRun[] = [
  {
    id: 'run-1',
    procrastinateJobId: 42,
    taskName: 'recompute-all-sites',
    status: 'succeeded',
    triggeredById: 'user-1',
    triggeredByName: 'Jeanne Dupont',
    result: { sitesUpdated: 150 },
    error: null,
    startedAt: '2026-07-28T09:00:00Z',
    finishedAt: '2026-07-28T09:05:00Z',
    createdAt: '2026-07-28T09:00:00Z',
    updatedAt: '2026-07-28T09:05:00Z',
  },
  {
    id: 'run-2',
    procrastinateJobId: 43,
    taskName: 'recompute-all-sites',
    status: 'failed',
    triggeredById: 'user-1',
    triggeredByName: 'Jeanne Dupont',
    result: null,
    error: 'Database connection error',
    startedAt: '2026-07-27T14:00:00Z',
    finishedAt: '2026-07-27T14:01:00Z',
    createdAt: '2026-07-27T14:00:00Z',
    updatedAt: '2026-07-27T14:01:00Z',
  },
  {
    id: 'run-3',
    procrastinateJobId: null,
    taskName: 'recompute-all-sites',
    status: 'pending',
    triggeredById: 'user-2',
    triggeredByName: 'Paul Martin',
    result: null,
    error: null,
    startedAt: null,
    finishedAt: null,
    createdAt: '2026-07-28T10:00:00Z',
    updatedAt: '2026-07-28T10:00:00Z',
  },
];

const mockListResponse: AdminTaskRunListResponse = {
  items: mockTaskRuns,
};

const whenStable = () => TestBed.inject(ApplicationRef).whenStable();

/** Retourne les boutons d'expand dans les cellules d'expand du actee-data-table. */
function getExpandButtons(): HTMLButtonElement[] {
  const cells = document.querySelectorAll('td.expand-cell');
  return Array.from(cells)
    .map((cell) => cell.querySelector<HTMLButtonElement>('button'))
    .filter((btn): btn is HTMLButtonElement => btn !== null);
}

describe('AdminTasksComponent', () => {
  let httpTesting: HttpTestingController;

  async function renderComponent(): Promise<void> {
    await render('<ipper-admin-tasks /><actee-notification />', {
      imports: [AdminTasksComponent, Notification],
      providers: [
        provideZonelessChangeDetection(),
        provideHttpClient(),
        provideHttpClientTesting(),
        TaskRunsStore,
        AdminTasksStore,
        AdminTasksFacade,
      ],
    });

    httpTesting = TestBed.inject(HttpTestingController);

    // Satisfy the initial task runs resource loader
    TestBed.tick();
    httpTesting.expectOne(taskRunsUrlWithParams).flush(mockListResponse);
    await whenStable();
  }

  it('should display the page heading', async () => {
    await renderComponent();
    expect(screen.getByTestId('page-heading-tasks')).toBeInTheDocument();
  });

  it('should display the task runs table with data', async () => {
    await renderComponent();

    // Multiple rows share the same task name - check count
    expect(screen.getAllByText('recompute-all-sites').length).toBe(3);
    expect(screen.getByText('Succès')).toBeInTheDocument();
    expect(screen.getByText('Échec')).toBeInTheDocument();
    expect(screen.getByText('En attente')).toBeInTheDocument();
  });

  it('should display the user who triggered the run in the table', async () => {
    await renderComponent();

    // run-1 and run-2 were triggered by Jeanne Dupont, run-3 by Paul Martin
    expect(screen.getAllByText('Jeanne Dupont').length).toBe(2);
    expect(screen.getAllByText('Paul Martin').length).toBe(1);
  });

  it('should display the recompute button', async () => {
    await renderComponent();
    expect(
      screen.getByRole('button', { name: /Recalculer tous les sites/i }),
    ).toBeInTheDocument();
  });

  it('should expand a row to show detail when clicking the expand chevron', async () => {
    await renderComponent();

    const expandButtons = getExpandButtons();
    expect(expandButtons.length).toBeGreaterThanOrEqual(3);

    // Sorted by createdAt desc: run-3, run-1, run-2 → index 1 is run-1 (succeeded)
    fireEvent.click(expandButtons[1]);

    await whenStable();

    // The detail sub-row should now be visible with the run ID
    expect(screen.getByText('run-1')).toBeInTheDocument();
    // The error from run-2 should NOT be visible
    expect(screen.queryByText('Database connection error')).not.toBeInTheDocument();
  });

  it('should show error in detail for a failed run when expanded', async () => {
    await renderComponent();

    const expandButtons = getExpandButtons();
    // Sorted by createdAt desc: run-3, run-1, run-2 → index 2 is run-2 (failed)
    fireEvent.click(expandButtons[2]);

    await whenStable();

    expect(screen.getByText('Database connection error')).toBeInTheDocument();
  });

  it('should display the triggering user in the detail view when expanded', async () => {
    await renderComponent();

    const expandButtons = getExpandButtons();
    // Before expansion, Jeanne Dupont is only shown in her two table rows
    const before = screen.getAllByText('Jeanne Dupont').length;
    expect(before).toBe(2);

    // Sorted by createdAt desc: run-3, run-1, run-2 → index 1 is run-1 (succeeded)
    fireEvent.click(expandButtons[1]);

    await whenStable();

    // The detail sub-row of run-1 adds one more occurrence of the triggering user
    expect(screen.getAllByText('Jeanne Dupont').length).toBe(before + 1);
  });

  it('should collapse detail when clicking the same chevron again', async () => {
    await renderComponent();

    const expandButtons = getExpandButtons();
    // Expand run-1
    fireEvent.click(expandButtons[1]);
    await whenStable();
    expect(screen.getByText('run-1')).toBeInTheDocument();

    // Collapse it — get fresh buttons since DOM re-rendered
    const updatedButtons = getExpandButtons();
    fireEvent.click(updatedButtons[1]);
    await whenStable();
    expect(screen.queryByText('run-1')).not.toBeInTheDocument();
  });
});
