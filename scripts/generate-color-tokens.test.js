/**
 * Tests for generate-color-primitives.js and generate-color-tokens.js
 * Run with: node scripts/generate-color-tokens.test.js
 */

// ============================================
// Shared helper function
// ============================================

function removePrefix(name, prefix) {
  if (name.startsWith(prefix + '-')) {
    return name.slice(prefix.length + 1);
  }
  return name;
}

// ============================================
// buildVarName tests (from generate-color-primitives.js)
// ============================================

function buildVarName(pathParts) {
  const category = pathParts[0];
  const subcategory = pathParts[1];
  const tokenName = pathParts[2];

  // Two-level paths (e.g., table-row.neutral)
  if (pathParts.length === 2) {
    return `--${pathParts.join('-')}`;
  }

  if (pathParts.length === 3) {
    // Case: other.other.yellow-green -> other-yellow-green
    if (category === subcategory) {
      return `--${category}-${tokenName}`;
    }

    // If subcategory starts with category-, remove the subcategory
    // and also remove category prefix from tokenName if present
    if (subcategory.startsWith(category + '-')) {
      const cleanTokenName = removePrefix(tokenName, category);
      return `--${category}-${cleanTokenName}`;
    }
  }

  // Fallback: join with dashes
  return '--' + pathParts.join('-');
}

// ============================================
// transformTargetVariableName tests (from generate-color-tokens.js)
// ============================================

function transformTargetVariableName(targetName) {
  const parts = targetName.split('/');

  // Two-level paths (e.g., base/main, table-row/neutral)
  if (parts.length === 2) {
    return parts.join('-');
  }

  if (parts.length === 3) {
    const [category, subcategory, tokenName] = parts;

    // If subcategory starts with category-, remove the subcategory
    // and also remove category prefix from tokenName if present
    if (subcategory.startsWith(category + '-')) {
      const cleanTokenName = removePrefix(tokenName, category);
      return `${category}-${cleanTokenName}`;
    }
  }

  // Fallback: join with dashes
  return parts.join('-');
}

// ============================================
// buildVarNameTokens tests (from generate-color-tokens.js)
// ============================================

function buildVarNameTokens(category, name) {
  // If name equals category, just use category (e.g., shadow.shadow -> --shadow)
  if (name === category) {
    return `--${category}`;
  }
  // If name starts with category-, remove the duplicate prefix
  const cleanName = removePrefix(name, category);
  return `--${category}-${cleanName}`;
}

// ============================================
// transformInternalReference tests (from generate-color-tokens.js)
// ============================================

function transformInternalReference(ref) {
  const cleaned = ref.replace(/[{}]/g, '');
  const parts = cleaned.split('.');

  if (parts.length === 2) {
    const [category, name] = parts;
    // If name equals category, just use category (e.g., shadow.shadow -> shadow)
    if (name === category) {
      return category;
    }
    // If name starts with category-, remove the duplicate prefix
    const cleanName = removePrefix(name, category);
    return `${category}-${cleanName}`;
  }

  // Fallback: join with dashes
  return cleaned.replace(/\./g, '-');
}

// ============================================
// Test runner
// ============================================

let passed = 0;
let failed = 0;

function test(name, actual, expected) {
  if (actual === expected) {
    console.log(`✅ ${name}`);
    passed++;
  } else {
    console.log(`❌ ${name}`);
    console.log(`   Expected: ${expected}`);
    console.log(`   Actual:   ${actual}`);
    failed++;
  }
}

console.log('\n=== buildVarName tests (primitives) ===\n');

// Two-level paths
test('table-row.neutral', buildVarName(['table-row', 'neutral']), '--table-row-neutral');
test('base.main', buildVarName(['base', 'main']), '--base-main');
test('text.primary', buildVarName(['text', 'primary']), '--text-primary');

// Three-level paths with category === subcategory
test('other.other.yellow-green', buildVarName(['other', 'other', 'yellow-green']), '--other-yellow-green');
test('other.other.camel', buildVarName(['other', 'other', 'camel']), '--other-camel');

// Three-level paths with subcategory starting with category-
test('main.main-accent.accent-plus-65', buildVarName(['main', 'main-accent', 'accent-plus-65']), '--main-accent-plus-65');
test('main.main-accent.accent-base', buildVarName(['main', 'main-accent', 'accent-base']), '--main-accent-base');
test('main.main-alpha.accent-alpha-2', buildVarName(['main', 'main-alpha', 'accent-alpha-2']), '--main-accent-alpha-2');
test('secondary.secondary-accent.accent-plus-50', buildVarName(['secondary', 'secondary-accent', 'accent-plus-50']), '--secondary-accent-plus-50');
test('outstanding.outstanding-accent.accent-minus-15', buildVarName(['outstanding', 'outstanding-accent', 'accent-minus-15']), '--outstanding-accent-minus-15');

// Neutral - now removes duplicate prefix
test('neutral.neutral-base.neutral-100', buildVarName(['neutral', 'neutral-base', 'neutral-100']), '--neutral-100');
test('neutral.neutral-alpha.neutral-alpha-40', buildVarName(['neutral', 'neutral-alpha', 'neutral-alpha-40']), '--neutral-alpha-40');

// Signal - now removes duplicate prefix
test('signal.signal-success.signal-success-95', buildVarName(['signal', 'signal-success', 'signal-success-95']), '--signal-success-95');
test('signal.signal-warning.warning-95', buildVarName(['signal', 'signal-warning', 'warning-95']), '--signal-warning-95');
test('signal.signal-error.error-50', buildVarName(['signal', 'signal-error', 'error-50']), '--signal-error-50');
test('signal.signal-success-alpha.success-alpha-2', buildVarName(['signal', 'signal-success-alpha', 'success-alpha-2']), '--signal-success-alpha-2');

console.log('\n=== transformTargetVariableName tests ===\n');

// Two-level paths
test('text/primary', transformTargetVariableName('text/primary'), 'text-primary');
test('base/main', transformTargetVariableName('base/main'), 'base-main');
test('table-row/neutral', transformTargetVariableName('table-row/neutral'), 'table-row-neutral');

// Three-level paths - now removes duplicate prefix
test('main/main-accent/accent-base', transformTargetVariableName('main/main-accent/accent-base'), 'main-accent-base');
test('main/main-accent/accent-minus-10', transformTargetVariableName('main/main-accent/accent-minus-10'), 'main-accent-minus-10');
test('main/main-alpha/accent-alpha-15', transformTargetVariableName('main/main-alpha/accent-alpha-15'), 'main-accent-alpha-15');
test('neutral/neutral-base/neutral-100', transformTargetVariableName('neutral/neutral-base/neutral-100'), 'neutral-100');
test('neutral/neutral-alpha/neutral-alpha-40', transformTargetVariableName('neutral/neutral-alpha/neutral-alpha-40'), 'neutral-alpha-40');
test('signal/signal-success/signal-success-40', transformTargetVariableName('signal/signal-success/signal-success-40'), 'signal-success-40');
test('signal/signal-warning/warning-35', transformTargetVariableName('signal/signal-warning/warning-35'), 'signal-warning-35');
test('signal/signal-error/error-50', transformTargetVariableName('signal/signal-error/error-50'), 'signal-error-50');
test('outstanding/outstanding-accent/accent-minus-15', transformTargetVariableName('outstanding/outstanding-accent/accent-minus-15'), 'outstanding-accent-minus-15');

console.log('\n=== buildVarNameTokens tests ===\n');

// Normal cases
test('text, primary', buildVarNameTokens('text', 'primary'), '--text-primary');
test('surface, background-empty', buildVarNameTokens('surface', 'background-empty'), '--surface-background-empty');

// Duplicate prefix removal
test('brand, brand-primary', buildVarNameTokens('brand', 'brand-primary'), '--brand-primary');
test('brand, brand-secondary', buildVarNameTokens('brand', 'brand-secondary'), '--brand-secondary');

// Same name as category
test('shadow, shadow', buildVarNameTokens('shadow', 'shadow'), '--shadow');

console.log('\n=== transformInternalReference tests ===\n');

// Normal cases
test('{text.primary}', transformInternalReference('{text.primary}'), 'text-primary');
test('{surface.background-empty}', transformInternalReference('{surface.background-empty}'), 'surface-background-empty');

// Duplicate prefix removal
test('{brand.brand-primary}', transformInternalReference('{brand.brand-primary}'), 'brand-primary');
test('{brand.brand-secondary}', transformInternalReference('{brand.brand-secondary}'), 'brand-secondary');

// Same name as category
test('{shadow.shadow}', transformInternalReference('{shadow.shadow}'), 'shadow');

// Summary
console.log('\n=== Summary ===\n');
console.log(`Passed: ${passed}`);
console.log(`Failed: ${failed}`);

if (failed > 0) {
  process.exit(1);
}
