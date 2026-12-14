import { cn } from 'cn';
import {
  type ComponentProps,
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';

import { MEDIA_BLUR_CLASS, useBlur } from '@/components/blur.provider';

type ImageProps = ComponentProps<'img'> & { alt: string };

export function Image(props: ImageProps) {
  return (
    <DecodedImage
      key={JSON.stringify([props.src, props.srcSet, props.sizes])}
      {...props}
    />
  );
}

function DecodedImage({
  alt,
  className,
  decoding = 'async',
  onLoad,
  onError,
  ...props
}: ImageProps) {
  const ref = useRef<HTMLImageElement>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>(
    'loading',
  );
  const { blurred } = useBlur();

  const reveal = useCallback(() => setStatus('ready'), []);

  useEffect(() => {
    const image = ref.current;
    if (image?.complete && image.naturalWidth > 0) reveal();
  }, [reveal]);

  return (
    <img
      {...props}
      ref={ref}
      alt={alt}
      decoding={decoding}
      className={cn(
        'motion-safe:transition-[filter] motion-safe:duration-200',
        blurred && MEDIA_BLUR_CLASS,
        className,
        status === 'loading' && 'opacity-0',
        status === 'ready' &&
          'motion-safe:animate-in motion-safe:fade-in-0 motion-safe:duration-300',
      )}
      onLoad={(event) => {
        reveal();
        onLoad?.(event);
      }}
      onError={(event) => {
        setStatus('error');
        onError?.(event);
      }}
    />
  );
}
