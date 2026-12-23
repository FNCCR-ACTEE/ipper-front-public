import {
  applyWhen,
  type FieldContext,
  hidden,
  maxLength,
  required,
  type SchemaPath,
} from '@angular/forms/signals';
import { getMessageError } from '@shared/tools/error-messages';
import {
  sirenField,
  type SirenFieldOptions,
} from '@shared/tools/signal-async-validators';
import {
  booleanRequired,
  forbiddenSpecialChars,
  integer,
  maxCurrentYear,
  maxNumberOfField,
  minNumber,
  minNumberOfField,
  numberFormat,
  unique,
  yearFormat,
} from '@shared/tools/signal-validators';
import { Usage } from '@shared/tools/usages.utils';

export const BATIMENT_NOM_MAX_LENGTH = 50;
export const SURFACE_CHAUFFEE_MAX_ERROR = 'surfaceChauffeeMax';
export const SURFACE_PLANCHER_MIN_ERROR = 'surfacePlancherMin';
export const DUPLICATE_BATIMENT_NAME_ERROR = 'duplicateBatimentName';

export interface BatimentNomRulesContext {
  otherBatimentNames?: (ctx: FieldContext<string>) => string[];
}

export interface BatimentSurfacePaths {
  surfacePlancher: SchemaPath<string>;
  surfaceChauffee: SchemaPath<string>;
  estChauffeRefroidi: SchemaPath<boolean | null>;
}

export interface BatimentSurfaceRulesOptions {
  surfacePlancherRequired: boolean;
}

export interface BatimentSirenPaths {
  sirenProprietaire: SchemaPath<string>;
  sirenOccupant: SchemaPath<string>;
}

export function applyBatimentNomRules(
  nomPath: SchemaPath<string>,
  context: BatimentNomRulesContext = {},
): void {
  required(nomPath, { message: getMessageError('ER_002') });
  maxLength(nomPath, BATIMENT_NOM_MAX_LENGTH, {
    message: getMessageError('ER_007', { max: BATIMENT_NOM_MAX_LENGTH }),
  });
  forbiddenSpecialChars(nomPath);
  if (context.otherBatimentNames) {
    unique(nomPath, context.otherBatimentNames, {
      kind: DUPLICATE_BATIMENT_NAME_ERROR,
      message: getMessageError('ER_021'),
    });
  }
}

function applyIntegerRules(path: SchemaPath<string>): void {
  numberFormat(path);
  integer(path);
}

export function applySurfaceRules(
  paths: BatimentSurfacePaths,
  options: BatimentSurfaceRulesOptions,
): void {
  const { surfacePlancher, surfaceChauffee, estChauffeRefroidi } = paths;

  if (options.surfacePlancherRequired) {
    required(surfacePlancher, { message: getMessageError('ER_002') });
  }
  applyIntegerRules(surfacePlancher);
  minNumber(surfacePlancher, 1);
  applyWhen(
    surfacePlancher,
    ({ valueOf }) => valueOf(estChauffeRefroidi) === true,
    (path) =>
      minNumberOfField(path, surfaceChauffee, {
        kind: SURFACE_PLANCHER_MIN_ERROR,
        message: getMessageError('ER_043'),
      }),
  );

  hidden(surfaceChauffee, ({ valueOf }) => valueOf(estChauffeRefroidi) !== true);
  required(surfaceChauffee, {
    message: getMessageError('ER_002'),
    when: ({ valueOf }) => valueOf(estChauffeRefroidi) === true,
  });
  applyIntegerRules(surfaceChauffee);
  maxNumberOfField(surfaceChauffee, surfacePlancher, {
    kind: SURFACE_CHAUFFEE_MAX_ERROR,
    message: getMessageError('ER_039'),
  });

  booleanRequired(estChauffeRefroidi, { message: getMessageError('ER_002') });
}

export function applyAnneeConstructionRules(anneePath: SchemaPath<string>): void {
  yearFormat(anneePath);
  maxCurrentYear(anneePath);
}

export type BatimentSirenRulesOptions = Pick<
  SirenFieldOptions,
  'debounceMs' | 'lookupOnlyWhenDirty'
>;

export function applySirenRules(
  paths: BatimentSirenPaths,
  options: BatimentSirenRulesOptions = {},
): void {
  const sirenOptions = { ...options, message: getMessageError('ER_033') };
  sirenField(paths.sirenProprietaire, sirenOptions);
  sirenField(paths.sirenOccupant, sirenOptions);
}

export function applyUsageRules(usagePath: SchemaPath<Usage | '' | null>): void {
  required(usagePath, { message: getMessageError('ER_002') });
}
