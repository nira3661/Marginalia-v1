export const RECITATION_DUCK_LEVEL = 0.2;

export function getScoreTargetVolume(masterVolume: number, voicePlaying: boolean): number {
  const volume = Math.min(1, Math.max(0, masterVolume));
  return voicePlaying ? volume * RECITATION_DUCK_LEVEL : volume;
}