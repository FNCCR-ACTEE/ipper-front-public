import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { NIVEAU_HPE_LABELS } from '@domains/batiment/batiment.model';
import { AdressePipe } from '@shared/pipes/adresse.pipe';
import { NoValuePipe } from '@shared/pipes/no-value.pipe';
import { BadgeComponent } from '@shared/components/badge/badge.component';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { InfoboxComponent } from '@shared/components/infobox/infobox.component';
import { LinkComponent } from '@shared/components/link/link.component';
import { UsageComponent } from '@shared/components/usage/usage.component';
import {
  getUpdatedRnbLabel,
  ReconfigurationFieldChange,
  ReconfigurationFieldKey,
} from '@features/reconfiguration-batiment/reconfiguration-batiment.utils';
import { ReconfigurationBatimentFacade } from '../../reconfiguration-batiment.facade';
import { DiffFieldComponent } from '../diff-field/diff-field.component';

@Component({
  selector: 'ipper-reconfiguration-recap',
  templateUrl: './reconfiguration-recap.component.html',
  styleUrl: './reconfiguration-recap.component.less',
  imports: [
    AdressePipe,
    IconComponent,
    BadgeComponent,
    LinkComponent,
    UsageComponent,
    DiffFieldComponent,
    DatePipe,
    NoValuePipe,
    InfoboxComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ReconfigurationRecapComponent {
  private readonly _facade = inject(ReconfigurationBatimentFacade);

  protected readonly niveauHpeLabels = NIVEAU_HPE_LABELS;
  protected readonly site = this._facade.site;
  protected readonly reconfigurationDiff = this._facade.reconfigurationDiff;
  protected readonly batimentRecaps = this._facade.batimentRecaps;
  protected readonly unassignedRnbs = this._facade.unassignedRnbs;
  protected readonly buildingColors = this._facade.buildingColors;
  protected readonly getUpdatedRnbLabel = getUpdatedRnbLabel;
  protected readonly expandedBatimentIds = signal<Set<string>>(new Set());

  protected toggleDetails(batimentId: string): void {
    this.expandedBatimentIds.update((ids) => {
      const next = new Set(ids);
      if (next.has(batimentId)) next.delete(batimentId);
      else next.add(batimentId);
      return next;
    });
  }

  protected hasModifiedField(
    key: ReconfigurationFieldKey,
    diffFields: ReconfigurationFieldChange[],
  ): boolean {
    return diffFields.some((field) => field.key === key);
  }
}
