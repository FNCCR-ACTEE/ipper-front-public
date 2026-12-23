// @ts-check
const eslint = require('@eslint/js');
const tseslint = require('typescript-eslint');
const angular = require('angular-eslint');
const eslintConfigPrettier = require('eslint-config-prettier');
const eslintImport = require('eslint-plugin-import');

module.exports = tseslint.config(
    {
        // Les specs des scripts e2e vivent à côté d'eux, hors de `src/`.
        files: ['src/**/*.ts', 'e2e/scripts/**/*.spec.ts'],
        languageOptions: { parserOptions: { tsconfigRootDir: __dirname } },
        extends: [
            eslintConfigPrettier,
            eslint.configs.recommended,
            ...tseslint.configs.recommended,
            ...tseslint.configs.stylistic,
            ...angular.configs.tsRecommended
        ],
        plugins: {
            'eslint-import': eslintImport
        },
        processor: angular.processInlineTemplates,
        rules: {
            'eslint-import/order': [
                'error',
                {
                    groups: [
                        'external',
                        'builtin',
                        ['sibling', 'parent'],
                        'index',
                        'object'
                    ]
                }
            ],
            '@typescript-eslint/no-inferrable-types': 'off',
            // `actee` est un reliquat du design system deprecated
            '@angular-eslint/directive-selector': [
                'error',
                {
                    type: 'attribute',
                    prefix: ['ipper', 'actee'],
                    style: 'camelCase'
                }
            ],
            '@angular-eslint/component-selector': [
                'error',
                {
                    type: 'element',
                    prefix: ['ipper', 'actee'],
                    style: 'kebab-case'
                }
            ],
            '@angular-eslint/prefer-standalone': 'off'
        }
    },
    {
        // Composants greffes sur un element natif
        // selecteur d'attribut tolere pour cette liste de fichiers
        files: [
            'src/app/shared/components/buttons/button/button.directive.ts',
            'src/app/shared/components/link/link.component.ts',
            'src/app/shared/components/data-table/body/data-table-body.component.ts',
            'src/app/shared/components/data-table/body/data-table-virtual-body.component.ts'
        ],
        rules: {
            '@angular-eslint/component-selector': [
                'error',
                {
                    type: ['element', 'attribute'],
                    prefix: ['ipper', 'actee'],
                    style: 'camelCase'
                }
            ]
        }
    },
    {
        files: ['**/*.html'],
        extends: [
            ...angular.configs.templateRecommended,
            ...angular.configs.templateAccessibility
        ],
        rules: {}
    },
);
