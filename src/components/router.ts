export type ScreenName = 'home' | 'select' | 'settings' | 'wardrobe' | 'medals' | 'help' | 'game' | 'ending';

export interface Router {
  go(screen: ScreenName, params?: Record<string, unknown>): void;
  play(level: number): void;
  back(): void;
}
