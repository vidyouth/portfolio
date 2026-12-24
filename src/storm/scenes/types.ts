import type { Stage } from '../stage';
export interface Setup {
  stage: Stage;
  root: HTMLElement;
  calm: boolean;
  /** The part of the canvas that the text card leaves free. */
  area: () => { x: number; y: number; w: number; h: number };
  /** Writes to the line under the controls. */
  say: (text: string) => void;
}
