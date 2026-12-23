import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    // On conserve le défaut du builder Angular (pas d'isolation entre fichiers) :
    // l'activer coûte le triple en temps d'exécution, car l'environnement jsdom,
    // les setup files et les imports sont alors repayés pour chacun des 147
    // fichiers. Les fuites d'état qui l'avaient rendue nécessaire ont été
    // traitées à la source (spies restaurés, fake timers Vitest, constantes de
    // module exposées par getter).
    isolate: false,

    // Jasmine restaurait les spies après chaque test ; Vitest ne le fait pas par
    // défaut, et les appels s'accumulent d'un test à l'autre.
    restoreMocks: true,

    // Depuis Node 25, Node expose son propre `localStorage` global, inutilisable
    // sans `--localstorage-file` : il masque celui de jsdom et casse tous les
    // tests qui l'utilisent. On le désactive dans les workers de test.
    execArgv: ['--no-experimental-webstorage'],
  },
});
