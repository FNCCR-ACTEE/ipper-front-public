import type { SelectOption } from '@shared/components/forms/select-input/select-input.component';

// TODO Ajout du label (exemple identifiant PRM/PCE, ...)
export interface FieldConfig {
  visible?: boolean;
  required?: boolean;
  readonly?: boolean;
  options?: SelectOption[];
  defaultValue?: string | number | boolean | null;
  isUniq?: boolean;
  minlength?: number;
  maxlength?: number;
}

/**
 * Type générique qui génère une configuration de formulaire
 * à partir d'un type de valeur de formulaire.
 *
 * @template T - Type du formulaire (ex: { name: string, age: number })
 * @returns Un objet avec la même structure mais des valeurs FieldConfig
 *
 * @example
 * type MyFormValue = { name: string; age: number };
 * type MyFormConfig = FormConfig<MyFormValue>;
 * // Résultat: { name: FieldConfig; age: FieldConfig }
 */
export type FormConfig<T> = {
  [K in keyof T]: FieldConfig;
};

/**
 * Type qui extrait les noms de champs d'un type de formulaire
 *
 * @template T - Type du formulaire
 * @returns Union des noms de champs
 *
 * @example
 * type MyFormValue = { name: string; age: number };
 * type MyFieldName = FormFieldName<MyFormValue>;
 * // Résultat: "name" | "age"
 */
export type FormFieldName<T> = keyof T;
