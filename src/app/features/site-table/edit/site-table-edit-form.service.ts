import {
  computed,
  createEnvironmentInjector,
  DestroyRef,
  effect,
  EnvironmentInjector,
  inject,
  Injectable,
  Injector,
  linkedSignal,
  signal,
  untracked,
} from '@angular/core';
import { FieldTree, form } from '@angular/forms/signals';
import type { Batiment } from '@domains/batiment/batiment.model';
import { BatimentUtils } from '@domains/batiment/batiment.utils';
import { SiteTableStore } from '@features/site-table/site-table.store';
import {
  RowFieldValue,
  RowFormField,
  RowFormModel,
  RowKind,
} from './site-table-edit-form.model';
import {
  siteTableEditRowSchema,
  SiteTableEditFormSchemaContext,
} from './site-table-edit-form.schema';
import {
  hydrateUntouched,
  ROW_FORM_FIELDS,
  rowFieldValue,
  toRowFormModel,
} from './site-table-edit-form.utils';
import { CellKey, SiteTableEditRow } from './site-table-edit.model';
import { SiteTableEditStore } from './site-table-edit.store';

const NO_ROWS: SiteTableEditRow[] = [];

interface RowForm {
  readonly tree: FieldTree<RowFormModel>;
  readonly injector: EnvironmentInjector;
}

type RowFormsByRowId = ReadonlyMap<SiteTableEditRow['id'], RowForm>;

interface LiveRowForm {
  readonly rowId: SiteTableEditRow['id'];
  readonly tree: FieldTree<RowFormModel>;
}

@Injectable()
export class SiteTableEditFormService {
  private readonly _editStore = inject(SiteTableEditStore);
  private readonly _siteTableStore = inject(SiteTableStore);
  private readonly _injector = inject(Injector);
  private readonly _environmentInjector = inject(EnvironmentInjector);

  private readonly _sourceRows = computed(() =>
    this._siteTableStore.isEditMode() ? this._editStore.editRows() : NO_ROWS,
  );
  private readonly _sourceById = computed(
    () => new Map(this._sourceRows().map((row) => [row.id, row])),
  );

  private readonly _formsByRowId = signal<RowFormsByRowId>(new Map());

  private readonly _schemaContext: SiteTableEditFormSchemaContext = {
    otherBatimentNames: (siteId, batimentId) =>
      BatimentUtils.otherBatimentNames(this._siteBatiments(siteId), batimentId),
  };

  private readonly _liveForms = computed<LiveRowForm[]>(() => {
    const formsByRowId = this._formsByRowId();
    return this._sourceRows().flatMap((row) => {
      const rowForm = formsByRowId.get(row.id);
      return rowForm ? [{ rowId: row.id, tree: rowForm.tree }] : [];
    });
  });

  public readonly hasDirtyCell = computed(() =>
    this._liveForms().some(({ tree }) =>
      ROW_FORM_FIELDS.some((field) => tree[field]().dirty()),
    ),
  );

  public readonly hasPendingCell = computed(() =>
    this._liveForms().some(({ tree }) =>
      ROW_FORM_FIELDS.some((field) => tree[field]().pending()),
    ),
  );

  public readonly invalidCell = computed<CellKey | null>(() => {
    for (const { rowId, tree } of this._liveForms()) {
      for (const field of ROW_FORM_FIELDS) {
        const state = tree[field]();
        if (!state.pending() && state.invalid() && state.dirty()) {
          return { rowId, field };
        }
      }
    }
    return null;
  });

  constructor() {
    inject(DestroyRef).onDestroy(() => this.reset());
  }

  public rowField<F extends RowFormField>(
    rowId: string,
    field: F,
  ): FieldTree<RowFormModel[F]> | undefined {
    return untracked(
      () => this._rowForm(rowId)?.tree[field] as FieldTree<RowFormModel[F]> | undefined,
    );
  }

  public rowKind(rowId: string): RowKind | undefined {
    const source = this._sourceById().get(rowId);
    return source ? (source.isSubRow ? 'batiment' : 'site') : undefined;
  }

  public entityValue({ rowId, field }: CellKey): RowFieldValue | undefined {
    const row = this._editStore.editRows().find((editRow) => editRow.id === rowId);
    return row ? rowFieldValue(row, field) : undefined;
  }

  public revertField(cellKey: CellKey): void {
    const value = this.entityValue(cellKey);
    const field = this.rowField(cellKey.rowId, cellKey.field)?.();
    if (value === undefined || !field) {
      return;
    }
    field.value.set(value);
    field.reset();
  }

  // Attend que la cellule n'ait plus de validation asynchrone (pending) ni de soumission
  // en cours (submitting) avant d'agir sur son état.
  public whenSettled({ rowId, field }: CellKey): Promise<void> {
    return this._whenTrue(() => {
      const state = this.rowField(rowId, field)?.();
      return !state || (!state.pending() && !state.submitting());
    });
  }

  public whenFormSettled(): Promise<void> {
    return this._whenTrue(() => !this.hasPendingCell());
  }

  public releaseRow(rowId: string): void {
    untracked(() => {
      const rowForm = this._formsByRowId().get(rowId);
      if (!rowForm || !this._isReleasable(rowForm)) {
        return;
      }
      rowForm.injector.destroy();
      this._formsByRowId.update((formsByRowId) => {
        const next = new Map(formsByRowId);
        next.delete(rowId);
        return next;
      });
    });
  }

  public reset(): void {
    for (const rowForm of untracked(this._formsByRowId).values()) {
      rowForm.injector.destroy();
    }
    this._formsByRowId.set(new Map());
  }

  private _isReleasable({ tree }: RowForm): boolean {
    return ROW_FORM_FIELDS.every((field) => {
      const state = tree[field]();
      return (
        !state.dirty() && !state.touched() && !state.pending() && !state.submitting()
      );
    });
  }

  private _rowForm(rowId: string): RowForm | undefined {
    const initialSource = this._sourceById().get(rowId);
    if (!initialSource) {
      return undefined;
    }
    return this._formsByRowId().get(rowId) ?? this._createRowForm(rowId, initialSource);
  }

  private _createRowForm(rowId: string, initialSource: SiteTableEditRow): RowForm {
    const injector = createEnvironmentInjector([], this._environmentInjector);
    const model = linkedSignal<SiteTableEditRow | undefined, RowFormModel>({
      source: () => this._sourceById().get(rowId),
      computation: (source, previous) => {
        if (!previous) {
          return toRowFormModel(source ?? initialSource);
        }
        return source
          ? hydrateUntouched(previous.value, previous.source, source)
          : previous.value;
      },
    });
    const tree = form(model, (p) => siteTableEditRowSchema(p, this._schemaContext), {
      injector,
    });
    const rowForm: RowForm = { tree, injector };
    this._formsByRowId.update((formsByRowId) =>
      new Map(formsByRowId).set(rowId, rowForm),
    );
    return rowForm;
  }

  private _siteBatiments(siteId: string | null): Batiment[] {
    return siteId ? (this._editStore.batimentsEntityMap()[siteId]?.batiments ?? []) : [];
  }

  private _whenTrue(condition: () => boolean): Promise<void> {
    const settled = computed(condition);
    if (untracked(settled)) {
      return Promise.resolve();
    }
    return new Promise((resolve) => {
      const watcher = effect(
        () => {
          if (settled()) {
            watcher.destroy();
            resolve();
          }
        },
        { injector: this._injector },
      );
    });
  }
}
