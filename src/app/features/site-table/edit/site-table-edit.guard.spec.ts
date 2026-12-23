import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { EditModeLeavable, leaveEditModeGuard } from './site-table-edit.guard';

@Component({ template: '', changeDetection: ChangeDetectionStrategy.OnPush })
class TablePageStub implements EditModeLeavable {
  public readonly leaveEditMode = vi.fn<() => Promise<boolean>>();
}

@Component({ template: '', changeDetection: ChangeDetectionStrategy.OnPush })
class MapPageStub {}

describe('leaveEditModeGuard', () => {
  const setup = async (canLeave: boolean) => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          {
            path: 'sites',
            component: TablePageStub,
            canDeactivate: [leaveEditModeGuard],
          },
          { path: 'carte', component: MapPageStub },
        ]),
      ],
    });
    const harness = await RouterTestingHarness.create();
    const table = await harness.navigateByUrl('/sites', TablePageStub);
    table.leaveEditMode.mockResolvedValue(canLeave);
    return { harness, table, router: TestBed.inject(Router) };
  };

  it('should leave the table once the edit mode is left', async () => {
    const { harness, table, router } = await setup(true);

    await harness.navigateByUrl('/carte');

    expect(table.leaveEditMode).toHaveBeenCalledOnce();
    expect(router.url).toBe('/carte');
  });

  it('should stay on the table while the edit mode cannot be left', async () => {
    const { harness, table, router } = await setup(false);

    await harness.navigateByUrl('/carte');

    expect(table.leaveEditMode).toHaveBeenCalledOnce();
    expect(router.url).toBe('/sites');
  });
});
