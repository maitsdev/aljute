import Image from "next/image";
import type { Media } from "@/lib/types";
import { mediaUrl } from "@/lib/media";

type Props = { media?: Media | null; alt?: string; className?: string; sizes?: string; priority?: boolean; fill?: boolean; format?: "thumbnail" | "small" | "medium" | "large" };

/** next/image for Strapi media; alt falls back to the media library's alternativeText. */
export default function CmsImage({ media, alt, className, sizes = "(max-width: 768px) 100vw, 33vw", priority, fill = true, format }: Props) {
  const src = mediaUrl(media, format);
  if (!src || !media) return null;
  const altText = alt ?? media.alternativeText ?? "";
  return fill ? (
    <Image src={src} alt={altText} fill sizes={sizes} className={className} priority={priority} />
  ) : (
    <Image src={src} alt={altText} width={media.width || 800} height={media.height || 800} sizes={sizes} className={className} priority={priority} />
  );
}
