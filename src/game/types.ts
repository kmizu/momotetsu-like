export type StationKind = "property" | "plus" | "minus" | "card" | "shop";
export interface Station {
  id: string;
  name: string;
  region: string;
  lat: number;
  lon: number;
  kind: StationKind;
  label?: boolean;
}
export interface Property {
  id: string;
  station: string;
  name: string;
  price: number;
  rate: number;
}
export type CardId =
  | "express"
  | "limited"
  | "bullet"
  | "six"
  | "fly"
  | "near"
  | "sleep"
  | "steal"
  | "swap"
  | "break"
  | "tax"
  | "shield"
  | "exorcism"
  | "grant";
export interface Card {
  name: string;
  description: string;
  category: "move" | "attack" | "support";
  price: number;
  target?: boolean;
  symbol: string;
}
export interface Player {
  name: string;
  cpu: boolean;
  color: string;
  station: string;
  cash: number;
  cards: CardId[];
  rest: number;
  shield: boolean;
  goals: number;
}
export interface GameConfig {
  years: number;
  players: { name: string; cpu: boolean }[];
}
export interface Poverty {
  player: number;
  turns: number;
  king: number;
}
export interface MoveSnapshot {
  players: Player[];
  poverty: Poverty | null;
}
export interface GameState {
  version: 1;
  years: number;
  year: number;
  month: number;
  current: number;
  seed: number;
  phase: "action" | "move" | "landed" | "rest" | "finished";
  players: Player[];
  owners: Record<string, number>;
  destination: string;
  poverty: Poverty | null;
  dice: number[];
  remaining: number;
  path: string[];
  moveHistory: MoveSnapshot[];
  log: {
    id: number;
    year: number;
    month: number;
    text: string;
    tone: "normal" | "good" | "bad";
  }[];
  sequence: number;
  message: string;
  settlement: { year: number; incomes: number[] } | null;
}
export type GameAction =
  | { type: "ROLL" }
  | { type: "MOVE"; station: string }
  | { type: "UNDO_MOVE" }
  | { type: "BUY_PROPERTY"; property: string }
  | { type: "BUY_CARD"; card: CardId }
  | { type: "DISCARD_CARD"; index: number }
  | { type: "USE_CARD"; index: number; target?: number }
  | { type: "END_TURN" };
