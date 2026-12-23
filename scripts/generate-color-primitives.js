/**
 * scripts/generate-color-primitives.js
 *
 * Génère un fichier LESS de color primitives à partir d'un fichier JSON Figma.
 *
 * Usage:
 *   node scripts/generate-color-primitives.js --input <chemin-json> --theme <nom-theme>
 *
 * Paramètres:
 *   --input  : chemin vers le fichier JSON Figma (requis)
 *   --theme  : nom du data-theme (optionnel, si absent utilise body:not([data-theme]))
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
    } else if (args[i] === '--theme' && args[i + 1]) {
      result.theme = args[++i];
    }
  }

  return result;
}

// Convert hex color to RGB components
function hexToRgb(hex) {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return result ? {
    r: parseInt(result[1], 16),
    g: parseInt(result[2], 16),
    b: parseInt(result[3], 16)
  } : null;
}

// Transform a reference string like {base.main} or {main.main-alpha.accent-alpha-3} to var(--...)
// Apply the same naming logic as buildVarName
function transformReference(ref) {
  // Remove curly braces
  const cleaned = ref.replace(/[{}]/g, '');
  // Split by dots to get path parts
  const parts = cleaned.split('.');

  // Apply buildVarName-like logic to the reference
  if (parts.length === 2) {
    return `var(--${parts.join('-')})`;
  }

  if (parts.length === 3) {
    const [category, subcategory, tokenName] = parts;

    // If subcategory starts with category-, remove the subcategory
    // and also remove category prefix from tokenName if present
    // Examples:
    //   main.main-alpha.accent-alpha-3 -> main-accent-alpha-3
    //   signal.signal-error.error-75 -> signal-error-75
    //   signal.signal-success.signal-success-95 -> signal-success-95
    if (subcategory.startsWith(category + '-')) {
      const cleanTokenName = removePrefix(tokenName, category);
      return `var(--${category}-${cleanTokenName})`;
    }
  }

  // Fallback: join with dashes
  return `var(--${parts.join('-')})`;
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

// Build CSS variable name from JSON path
// Examples from Figma JSON -> Expected CSS variable:
//   main.main-accent.accent-plus-65 -> --main-accent-plus-65
//   main.main-alpha.accent-alpha-2 -> --main-accent-alpha-2
//   neutral.neutral-base.neutral-100 -> --neutral-100
//   neutral.neutral-alpha.neutral-alpha-2 -> --neutral-alpha-2
//   signal.signal-success.signal-success-95 -> --signal-success-95
//   signal.signal-success-alpha.success-alpha-2 -> --signal-success-alpha-2
//   signal.signal-warning.signal-warning-95 -> --signal-warning-95
//   other.other.yellow-green -> --other-yellow-green
//   table-row.neutral -> --table-row-neutral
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
    // Examples:
    //   main.main-accent.accent-plus-65 -> --main-accent-plus-65
    //   signal.signal-warning.warning-95 -> --signal-warning-95
    //   neutral.neutral-base.neutral-100 -> --neutral-100
    //   signal.signal-success.signal-success-95 -> --signal-success-95
    if (subcategory.startsWith(category + '-')) {
      // Remove category prefix from tokenName if it starts with it
      const cleanTokenName = removePrefix(tokenName, category);
      return `--${category}-${cleanTokenName}`;
    }
  }

  // Fallback: join with dashes
  return '--' + pathParts.join('-');
}

// Extract color value from token
function extractColorValue(token) {
  const value = token.$value;

  // If value is a reference string like {base.main}
  if (typeof value === 'string' && value.startsWith('{')) {
    return transformReference(value);
  }

  // If value is an object with hex and alpha
  if (typeof value === 'object' && value.hex) {
    const hex = value.hex.toLowerCase();
    const alpha = value.alpha !== undefined ? value.alpha : 1;

    if (alpha < 1) {
      const rgb = hexToRgb(hex);
      if (rgb) {
        // Round alpha to reasonable precision
        const roundedAlpha = Math.round(alpha * 100) / 100;
        return `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${roundedAlpha})`;
      }
    }

    return hex;
  }

  return null;
}

// Recursively collect all color tokens
function collectTokens(obj, pathParts = [], tokens = {}) {
  for (const key of Object.keys(obj)) {
    // Skip $extensions and other $ properties at root level
    if (key.startsWith('$')) continue;

    const value = obj[key];
    // Normalize key: replace spaces with dashes
    const normalizedKey = key.replace(/\s+/g, '-');
    const currentPath = [...pathParts, normalizedKey];

    // Check if this is a token (has $type)
    if (value.$type === 'color') {
      const varName = buildVarName(currentPath);
      const colorValue = extractColorValue(value);

      if (colorValue) {
        // Get the category (first level)
        const category = pathParts[0] || key;

        if (!tokens[category]) {
          tokens[category] = [];
        }

        tokens[category].push({
          name: varName,
          value: colorValue
        });
      }
    }
    // Recurse into nested objects
    else if (typeof value === 'object' && value !== null) {
      collectTokens(value, currentPath, tokens);
    }
  }

  return tokens;
}

// Format category name for comment
function formatCategoryName(category) {
  return category.charAt(0).toUpperCase() + category.slice(1).replace(/-/g, ' ');
}

// Generate LESS content
function generateLess(tokens, theme) {
  const lines = [];

  // Header
  const themeName = theme ? theme.charAt(0).toUpperCase() + theme.slice(1) : 'Default';
  lines.push('/**');
  lines.push(` * ${themeName} Color Primitives`);
  lines.push(' * Generated from Figma tokens');
  lines.push(' */');
  lines.push('');

  // Selector
  if (!theme) {
    lines.push(':root:not([data-theme]) {');
  } else if (theme === 'laureat' || theme === 'ipper') {
    lines.push(':root {');
  } else {
    lines.push(`:root[data-theme='${theme}'] {`);
  }
  lines.push('');

  // Categories
  const categories = Object.keys(tokens);
  for (let i = 0; i < categories.length; i++) {
    const category = categories[i];
    const categoryTokens = tokens[category];

    lines.push(`  /* ${formatCategoryName(category)} */`);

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
    console.error('Usage: node scripts/generate-color-primitives.js --input <chemin-json> --theme <nom-theme>');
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
  const lessContent = generateLess(tokens, args.theme);

  // Determine output path
  const themeName = args.theme || 'default';
  const outputPath = path.resolve(`src/app/assets/styles/tokens/${themeName}-color-primitives.less`);

  // Write output
  fs.writeFileSync(outputPath, lessContent, 'utf-8');
  console.log(`✅ Fichier généré: ${outputPath}`);
}

main();
