import { cn } from 'cn';
import {
  type ComponentProps,
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';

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
