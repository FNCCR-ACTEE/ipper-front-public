import { formatNumber } from '@angular/common';
import { format, parseISO } from 'date-fns';
import { getPdlTypeEnergieInfo } from '@domains/pdls/pdls.utils';
import {
  formatSiteHistoryConsentementValue,
  getSiteHistoryFieldLabelForKey,
  getSiteHistoryFieldLabelFromDescription,
  getSiteHistoryFieldLabelFromKeys,
  isSiteHistoryBatimentEntityType,
  isSiteHistoryConsentementEntityType,
  isSiteHistorySurfacePlancherKey,
} from './site-history-field-labels';
import {
  SiteHistoryActivity,
  SiteHistoryDayGroup,
  SiteHistoryFieldChange,
  SiteHistoryPdlContext,
  SiteHistoryValueChanges,
} from './site-history.models';

export function groupSiteHistoryByDay(
  activities: SiteHistoryActivity[],
): SiteHistoryDayGroup[] {
  if (!Array.isArray(activities) || activities.length === 0) {
    return [];
  }

  const sortedActivities = [...activities].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  );

  const groups = new Map<string, SiteHistoryActivity[]>();

  for (const activity of sortedActivities) {
    // This date formating is business logic, not display so it can stay here
    const dateKey = format(parseISO(activity.createdAt), 'yyyy-MM-dd');
    const existing = groups.get(dateKey) ?? [];
    existing.push(activity);
    groups.set(dateKey, existing);
  }

  return Array.from(groups.entries()).map(([dateKey, dayActivities]) => ({
    dateKey,
    count: dayActivities.length,
    activities: dayActivities,
  }));
}

export function isPdlAttachmentHistoryValues(
  values: Record<string, unknown> | null | undefined,
): boolean {
  if (!values || typeof values !== 'object') {
    return false;
  }

  return (
    'pdlId' in values ||
    'pdlIdentifier' in values ||
    'pdl_id' in values ||
    'pdl_identifier' in values
  );
}

export function formatPdlAttachmentHistoryValues(
  values: Record<string, unknown>,
  context: SiteHistoryPdlContext,
): string {
  const pdlId = values['pdlId'] ?? values['pdl_id'];
  const pdlIdentifier = values['pdlIdentifier'] ?? values['pdl_identifier'];

  const pdl = typeof pdlId === 'string' ? context.pdlsById[pdlId] : undefined;
  const typeEnergieLabel = pdl
    ? getPdlTypeEnergieInfo(pdl, context.typeEnergies)?.label
    : undefined;

  const parts: string[] = [];

  if (typeEnergieLabel) {
    parts.push(typeEnergieLabel);
  }

  if (typeof pdlIdentifier === 'string' && pdlIdentifier.length > 0) {
    parts.push(pdlIdentifier);
  } else if (pdl?.pdlIdentifier) {
    parts.push(pdl.pdlIdentifier);
  }

  if (parts.length > 0) {
    return parts.join(', ');
  }

  return formatSiteHistoryValues(values) ?? '—';
}

export function formatSiteHistoryValues(
  values: Record<string, unknown> | undefined,
  pdlContext?: SiteHistoryPdlContext,
): string | null {
  if (!values) {
    return null;
  }

  if (pdlContext && isPdlAttachmentHistoryValues(values)) {
    return formatPdlAttachmentHistoryValues(values, pdlContext);
  }

  const formattedValues = Object.entries(values)
    .map(([key, value]) => formatSiteHistoryFieldValue(key, value))
    .filter((value) => value.length > 0);

  if (formattedValues.length === 0) {
    return null;
  }

  return formattedValues.join(', ');
}

function formatSiteHistorySurfacePlancherValue(value: unknown): string | null {
  if (value === null || value === undefined) {
    return null;
  }

  const numericValue = typeof value === 'string' ? parseFloat(value) : Number(value);

  if (Number.isNaN(numericValue)) {
    return null;
  }

  return `${formatNumber(numericValue, 'fr-FR', '1.0-0')} m²`;
}

function formatSiteHistoryFieldValue(key: string, value: unknown): string {
  if (isSiteHistorySurfacePlancherKey(key)) {
    return formatSiteHistorySurfacePlancherValue(value) ?? formatSiteHistoryValue(value);
  }

  return formatSiteHistoryValue(value);
}

function formatSiteHistoryValue(value: unknown): string {
  if (value === null || value === undefined) {
    return '—';
  }

  if (
    typeof value === 'string' ||
    typeof value === 'number' ||
    typeof value === 'boolean'
  ) {
    return String(value);
  }

  if (typeof value === 'object') {
    const objectValue = value as Record<string, unknown>;

    if (typeof objectValue['label'] === 'string') {
      return objectValue['label'];
    }

    if (typeof objectValue['nom'] === 'string') {
      return objectValue['nom'];
    }

    if (typeof objectValue['value'] === 'string') {
      return objectValue['value'];
    }
  }

  return JSON.stringify(value);
}

export function getSiteHistoryChangedFieldKeys(activity: SiteHistoryActivity): string[] {
  const keys = new Set<string>();

  for (const values of [activity.oldValues, activity.newValues]) {
    if (values) {
      Object.keys(values).forEach((key) => keys.add(key));
    }
  }

  return Array.from(keys);
}

export function getSiteHistoryFieldLabel(activity: SiteHistoryActivity): string {
  const changedFieldKeys = getSiteHistoryChangedFieldKeys(activity);
  const labelFromKeys = getSiteHistoryFieldLabelFromKeys(
    changedFieldKeys,
    activity.entityType,
  );

  if (labelFromKeys) {
    return labelFromKeys;
  }

  const labelFromDescription = getSiteHistoryFieldLabelFromDescription(
    activity.description,
    activity.entityType,
  );

  if (labelFromDescription) {
    return labelFromDescription;
  }

  return activity.description;
}

export function getSiteHistoryEntityName(activity: SiteHistoryActivity): string | null {
  return activity.entityName ?? activity.parentEntityName ?? null;
}

export function isSiteHistoryBatimentActivity(activity: SiteHistoryActivity): boolean {
  return isSiteHistoryBatimentEntityType(activity.entityType);
}

export function getSiteHistoryDisplayEntityName(
  activity: SiteHistoryActivity,
  siteName: string | null | undefined,
): string | null {
  if (isSiteHistoryBatimentActivity(activity)) {
    return activity.entityName ?? null;
  }

  return siteName ?? getSiteHistoryEntityName(activity);
}

export function isSiteHistoryImport(activity: SiteHistoryActivity): boolean {
  return !activity.userName?.trim();
}

export function getSiteHistoryActorLabel(activity: SiteHistoryActivity): string {
  if (isSiteHistoryImport(activity)) {
    return activity.description;
  }

  return `par ${activity.userName}`;
}

export function isSiteHistoryCreation(activity: SiteHistoryActivity): boolean {
  return activity.action === 'CREATE' && isSiteHistoryImport(activity);
}

function isMeaningfulSiteHistoryValue(value: unknown): boolean {
  if (value === null || value === undefined) {
    return false;
  }

  if (typeof value === 'string') {
    return value.trim().length > 0;
  }

  return true;
}

export function hasMeaningfulSiteHistoryValues(
  values: Record<string, unknown> | undefined,
): boolean {
  if (!values) {
    return false;
  }

  return Object.values(values).some(isMeaningfulSiteHistoryValue);
}

function isSiteHistoryPdlAttachmentActivity(activity: SiteHistoryActivity): boolean {
  return (
    isPdlAttachmentHistoryValues(activity.oldValues) ||
    isPdlAttachmentHistoryValues(activity.newValues)
  );
}

function isSiteHistorySingleBlockActivity(activity: SiteHistoryActivity): boolean {
  return (
    activity.action === 'UNLINK' ||
    activity.action === 'DELETE' ||
    activity.action === 'LINK' ||
    isSiteHistoryPdlAttachmentActivity(activity)
  );
}

function getSiteHistorySingleFieldChange(
  activity: SiteHistoryActivity,
  pdlContext?: SiteHistoryPdlContext,
  key = '',
): SiteHistoryFieldChange {
  const valueChanges = getSiteHistoryValueChanges(activity, pdlContext);

  return {
    key,
    label: getSiteHistoryFieldLabel(activity),
    removed: valueChanges.removed,
    added: valueChanges.added,
  };
}

function getSiteHistoryFieldChangeForKey(
  activity: SiteHistoryActivity,
  key: string,
): SiteHistoryFieldChange {
  const oldValue = activity.oldValues?.[key];
  const newValue = activity.newValues?.[key];

  return {
    key,
    label: getSiteHistoryFieldLabelForKey(key, activity.entityType) ?? key,
    removed: isMeaningfulSiteHistoryValue(oldValue)
      ? formatSiteHistoryFieldValue(key, oldValue)
      : null,
    added: isMeaningfulSiteHistoryValue(newValue)
      ? formatSiteHistoryFieldValue(key, newValue)
      : null,
  };
}

function getSiteHistoryConsentementFieldChange(
  activity: SiteHistoryActivity,
  key: string,
): SiteHistoryFieldChange {
  const oldValue = activity.oldValues?.[key];
  const newValue = activity.newValues?.[key];

  return {
    key,
    label: getSiteHistoryFieldLabelForKey(key, activity.entityType) ?? key,
    removed: isMeaningfulSiteHistoryValue(oldValue)
      ? formatSiteHistoryConsentementValue(key, oldValue)
      : null,
    added: isMeaningfulSiteHistoryValue(newValue)
      ? formatSiteHistoryConsentementValue(key, newValue)
      : null,
  };
}

function getSiteHistoryConsentementFieldChanges(
  activity: SiteHistoryActivity,
): SiteHistoryFieldChange[] {
  return getSiteHistoryChangedFieldKeys(activity)
    .filter((key) => !/(_by_id|ById)$/.test(key))
    .map((key) => getSiteHistoryConsentementFieldChange(activity, key))
    .filter((change) => change.removed || change.added);
}

export function getSiteHistoryFieldChanges(
  activity: SiteHistoryActivity,
  pdlContext?: SiteHistoryPdlContext,
): SiteHistoryFieldChange[] {
  if (isSiteHistoryConsentementEntityType(activity.entityType)) {
    return getSiteHistoryConsentementFieldChanges(activity);
  }

  if (isSiteHistorySingleBlockActivity(activity)) {
    return [getSiteHistorySingleFieldChange(activity, pdlContext)];
  }

  const keys = getSiteHistoryChangedFieldKeys(activity);

  if (keys.length <= 1) {
    return [getSiteHistorySingleFieldChange(activity, pdlContext, keys[0] ?? '')];
  }

  return keys
    .map((key) => getSiteHistoryFieldChangeForKey(activity, key))
    .filter((change) => change.removed || change.added);
}

export function getSiteHistoryValueChanges(
  activity: SiteHistoryActivity,
  pdlContext?: SiteHistoryPdlContext,
): SiteHistoryValueChanges {
  const format = (values: Record<string, unknown> | undefined): string | null =>
    formatSiteHistoryValues(values, pdlContext);

  if (activity.action === 'UNLINK' || activity.action === 'DELETE') {
    return {
      removed: format(activity.oldValues ?? activity.newValues),
      added: null,
    };
  }

  if (activity.action === 'LINK') {
    return {
      removed: null,
      added: format(activity.newValues),
    };
  }

  if (activity.action === 'CREATE') {
    return {
      removed: null,
      added: format(activity.newValues),
    };
  }

  const hasMeaningfulOldValues = hasMeaningfulSiteHistoryValues(activity.oldValues);

  return {
    removed: hasMeaningfulOldValues ? format(activity.oldValues) : null,
    added: format(activity.newValues),
  };
}
