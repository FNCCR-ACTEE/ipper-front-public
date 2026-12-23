import { Directive } from '@angular/core';

@Directive({
  selector: '[ipperNextButton], [slot="ipperNextButton"], ipper-next-button',
})
export class NextButtonDirective {}

@Directive({
  selector: '[ipperPreviousButton], [slot="ipperPreviousButton"], ipper-previous-button',
})
export class PreviousButtonDirective {}

@Directive({
  selector: '[ipperFooterTunnel], ipper-footer-tunnel',
  host: {
    role: 'navigation',
    'aria-label': 'Actions du tunnel',
    '[style.display]': '"flex"',
    '[style.justify-content]': '"flex-end"',
    '[style.align-items]': '"center"',
    '[style.padding]': '"var(--spacing-20)"',
    '[style.height]': '"var(--size-80)"',
    '[style.background-color]': '"var(--surface-background-empty)"',
    '[style.border-top]': '"1px solid var(--stroke-standard)"',
    '[style.flex-shrink]': '"0"',
    '[style.gap]': '"var(--spacing-16)"',
  },
})
export class FooterTunnelDirective {}
