export type CssClassModifiers = Record<string, string | boolean>;

/**
 * Given a prefix and a list of optional modifiers, returns a well constructed CSS class for a component.
 *
 * @param prefix Name of the base CSS class.
 * @param modifiers List of key-value modifiers. If the value is boolean, will add the key standalone. If the value is string, will add the key-value pair.
 * @returns `"<prefix> <prefix>--<key>-<value> <prefix>--<key>"` like string.
 * @example
 * cssClasses('actee-component__block', {
 *  disabled: this.disabled(), // false
 *  readonly: this.readonly(), // true
 *  size: this.size(), // "small"
 *  variant: this.variant(), // "primary"
 * })
 * // returns
 * 'actee-component__block actee-component__block--readonly actee-component__block--size-small actee-component__block--variant-primary'
 */
export function cssClasses(prefix: string, modifiers: CssClassModifiers): string {
  return [
    prefix,
    ...Object.entries(modifiers)
      .map(([key, value]) => {
        if (value === false) {
          return null;
        }
        if (value === true) {
          return `${prefix}--${key}`;
        }
        // Value is a string
        return `${prefix}--${key}-${value}`;
      })
      .filter(Boolean),
  ].join(' ');
}
