export const PLATFORMS = ['ios', 'android'] as const;

export type Platform = (typeof PLATFORMS)[number];

export function isPlatform(name: string): name is Platform {
  return PLATFORMS.some(platform => platform === name);
}
