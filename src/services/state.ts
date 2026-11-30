import { ProgressStore } from '../storage/progress';

/** Instância única do progresso do jogador (compartilhada entre UI e jogo). */
export const progress = new ProgressStore();
