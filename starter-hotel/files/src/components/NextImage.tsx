import Image from 'next/image';
import type { ImageComponent } from '@/components/section-hero/site-types';

/** Next's Image in the parts' `ImageComponent` slot (a picture from public/: an `.svg` is served as it is). */
export const NextImage: ImageComponent = ({ alt, ...props }) => <Image alt={alt} {...props} />;
