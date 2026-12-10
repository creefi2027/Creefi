import type { SocialPlatform } from '@creefi/shared-types';
import { instagramProvider } from './instagram';
import { youtubeProvider } from './youtube';
import type { SocialProvider } from './types';

export * from './types';

const REGISTRY: Record<SocialPlatform, SocialProvider> = {
  instagram: instagramProvider,
  youtube: youtubeProvider,
};

/**
 * Indirection point for tests: a suite can swap a provider for a stub rather
 * than reaching out to Instagram or Google over the network.
 */
let registry: Record<SocialPlatform, SocialProvider> = { ...REGISTRY };

export function getProvider(platform: SocialPlatform): SocialProvider {
  return registry[platform];
}

export function setProviderForTesting(platform: SocialPlatform, provider: SocialProvider): void {
  registry = { ...registry, [platform]: provider };
}

export function resetProviders(): void {
  registry = { ...REGISTRY };
}
