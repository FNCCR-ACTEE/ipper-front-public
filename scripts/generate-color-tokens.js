/**
 * scripts/generate-color-tokens.js
 *
 * Génère un fichier LESS de color tokens à partir d'un fichier JSON Figma.
 * Les tokens référencent les primitives via des CSS custom properties.
 *
 * Usage:
 *   node scripts/generate-color-tokens.js --input <chemin-json>
 *
 * Paramètres:
 *   --input  : chemin vers le fichier JSON Figma (requis)
 *
 * Règle importante:
 *   Ne génère PAS une variable si la valeur référencée est identique au nom de la variable
 *   (ex: --text-primary: var(--text-primary) est ignoré)
 */

const fs = require('fs');
const path = require('path');

// Parse command line arguments
function parseArgs() {
  const args = process.argv.slice(2);
  const result = {};

  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--input' && args[i + 1]) {
      result.input = args[++i];
    }
  }

  return result;
}

// Remove duplicate prefix from a name
// Examples:
//   removePrefix("neutral-100", "neutral") -> "100"
//   removePrefix("signal-success-95", "signal") -> "success-95"
//   removePrefix("accent-plus-65", "main") -> "accent-plus-65" (no change)
function removePrefix(name, prefix) {
  if (name.startsWith(prefix + '-')) {
    return name.slice(prefix.length + 1);
  }
  return name;
}

// Transform targetVariableName to CSS variable reference
// Uses the same logic as generate-color-primitives.js buildVarName
// Examples:
//   "text/primary" -> "text-primary"
//   "base/main" -> "base-main"
//   "main/main-accent/accent-base" -> "main-accent-base"
//   "main/main-accent/accent-minus-10" -> "main-accent-minus-10"
//   "main/main-alpha/accent-alpha-15" -> "main-accent-alpha-15"
//   "neutral/neutral-base/neutral-100" -> "neutral-100"
//   "neutral/neutral-alpha/neutral-alpha-40" -> "neutral-alpha-40"
//   "signal/signal-success/signal-success-40" -> "signal-success-40"
//   "signal/signal-warning/signal-warning-35" -> "signal-warning-35"
//   "signal/signal-error/error-50" -> "signal-error-50"
//   "outstanding/outstanding-accent/accent-minus-15" -> "outstanding-accent-minus-15"
//   "table-row/neutral" -> "table-row-neutral"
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
    // Examples:
    //   main/main-accent/accent-minus-10 -> main-accent-minus-10
    //   signal/signal-warning/warning-35 -> signal-warning-35
    //   neutral/neutral-base/neutral-100 -> neutral-100
    //   signal/signal-success/signal-success-40 -> signal-success-40
    if (subcategory.startsWith(category + '-')) {
      const cleanTokenName = removePrefix(tokenName, category);
      return `${category}-${cleanTokenName}`;
    }
  }

  // Fallback: join with dashes
  return parts.join('-');
}

// Transform a reference string like {text.primary} or {surface.background-empty} to CSS var name
// Also removes duplicate prefixes (e.g., {brand.brand-primary} -> brand-primary)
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

// Build CSS variable name from JSON path (category.name)
// Removes duplicate prefix if name starts with category
// Examples:
//   buildVarName("brand", "brand-primary") -> "--brand-primary"
//   buildVarName("shadow", "shadow") -> "--shadow"
//   buildVarName("text", "primary") -> "--text-primary"
function buildVarName(category, name) {
  // If name equals category, just use category (e.g., shadow.shadow -> --shadow)
  if (name === category) {
    return `--${category}`;
  }
  // If name starts with category-, remove the duplicate prefix
  // e.g., brand.brand-primary -> --brand-primary
  const cleanName = removePrefix(name, category);
  return `--${category}-${cleanName}`;
}

// Get the reference variable name from a token
function getReference(token) {
  const value = token.$value;

  // If value is a string reference like {text.primary}
  if (typeof value === 'string' && value.startsWith('{')) {
    return transformInternalReference(value);
  }

  // If there's aliasData, use targetVariableName
  const aliasData = token.$extensions?.['com.figma.aliasData'];
  if (aliasData?.targetVariableName) {
    return transformTargetVariableName(aliasData.targetVariableName);
  }

  return null;
}

// Collect all tokens from the JSON
function collectTokens(data) {
  const tokens = {};

  for (const category of Object.keys(data)) {
    // Skip $extensions and other $ properties
    if (category.startsWith('$')) continue;

    const categoryData = data[category];
    if (typeof categoryData !== 'object') continue;

    tokens[category] = [];

    for (const name of Object.keys(categoryData)) {
      if (name.startsWith('$')) continue;

      const token = categoryData[name];
      if (token.$type !== 'color') continue;

      const varName = buildVarName(category, name);
      const reference = getReference(token);

      if (reference) {
        // Skip if variable name equals reference (circular reference)
        // e.g., --text-primary: var(--text-primary)
        if (varName === `--${reference}`) {
          continue;
        }

        tokens[category].push({
          name: varName,
          value: `var(--${reference})`
        });
      }
    }

    // Remove empty categories
    if (tokens[category].length === 0) {
      delete tokens[category];
    }
  }

  return tokens;
}

// Format category name for comment
function formatCategoryName(category) {
  const formatted = category.charAt(0).toUpperCase() + category.slice(1);
  return formatted.replace(/-/g, ' ') + ' Colors';
}

// Generate LESS content
function generateLess(tokens) {
  const lines = [];

  // Header
  lines.push('/**');
  lines.push(' * Color Design Tokens');
  lines.push(' * Generated from Figma Shared.tokens.json');
  lines.push(' * References primitives via CSS custom properties');
  lines.push(' */');
  lines.push('');
  lines.push(':root {');

  // Categories
  const categories = Object.keys(tokens);
  for (let i = 0; i < categories.length; i++) {
    const category = categories[i];
    const categoryTokens = tokens[category];

    // Add comment for category
    if (category === 'icon') {
      lines.push('  /* Icon Colors - Reference text tokens for consistency */');
    } else {
      lines.push(`  /* ${formatCategoryName(category)} */`);
    }

    for (const token of categoryTokens) {
      lines.push(`  ${token.name}: ${token.value};`);
    }

    // Add empty line between categories (except after last)
    if (i < categories.length - 1) {
      lines.push('');
    }
  }

  lines.push('}');
  lines.push('');

  return lines.join('\n');
}

// Main function
function main() {
  const args = parseArgs();

  if (!args.input) {
    console.error('❌ Paramètre --input requis');
    console.error('Usage: node scripts/generate-color-tokens.js --input <chemin-json>');
    process.exit(1);
  }

  // Read input file
  const inputPath = path.resolve(args.input);
  if (!fs.existsSync(inputPath)) {
    console.error(`❌ Fichier non trouvé: ${inputPath}`);
    process.exit(1);
  }

  const jsonContent = fs.readFileSync(inputPath, 'utf-8');
  const data = JSON.parse(jsonContent);

  // Collect tokens
  const tokens = collectTokens(data);

  // Generate LESS
  const lessContent = generateLess(tokens);

  // Output path
  const outputPath = path.resolve('src/app/assets/styles/tokens/color-tokens.less');

  // Write output
  fs.writeFileSync(outputPath, lessContent, 'utf-8');
  console.log(`✅ Fichier généré: ${outputPath}`);
}

main();
