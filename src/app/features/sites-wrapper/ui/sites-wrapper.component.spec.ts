import { Component, signal } from '@angular/core';
import { ComponentFixtureAutoDetect, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { SiteTableEditFacade } from '@features/site-table/edit/site-table-edit.facade';
import { SitesTableComponent } from '@features/site-table/ui/sites-table.component';
import { SitesNotLocatedTableComponent } from '@features/site-table-not-located/ui/sites-not-located-table.component';
import { SiteHeaderFacade } from '@features/site-header/site-header.facade';
import { SitesWrapperComponent } from './sites-wrapper.component';

@Component({ selector: 'ipper-sites-table', template: '' })
class SitesTableStub {}

@Component({ selector: 'ipper-sites-not-located-table', template: '' })
class SitesNotLocatedTableStub {}

describe('SitesWrapperComponent', () => {
  const setup = async () => {
    const selectedView = signal<'all' | 'not-located' | 'custom'>('all');
    const editFacade = { exitEditMode: vi.fn().mockResolvedValue(true) };

    TestBed.configureTestingModule({
      imports: [SitesWrapperComponent],
      providers: [
        provideRouter([]),
        { provide: SiteHeaderFacade, useValue: { selectedFilter: selectedView } },
        { provide: SiteTableEditFacade, useValue: editFacade },
        { provide: ComponentFixtureAutoDetect, useValue: true },
      ],
    });
    TestBed.overrideComponent(SitesWrapperComponent, {
      remove: { imports: [SitesTableComponent, SitesNotLocatedTableComponent] },
      add: { imports: [SitesTableStub, SitesNotLocatedTableStub] },
    });

    const fixture = TestBed.createComponent(SitesWrapperComponent);
    await fixture.whenStable();
    return { fixture, selectedView, editFacade };
  };

  const rendered = (host: HTMLElement) => ({
    table: host.querySelector('ipper-sites-table') !== null,
    notLocated: host.querySelector('ipper-sites-not-located-table') !== null,
  });

  it('should show the located table outside the not-located view', async () => {
    const { fixture } = await setup();

    expect(rendered(fixture.nativeElement)).toEqual({ table: true, notLocated: false });
  });

  it('should show the not-located table on the not-located view', async () => {
    const { fixture, selectedView } = await setup();

    selectedView.set('not-located');
    await fixture.whenStable();

    expect(rendered(fixture.nativeElement)).toEqual({ table: false, notLocated: true });
  });

  it('should leave the edit mode through the edit facade', async () => {
    const { fixture, editFacade } = await setup();
    editFacade.exitEditMode.mockResolvedValue(false);

    await expect(fixture.componentInstance.leaveEditMode()).resolves.toBe(false);
    expect(editFacade.exitEditMode).toHaveBeenCalledOnce();
  });
});
