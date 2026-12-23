export interface TunnelStepTooltip {
  title: string;
  description: string;
}

export interface TunnelStep {
  label: string;
  tooltip?: TunnelStepTooltip;
}

export type TunnelStepState = 'done' | 'current' | 'todo';
