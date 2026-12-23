import * as fs from 'fs';
import * as path from 'path';

/**
 * Lit le fichier localStorage.config.json et retourne son contenu sous forme
 * de Record<string, string>. Cherche dans e2e/ puis à la racine du projet.
 *
 * Réplique le comportement du cy.task('readLocalStorageConfig') Cypress.
 */
export function readLocalStorageConfig(): Record<string, string> | null {
  const candidates = [
    path.resolve(__dirname, '..', 'localStorage.config.json'),
    path.resolve(__dirname, '..', '..', 'localStorage.config.json'),
  ];

  for (const configPath of candidates) {
    try {
      const data = fs.readFileSync(configPath, 'utf-8');
      const parsed = JSON.parse(data) as Record<string, unknown>;
      const result: Record<string, string> = {};
      for (const [key, value] of Object.entries(parsed)) {
        result[key] =
          value !== null && typeof value === 'object'
            ? JSON.stringify(value)
            : String(value);
      }
      return result;
    } catch {
      continue;
    }
  }

  return null;
}
