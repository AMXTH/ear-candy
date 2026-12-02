import type { GameDef } from './core/types';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const GAMES: Record<string, GameDef<any, any>> = {};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function registerGame(def: GameDef<any, any>): void {
  GAMES[def.id] = def;
}
