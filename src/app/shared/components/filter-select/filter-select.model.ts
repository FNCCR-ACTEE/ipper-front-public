export interface FilterSelectOption<V extends string | number = string> {
  value: V;
  label: string;
  /** Nombre d'éléments retournés par le filtre, affiché entre parenthèses après le label */
  count?: number;
  /** Variante visuelle de l'option ('error' : texte en --text-error) */
  variant?: FilterSelectOptionVariant;
}

export type FilterSelectOptionVariant = 'default' | 'error';
