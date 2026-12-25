import type { Palette, Stage } from '../stage';
export interface Setup {
  stage: Stage;
  root: HTMLElement;
  calm: boolean;
  C: Palette;
  /** The page already sets the project's name, so the scene leaves its own out. */
  bare: boolean;
  /** The part of the canvas that the text card leaves free. */
  area: () => { x: number; y: number; w: number; h: number };
  /** Writes to the line under the controls. */
  say: (text: string) => void;
}
