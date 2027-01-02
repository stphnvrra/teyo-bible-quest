import { publicImageManifest } from './public-image-manifest';

/** Resolve bundled public artwork to a content-addressed URL for next/image. */
export function publicImage(source: string) {
  return publicImageManifest[source] ?? source;
}
