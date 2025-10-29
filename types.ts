
export enum GameState {
  Start,
  Playing,
  GameOver,
}

export interface Bird {
  y: number;
  velocity: number;
}

export interface Pipe {
  x: number;
  topHeight: number;
}
