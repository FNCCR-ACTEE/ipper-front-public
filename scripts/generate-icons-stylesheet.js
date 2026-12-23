/**
 * scripts/generate-icons-stylesheet.js
 *
 * Génère automatiquement :
 * 1. Un fichier LESS (_generated-icons.less)
 * 2. Un fichier TypeScript (icon-names.ts) pour typer le nom des icônes
 */

const fs = require('fs');
const path = require('path');

// Resolve paths relative to project root (parent of scripts folder)
const projectRoot = path.resolve(__dirname, '..');
const iconsDir = path.join(projectRoot, 'public/assets/icons');
const lessOutput = path.join(projectRoot, 'src/app/shared/components/icons/icon/icons.less');
const tsOutput = path.join(projectRoot, 'src/app/shared/components/icons/icon/icon-names.ts');

function generateIcons() {
  if (!fs.existsSync(iconsDir)) {
    console.error(`❌ Le dossier ${iconsDir} n'existe pas.`);
    process.exit(1);
  }

  const files = fs.readdirSync(iconsDir).filter(f => f.endsWith('.svg'));

  if (files.length === 0) {
    console.warn('⚠️  Aucun fichier SVG trouvé dans', iconsDir);
    return;
  }

  const iconNames = files.map(f => path.basename(f, '.svg'));

  // === Génération du LESS ===
  let less = `// 🚀 Fichier généré automatiquement — ne pas modifier à la main
`;

  for (const file of files) {
    const name = path.basename(file, '.svg');
    less += `
&.${name} {
  .icon-image {
    mask-image: url('/assets/icons/${file}');
    -webkit-mask-image: url('/assets/icons/${file}');
  }
}
`;
  }

  fs.writeFileSync(lessOutput, less, 'utf-8');
  console.log(`✅ Fichier LESS généré : ${lessOutput}`);

  // === Génération du TypeScript ===
  const ts = `// 🚀 Fichier généré automatiquement — ne pas modifier à la main
export const ICON_NAMES = [
${iconNames.map(name => `  '${name}',`).join('\n')}
] as const;

export type IconName = (typeof ICON_NAMES)[number];
`;

  fs.writeFileSync(tsOutput, ts, 'utf-8');
  console.log(`✅ Fichier TypeScript généré : ${tsOutput}`);
}

generateIcons();