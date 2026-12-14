import { Volume2Icon, VolumeXIcon, XIcon } from 'lucide-react';
import {
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
} from 'motion/react';
import { Dialog } from 'radix-ui';
import {
  type ComponentProps,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { cn } from 'cn';

import { MEDIA_BLUR_CLASS, useBlur } from '@/components/blur.provider';
import { Image } from '@/components/ui/image.component';

type MediaViewerProps = Omit<ComponentProps<typeof Image>, 'src' | 'alt'> & {
  src: string;
  alt: string;
  triggerClassName?: string;
  previewSrc: string;
  kind?: 'image' | 'video';
};

const zoomTransition = { duration: 0.18, ease: [0.16, 1, 0.3, 1] } as const;

export function MediaViewer({
  src,
  alt,
  triggerClassName,
  previewSrc,
  kind = 'image',
  ...previewProps
}: MediaViewerProps) {
  const [open, setOpen] = useState(false);
  const [muted, setMuted] = useState(true);
  const { blurred } = useBlur();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const origin = useRef<DOMRect | null>(null);
  const closing = useRef(false);
  const reducedMotion = useReducedMotion();
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const scale = useMotionValue(1);
  const imageOpacity = useMotionValue(1);
  const backdropOpacity = useMotionValue(1);

  useLayoutEffect(() => {
    if (!open || reducedMotion || !origin.current) return;
    const rect = origin.current;
    x.set(rect.x + rect.width / 2 - window.innerWidth / 2);
    y.set(rect.y + rect.height / 2 - window.innerHeight / 2);
    scale.set(rect.width / window.innerWidth);
    const animations = [
      animate(x, 0, zoomTransition),
      animate(y, 0, zoomTransition),
      animate(scale, 1, zoomTransition),
    ];
    return () => {
      for (const animation of animations) animation.stop();
    };
  }, [open, reducedMotion, x, y, scale]);

  function toggleMuted() {
    const video = videoRef.current;
    if (!video) return;
    video.muted = !video.muted;
    setMuted(video.muted);
    if (!video.muted) void video.play().catch(() => undefined);
  }

  function close() {
    if (closing.current) return;
    closing.current = true;
    // The element keeps rendering through the fade-out; silence it immediately.
    if (videoRef.current) videoRef.current.muted = true;
    const rect = triggerRef.current?.getBoundingClientRect();
    if (reducedMotion || !rect) {
      setOpen(false);
      return;
    }
    void Promise.all([
      animate(
        x,
        rect.x + rect.width / 2 - window.innerWidth / 2,
        zoomTransition,
      ),
      animate(
        y,
        rect.y + rect.height / 2 - window.innerHeight / 2,
        zoomTransition,
      ),
      animate(scale, rect.width / window.innerWidth, zoomTransition),
      animate(imageOpacity, 0, { duration: 0.24, ease: 'easeIn' }),
      animate(backdropOpacity, 0, { duration: 0.28, ease: 'easeOut' }),
    ]).then(() => setOpen(false));
  }

  return (
    <Dialog.Root
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) {
          close();
          return;
        }
        origin.current = triggerRef.current?.getBoundingClientRect() ?? null;
        closing.current = false;
        setMuted(true);
        x.jump(0);
        y.jump(0);
        scale.jump(1);
        imageOpacity.jump(1);
        backdropOpacity.jump(1);
        setOpen(true);
      }}
    >
      <Dialog.Trigger asChild>
        <button
          ref={triggerRef}
          type="button"
          aria-label={alt ? `View full ${kind}: ${alt}` : `View full ${kind}`}
          className={cn(
            'inline-block max-w-full min-w-0 cursor-zoom-in rounded-lg align-middle focus-visible:outline-2 focus-visible:outline-ring',
            triggerClassName,
          )}
        >
          {kind === 'video' ? (
            <VideoPreview
              src={src}
              poster={previewSrc}
              width={previewProps.width}
              height={previewProps.height}
              className={cn('size-full object-contain', previewProps.className)}
            />
          ) : (
            <Image src={previewSrc} alt={alt} {...previewProps} />
          )}
        </button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay asChild>
          <motion.div
            className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm"
            style={{ opacity: backdropOpacity }}
          />
        </Dialog.Overlay>
        <Dialog.Content
          aria-describedby={undefined}
          className="fixed inset-0 z-50 overflow-hidden outline-none"
        >
          <Dialog.Title className="sr-only">Full {kind} preview</Dialog.Title>
          <button
            type="button"
            onClick={close}
            tabIndex={-1}
            aria-label="Close preview from backdrop"
            className="absolute inset-0 cursor-zoom-out"
          />
          {kind === 'video' ? (
            <motion.div
              style={{ x, y, scale, opacity: imageOpacity }}
              className="pointer-events-none absolute inset-0 flex items-center justify-center"
            >
              <video
                ref={videoRef}
                src={src}
                poster={previewSrc}
                aria-label={alt}
                autoPlay
                muted
                loop
                playsInline
                preload="metadata"
                className={cn(
                  'pointer-events-auto max-h-full max-w-full motion-safe:transition-[filter] motion-safe:duration-200',
                  blurred && MEDIA_BLUR_CLASS,
                )}
              />
            </motion.div>
          ) : (
            <motion.div
              style={{ x, y, scale, opacity: imageOpacity }}
              className="pointer-events-none absolute inset-0 flex items-center justify-center"
            >
              <Image
                src={src}
                alt={alt}
                className="pointer-events-auto max-h-full max-w-full"
              />
            </motion.div>
          )}
          {kind === 'video' && (
            <button
              type="button"
              onClick={toggleMuted}
              aria-label={muted ? 'Unmute video' : 'Mute video'}
              title={muted ? 'Unmute' : 'Mute'}
              className="absolute bottom-8 left-1/2 flex size-12 -translate-x-1/2 cursor-pointer items-center justify-center rounded-full bg-white/10 text-white backdrop-blur-md transition-colors duration-150 hover:bg-white/20"
            >
              {muted ? <VolumeXIcon size={22} /> : <Volume2Icon size={22} />}
            </button>
          )}
          <Dialog.Close asChild>
            <button
              type="button"
              aria-label="Close image viewer"
              className="absolute top-4 right-4 flex size-9 cursor-pointer items-center justify-center rounded-full bg-white/10 text-white backdrop-blur-md transition-colors duration-150 hover:bg-white/20 active:scale-90"
            >
              <XIcon size={18} strokeWidth={2.5} />
            </button>
          </Dialog.Close>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function VideoPreview({
  src,
  poster,
  className,
  width,
  height,
}: {
  src: string;
  poster: string;
  className?: string;
  width?: number | string;
  height?: number | string;
}) {
  const ref = useRef<HTMLVideoElement>(null);
  const { blurred } = useBlur();

  // Offscreen tiles stay paused so a gallery of clips doesn't decode all at once.
  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        video.muted = true;
        if (entry.isIntersecting) void video.play().catch(() => undefined);
        else video.pause();
      },
      { threshold: 0.25 },
    );
    observer.observe(video);
    return () => observer.disconnect();
  }, []);

  return (
    <video
      ref={ref}
      src={src}
      poster={poster}
      width={width}
      height={height}
      muted
      loop
      playsInline
      preload="metadata"
      className={cn(
        className,
        'motion-safe:transition-[filter] motion-safe:duration-200',
        blurred && MEDIA_BLUR_CLASS,
      )}
    />
  );
}
