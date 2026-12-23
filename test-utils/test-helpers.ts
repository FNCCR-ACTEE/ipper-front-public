/**
 * Mapping des rôles ARIA implicites vers leurs sélecteurs CSS.
 * Permet à getByRole/getAllByRole de trouver les éléments par rôle
 * qu'il soit explicite ([role="..."]) ou implicite (tag HTML natif).
 */
const IMPLICIT_ROLE_SELECTORS: Record<string, string> = {
  button: 'button, input[type="button"], input[type="submit"], input[type="reset"]',
  navigation: 'nav',
  heading: 'h1, h2, h3, h4, h5, h6',
  link: 'a[href]',
  list: 'ul, ol',
  listitem: 'li',
  textbox:
    'input:not([type]), input[type="text"], input[type="email"], input[type="url"], input[type="tel"], input[type="search"], textarea',
};

function buildRoleSelector(role: string): string {
  const implicit = IMPLICIT_ROLE_SELECTORS[role];
  const explicit = `[role="${role}"]`;
  return implicit ? `${implicit}, ${explicit}` : explicit;
}

/**
 * Récupère le premier élément correspondant à un rôle ARIA (explicite ou implicite).
 */
export function getByRole(element: HTMLElement, role: string): HTMLElement | null {
  return element.querySelector<HTMLElement>(buildRoleSelector(role));
}

/**
 * Récupère tous les éléments correspondant à un rôle ARIA (explicite ou implicite).
 */
export function getAllByRole(element: HTMLElement, role: string): HTMLElement[] {
  return Array.from(element.querySelectorAll<HTMLElement>(buildRoleSelector(role)));
}

/**
 * Récupère un heading (h1-h6) par son niveau.
 * Basé sur le rôle implicite "heading" des éléments h1-h6.
 */
export function getHeading(
  element: HTMLElement,
  level: 1 | 2 | 3 | 4 | 5 | 6,
): HTMLHeadingElement | null {
  return element.querySelector<HTMLHeadingElement>(`h${level}`);
}

/**
 * Récupère un bouton par son label textuel ou son aria-label.
 * Recherche par rôle "button" (implicite et explicite).
 */
export function getButton(element: HTMLElement, label: string): HTMLElement | null {
  return (
    getAllByRole(element, 'button').find((btn) => {
      const text = btn.textContent?.trim() ?? '';
      const ariaLabel = btn.getAttribute('aria-label') ?? '';
      return text.includes(label) || ariaLabel.includes(label);
    }) ?? null
  );
}

/**
 * Récupère la valeur (dd) associée à un terme (dt) dans une liste de définitions.
 * Utilise la structure sémantique HTML dt/dd au lieu de sélecteurs de classe.
 */
export function getDefinition(element: HTMLElement, term: string): string | null {
  const dts = element.querySelectorAll('dt');
  const dt = Array.from(dts).find((el) => el.textContent?.trim() === term);
  return dt?.nextElementSibling?.textContent?.trim() ?? null;
}
