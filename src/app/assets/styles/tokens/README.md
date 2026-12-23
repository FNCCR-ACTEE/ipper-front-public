# ACTEE Design System - CSS Tokens

This directory contains the CSS design tokens for the ACTEE Design System.

## Usage

### Import All Styles (Recommended)

Import the complete stylesheet that includes tokens and all component styles:

```css
/* In your global CSS file (e.g., styles.css) */
@import '@actee/design-system/styles';
```

### Import Only Design Tokens

If you only need the design tokens without component styles:

```css
/* Import design tokens only */
@import '@actee/design-system/tokens';
```

### Alternative Import Methods

#### In angular.json
```json
{
  "styles": [
    "node_modules/@actee/design-system/src/lib/tokens/design-tokens.css",
    "src/styles.css"
  ]
}
```

#### In main.ts (Angular 17+)
```typescript
import '@actee/design-system/tokens';
```

### Import Individual Component Styles

Import specific component styles:

```css
/* Button component styles */
@import '@actee/design-system/components/button';

/* Input component styles */
@import '@actee/design-system/components/input';
```

## Available CSS Variables

### Colors
- `--text-primary`: Primary text color (#2e2e2e)
- `--text-secondary`: Secondary text color (#5b5b5b)
- `--text-disabled`: Disabled text color (#bbbbbb)
- `--text-contrast`: High contrast text color (#ffffff)

### Button Colors
- `--surface-button-primary`: Primary button background (#0b16a6)
- `--surface-button-hover`: Button hover state (#081077)
- `--surface-button-secondary`: Secondary button background (#b7bcfa)

### Input Colors
- `--input-text-primary`: Input text color (#2e2e2e)
- `--text-error`: Input error text color (#b62125)
- `--input-stroke-error`: Input error border color (#d42b28)
- `--input-background-empty`: Input background (#ffffff)

### Typography
- `--font-family-text`: Primary font family ('Marianne', sans-serif)
- `--font-size-button`: Button font size (14px)
- `--font-weight-regular`: Regular font weight (400)
- `--font-weight-medium`: Medium font weight (500)

### Spacing
- `--spacing-xs`: Extra small spacing (4px)
- `--spacing-sm`: Small spacing (8px)
- `--spacing-md`: Medium spacing (12px)
- `--spacing-base`: Base spacing (16px)
- `--spacing-lg`: Large spacing (24px)
- `--spacing-xl`: Extra large spacing (32px)

### Border Radius
- `--border-radius-standard`: Standard border radius (6px)

### Animation
- `--transition-default`: Default transition (all 0.2s ease)
- `--transition-fast`: Fast transition (all 0.15s ease)

## Custom Usage

You can use these tokens in your own CSS:

```css
.my-custom-component {
  background-color: var(--surface-button-primary);
  color: var(--text-contrast);
  font-family: var(--font-family-text);
  padding: var(--spacing-base);
  border-radius: var(--border-radius-standard);
  transition: var(--transition-default);
}

.my-custom-component:hover {
  background-color: var(--surface-button-hover);
}
```