import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  ViewEncapsulation,
} from '@angular/core';
import { cssClasses } from '@shared/tools/css-classes.utils';

const BADGE_STATUS_COLORS = [
  'status-draft',
  'status-checked',
  'status-to-modify',
  'status-rejected',
  'status-in-review',
  'status-waiting-for-jury',
  'status-pending-agreement',
  'status-funds-available',
  'status-alert',
  'status-deleted',
  'status-closed',
] as const;

export const BADGE_RAW_COLORS = [
  'white',
  'light-grey',
  'dark-grey',
  'light-yellow',
  'dark-yellow',
  'light-green',
  'dark-green',
  'light-red',
];

/**
 * Énumération des couleurs de badge prédéfinies.
 * Basé sur les design tokens Figma du design system Actée.
 */
export const BADGE_COLOR = [
  /** Raw colors */
  ...BADGE_RAW_COLORS,

  /** Semantic colors */
  ...BADGE_STATUS_COLORS,
] as const;

/**
 * Colors associated to semantic badge statuses.
 */
export const BadgeStatusColor: Record<BadgeStatusColor, string> = {
  'status-draft': 'var(--text-primary)',
  'status-checked': 'var(--signal-success-15)',
  'status-to-modify': 'var(--signal-warning-10)',
  'status-rejected': 'var(--signal-error-15)',
  'status-in-review': 'var(--secondary-accent-minus-30)',
  'status-waiting-for-jury': 'var(--text-primary)',
  'status-pending-agreement': 'var(--signal-warning-10)',
  'status-funds-available': 'var(--signal-success-10)',
  'status-alert': 'var(--signal-warning-10)',
  'status-deleted': 'var(--signal-error-15)',
  'status-closed': 'var(--text-primary)',
};

export const colors: Record<BadgeColor, string> = {
  /** Raw colors */
  white: 'var(--status-draft)',
  'light-grey': 'var(--status-closed)',
  'dark-grey': 'var(--status-review)',
  'light-yellow': 'var(--status-to-modify)',
  'dark-yellow': 'var(--status-processing)',
  'light-green': 'var(--status-checked)',
  'dark-green': 'var(--status-done)',
  'light-red': 'var(--status-invalid)',

  /** Semantic colors */
  'status-draft': 'var(--status-draft)',
  'status-checked': 'var(--status-checked)',
  'status-to-modify': 'var(--status-to-modify)',
  'status-rejected': 'var(--status-invalid)',
  'status-in-review': 'var(--status-review)',
  'status-waiting-for-jury': 'var(--status-waiting-for-jury)',
  'status-pending-agreement': 'var(--status-pending-agreement)',
  'status-funds-available': 'var(--status-funds-available)',
  'status-alert': 'var(--status-alert)',
  'status-deleted': 'var(--status-deleted)',
  'status-closed': 'var(--status-closed)',
};

export type BadgeColor = (typeof BADGE_COLOR)[number];
export type BadgeStatusColor = (typeof BADGE_STATUS_COLORS)[number];

@Component({
  selector: 'actee-badge',

  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './badge.component.html',
  styleUrls: ['./badge.component.less'],
  host: {
    '[class]': 'hostClass()',
    '[style.backgroundColor]': 'backgroundColor()',
    '[style.color]': 'textColor()',
  },
  encapsulation: ViewEncapsulation.None,
})
export class BadgeComponent {
  readonly color = input<BadgeColor | string>('white');
  readonly size = input<'small' | 'big'>('small');
  readonly rounded = input(false, { transform: booleanAttribute });

  readonly hostClass = computed(() =>
    cssClasses('actee-badge', {
      size: this.size(),
      rounded: this.rounded(),
    }),
  );

  readonly backgroundColor = computed(() => {
    const color = this.color();

    if (this.isEnumColor(color)) {
      return colors[color];
    }
    return color;
  });

  readonly textColor = computed(() => {
    const color = this.color();

    if (this.isTextEnumColor(color) && color in BadgeStatusColor) {
      return BadgeStatusColor[color];
    }
    return 'var(--actee-badge-color)';
  });

  private isEnumColor(color: unknown): color is BadgeColor {
    return BADGE_COLOR.includes(color as BadgeColor);
  }

  // NB : teste volontairement BADGE_COLOR et non BADGE_STATUS_COLORS, comme
  // en amont. Le predicat est donc trop permissif, mais le seul appelant le
  // double d'un `color in BadgeStatusColor` qui fait le vrai filtrage.
  private isTextEnumColor(color: unknown): color is BadgeStatusColor {
    return BADGE_COLOR.includes(color as BadgeColor);
  }
}
