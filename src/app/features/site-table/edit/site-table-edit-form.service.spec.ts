import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { submit } from '@angular/forms/signals';
import type { Batiment, BatimentListPerSiteMap } from '@domains/batiment/batiment.model';
import { SiteTableStore } from '@features/site-table/site-table.store';
import { getMessageError } from '@shared/tools/error-messages';
import { SiteTableEditFormService } from './site-table-edit-form.service';
import { SiteTableEditRow } from './site-table-edit.model';
import { buildEditRow } from './site-table-edit.mock';
import { SiteTableEditStore } from './site-table-edit.store';

const site = buildEditRow('site-1', { nom: 'Mairie' });
const batimentA = buildEditRow('bat-a', { nom: 'A', isSubRow: true, siteId: 'site-1' });
const batimentB = buildEditRow('bat-b', { nom: 'B', isSubRow: true, siteId: 'site-1' });

const batimentEntity = (id: string, siteId: string, nom: string): Batiment =>
  ({ id, siteId, nom }) as Batiment;

const buildBatimentsEntityMap = (): BatimentListPerSiteMap => ({
  'site-1': {
    id: 'site-1',
    batiments: [
      batimentEntity('bat-a', 'site-1', 'A'),
      batimentEntity('bat-b', 'site-1', 'B'),
    ],
  },
  'site-2': { id: 'site-2', batiments: [batimentEntity('bat-c', 'site-2', 'C')] },
});

describe('SiteTableEditFormService', () => {
  const setup = (rows: SiteTableEditRow[] = [site, batimentA, batimentB]) => {
    const editRows = signal(rows);
    const isEditMode = signal(true);
    const batimentsEntityMap = signal(buildBatimentsEntityMap());
    TestBed.configureTestingModule({
      providers: [
        SiteTableEditFormService,
        { provide: SiteTableEditStore, useValue: { editRows, batimentsEntityMap } },
        { provide: SiteTableStore, useValue: { isEditMode } },
      ],
    });
    return {
      service: TestBed.inject(SiteTableEditFormService),
      editRows,
      isEditMode,
      batimentsEntityMap,
    };
  };

  const type = (service: SiteTableEditFormService, rowId: string, value: string) => {
    const field = service.rowField(rowId, 'nom')!();
    field.value.set(value);
    field.markAsDirty();
  };

  it('exposes a nom field per row', () => {
    const { service } = setup();

    expect(service.rowField('site-1', 'nom')!().value()).toBe('Mairie');
    expect(service.rowField('bat-b', 'nom')!().value()).toBe('B');
    expect(service.rowKind('site-1')).toBe('site');
    expect(service.rowKind('bat-a')).toBe('batiment');
  });

  it('has no field for an unknown row', () => {
    const { service } = setup();

    expect(service.rowField('inconnu', 'nom')).toBeUndefined();
  });

  it('hydrates an untouched field when the entity changes', () => {
    const { service, editRows } = setup();

    editRows.set([{ ...site, nom: 'Mairie annexe' }, batimentA, batimentB]);

    expect(service.rowField('site-1', 'nom')!().value()).toBe('Mairie annexe');
  });

  it('keeps a typing in progress when the entity changes', () => {
    const { service, editRows } = setup();
    type(service, 'site-1', '');

    editRows.set([{ ...site, nom: 'Renommé ailleurs' }, batimentA, batimentB]);

    const field = service.rowField('site-1', 'nom')!();
    expect(field.value()).toBe('');
    expect(field.dirty()).toBe(true);
    expect(field.invalid()).toBe(true);
  });

  it('keeps the field state when the row moves', () => {
    const { service, editRows } = setup();
    type(service, 'bat-a', 'Z');

    editRows.set([site, batimentB, { ...batimentA, nom: 'Z' }]);

    const field = service.rowField('bat-a', 'nom')!();
    expect(field.value()).toBe('Z');
    expect(field.dirty()).toBe(true);
  });

  it('forgets a row that disappeared', () => {
    const { service, editRows } = setup();

    editRows.set([site, batimentB]);

    expect(service.rowField('bat-a', 'nom')).toBeUndefined();
  });

  it('has no rows outside of the edit mode', () => {
    const { service, isEditMode } = setup();
    expect(service.rowField('site-1', 'nom')).toBeDefined();

    isEditMode.set(false);
    TestBed.tick();

    expect(service.rowField('site-1', 'nom')).toBeUndefined();
    expect(service.rowKind('site-1')).toBeUndefined();
    expect(service.hasDirtyCell()).toBe(false);
  });

  it('keeps a typing when the row leaves and re-enters the rendered window', () => {
    const { service } = setup();
    type(service, 'site-1', 'Mairie annexe');

    const again = service.rowField('site-1', 'nom')!();

    expect(again.value()).toBe('Mairie annexe');
    expect(again.dirty()).toBe(true);
    expect(service.hasDirtyCell()).toBe(true);
  });

  it('builds no form for a row that was never asked for', () => {
    const { service } = setup();

    expect(service.hasDirtyCell()).toBe(false);
    expect(service.hasPendingCell()).toBe(false);
    expect(service.invalidCell()).toBeNull();
  });

  describe('releaseRow', () => {
    it('releases the form of a clean, untouched row', () => {
      const { service } = setup();
      const before = service.rowField('site-1', 'nom');

      service.releaseRow('site-1');

      expect(service.rowField('site-1', 'nom')).not.toBe(before);
    });

    it('keeps the form of a row with an unsaved typing', () => {
      const { service } = setup();
      type(service, 'site-1', 'Mairie annexe');
      const before = service.rowField('site-1', 'nom');

      service.releaseRow('site-1');

      const after = service.rowField('site-1', 'nom');
      expect(after).toBe(before);
      expect(after!().value()).toBe('Mairie annexe');
      expect(service.hasDirtyCell()).toBe(true);
    });
  });

  it('exposes the first invalid cell and the dirty state', () => {
    const { service } = setup();

    expect(service.invalidCell()).toBeNull();
    expect(service.hasDirtyCell()).toBe(false);

    type(service, 'bat-b', '');

    expect(service.invalidCell()).toEqual({ rowId: 'bat-b', field: 'nom' });
    expect(service.hasDirtyCell()).toBe(true);
  });

  it('ignores an invalid cell the user has not modified', () => {
    const { service } = setup([buildEditRow('site-1', { nom: 'a'.repeat(51) })]);

    expect(service.rowField('site-1', 'nom')!().invalid()).toBe(true);
    expect(service.invalidCell()).toBeNull();
  });

  it('reverts a field to the entity value and resets its state', () => {
    const { service } = setup();
    type(service, 'site-1', '');

    service.revertField({ rowId: 'site-1', field: 'nom' });

    const field = service.rowField('site-1', 'nom')!();
    expect(field.value()).toBe('Mairie');
    expect(field.dirty()).toBe(false);
    expect(service.invalidCell()).toBeNull();
  });

  it('settles immediately when nothing is pending', async () => {
    const { service } = setup();

    await expect(service.whenSettled({ rowId: 'site-1', field: 'nom' })).resolves.toBe(
      undefined,
    );
  });

  it('waits for a submission in progress', async () => {
    const { service } = setup();
    let finish!: () => void;
    const field = service.rowField('site-1', 'nom')!;
    const submission = submit(field, {
      action: () =>
        new Promise<undefined>((resolve) => (finish = () => resolve(undefined))),
    });
    let settled = false;

    const waiting = service
      .whenSettled({ rowId: 'site-1', field: 'nom' })
      .then(() => (settled = true));
    TestBed.tick();
    expect(settled).toBe(false);

    finish();
    await submission;
    TestBed.tick();
    await waiting;

    expect(settled).toBe(true);
  });

  describe('hasPendingCell', () => {
    it('is false when no cell is pending', () => {
      const { service } = setup();

      expect(service.hasPendingCell()).toBe(false);
    });

    it('is false outside of the edit mode', () => {
      const { service, isEditMode } = setup();
      isEditMode.set(false);
      TestBed.tick();

      expect(service.hasPendingCell()).toBe(false);
    });

    // TODO : hasPendingCell ignore `submitting`, donc exitEditMode n'attend pas une sauvegarde en cours
    it('does not see a submission in progress', async () => {
      const { service } = setup();
      let finish!: () => void;
      const field = service.rowField('bat-b', 'nom')!;
      const submission = submit(field, {
        action: () =>
          new Promise<undefined>((resolve) => (finish = () => resolve(undefined))),
      });
      TestBed.tick();

      expect(field().submitting()).toBe(true);
      expect(service.hasPendingCell()).toBe(false);

      finish();
      await submission;
      TestBed.tick();

      expect(service.hasPendingCell()).toBe(false);
    });
  });

  describe('batiment name uniqueness in the site', () => {
    it('refuses the name of another batiment of the same site (ER_021)', () => {
      const { service } = setup();

      type(service, 'bat-b', 'a');

      const field = service.rowField('bat-b', 'nom')!();
      expect(field.errors()[0].message).toBe(getMessageError('ER_021'));
      expect(service.invalidCell()).toEqual({ rowId: 'bat-b', field: 'nom' });
    });

    it('accepts the name of a batiment of another site', () => {
      const { service } = setup();

      type(service, 'bat-b', 'C');

      expect(service.rowField('bat-b', 'nom')!().valid()).toBe(true);
    });

    it('does not compare a batiment with itself', () => {
      const { service } = setup();
      expect(service.rowField('bat-b', 'nom')!().valid()).toBe(true);

      type(service, 'bat-b', 'B');

      expect(service.rowField('bat-b', 'nom')!().valid()).toBe(true);
    });

    it('re-validates when another batiment of the site is renamed', () => {
      const { service, batimentsEntityMap } = setup();
      type(service, 'bat-b', 'Z');
      expect(service.rowField('bat-b', 'nom')!().valid()).toBe(true);

      batimentsEntityMap.update((entityMap) => ({
        ...entityMap,
        'site-1': {
          id: 'site-1',
          batiments: [
            batimentEntity('bat-a', 'site-1', 'Z'),
            batimentEntity('bat-b', 'site-1', 'B'),
          ],
        },
      }));

      const field = service.rowField('bat-b', 'nom')!();
      expect(field.invalid()).toBe(true);
      expect(field.errors()[0].message).toBe(getMessageError('ER_021'));
    });
  });
});
