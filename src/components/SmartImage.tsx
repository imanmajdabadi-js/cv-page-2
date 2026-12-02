import Image from 'next/image';
import type { MediaAsset } from '@/content/types';

export type MediaMap = Record<string, MediaAsset>;

export function toMediaMap(media: MediaAsset[]): MediaMap {
  return Object.fromEntries(media.map((m) => [m.id, m]));
}

interface Props {
  mediaId: string;
  media: MediaMap | MediaAsset[];
  className?: string;
  sizes?: string;
  /** Only for the hero portrait. */
  priority?: boolean;
}

/** `next/image` fed from a media entry (src, size, alt). Renders nothing for an unknown id. */
export function SmartImage({ mediaId, media, className, sizes, priority = false }: Props) {
  const map = Array.isArray(media) ? toMediaMap(media) : media;
  const asset = map[mediaId];
  if (!asset) return null;
  return (
    <Image
      src={asset.src}
      width={asset.width}
      height={asset.height}
      alt={asset.alt}
      sizes={sizes}
      className={className}
      priority={priority}
      loading={priority ? undefined : 'lazy'}
    />
  );
}
