import {
  type FormEvent,
  type Ref,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { cn } from 'cn';
import {
  ArrowUpIcon,
  SlidersHorizontalIcon,
  UploadIcon,
  PlusIcon,
  XIcon,
} from 'lucide-react';

import { useUploadFileMutation } from '@/api/mutations';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupTextarea,
} from '@/components/ui/input-group';
import {
  ASPECT_RATIOS,
  type AspectRatio,
  QUALITIES,
  type Quality,
} from '@libs/types/job-names';

const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/heic'];

export type GenerationMode = 'image-to-image' | 'image-to-video';

const SOURCE_ACTIONS = ['image-to-image', 'image-to-video'] as const;

export type GenerationSource = {
  id: string;
  previewSrc: string;
  width: number | null;
  height: number | null;
  mode: GenerationMode;
};

export type GenerationPromptHandle = {
  upload: (file: File | undefined) => void;
};

export function GenerationPrompt({
  ref,
  isDraggingImage,
  source,
  onClearSource,
  onAttachSource,
  onGenerate,
}: {
  ref: Ref<GenerationPromptHandle>;
  isDraggingImage: boolean;
  source?: GenerationSource;
  onClearSource: () => void;
  onAttachSource: (source: GenerationSource) => void;
  onGenerate: (
    text: string,
    aspectRatio: AspectRatio,
    quality: Quality,
    mode: GenerationMode,
  ) => void;
}) {
  const [prompt, setPrompt] = useState('');
  const [aspect, setAspect] = useState<AspectRatio>(
    '9:16 (Portrait Widescreen)',
  );
  const [quality, setQuality] = useState<Quality>('low');
  const [mode, setMode] = useState<GenerationMode>(
    source?.mode ?? 'image-to-image',
  );
  const [error, setError] = useState('');
  const [uploading, setUploading] = useState(false);
  const uploadInProgress = useRef(false);
  const formRef = useRef<HTMLFormElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const reducedMotion = useReducedMotion();
  const uploadFile = useUploadFileMutation();
  const canGenerate = prompt.trim().length > 0 && !uploading;

  useEffect(() => {
    if (source) setMode(source.mode);
  }, [source]);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canGenerate || uploadInProgress.current) return;
    onGenerate(prompt.trim(), aspect, quality, mode);
    setPrompt('');
  }

  function clearSource() {
    if (source?.previewSrc.startsWith('blob:')) {
      URL.revokeObjectURL(source.previewSrc);
    }
    onClearSource();
  }

  async function upload(file: File | undefined) {
    if (!file || uploadInProgress.current) return;

    const contentType = imageContentType(file);
    if (!contentType) {
      setError('Use a JPEG, PNG, WebP, or HEIC image.');
      return;
    }

    uploadInProgress.current = true;
    setUploading(true);
    setError('');
    try {
      const { width, height } = await readImageSize(file);
      const data = await uploadFile.mutateAsync({
        file,
        content_type: contentType,
        width,
        height,
      });
      if (source?.previewSrc.startsWith('blob:')) {
        URL.revokeObjectURL(source.previewSrc);
      }
      onAttachSource({
        id: data.id,
        previewSrc: URL.createObjectURL(file),
        width: data.width,
        height: data.height,
        mode: 'image-to-image',
      });
    } catch {
      setError('Couldn’t upload that image.');
    } finally {
      uploadInProgress.current = false;
      setUploading(false);
    }
  }

  useImperativeHandle(ref, () => ({ upload }));

  function selectQuality(value: string) {
    if (value === 'low' || value === 'high') setQuality(value);
  }

  function selectAspect(value: string) {
    const match = ASPECT_RATIOS.find((item) => item === value);
    if (match) setAspect(match);
  }

  return (
    <form ref={formRef} className="generation-composer" onSubmit={submit}>
      <input
        ref={fileInput}
        type="file"
        accept={IMAGE_TYPES.join(',')}
        className="sr-only"
        tabIndex={-1}
        onChange={(event) => {
          void upload(event.target.files?.[0]);
          event.target.value = '';
        }}
      />
      {isDraggingImage ? (
        <div
          className="generation-composer-surface generation-composer-drop-target"
          role="status"
        >
          <span className="generation-composer-drop-icon">
            <UploadIcon className="size-5" aria-hidden="true" />
          </span>
          <span>Drop image here</span>
        </div>
      ) : (
        <InputGroup className="generation-composer-surface">
          {source && (
            <InputGroupAddon align="block-start">
              <div className="flex w-full items-center gap-2.5">
                <div className="relative shrink-0">
                  <img
                    src={source.previewSrc}
                    alt=""
                    className="size-11 rounded-xl object-cover"
                  />
                  <button
                    type="button"
                    onClick={clearSource}
                    aria-label="Remove image"
                    className="absolute -top-1.5 -right-1.5 grid size-5 place-items-center rounded-full bg-foreground text-background shadow-md"
                  >
                    <XIcon className="size-3" />
                  </button>
                </div>
                <fieldset
                  aria-label="Source action"
                  className="ml-auto flex h-8 items-center rounded-full border border-border/60 bg-muted p-0.5"
                >
                  {SOURCE_ACTIONS.map((value) => (
                    <button
                      key={value}
                      type="button"
                      onClick={() => setMode(value)}
                      aria-pressed={mode === value}
                      className={cn(
                        'relative flex h-7 items-center rounded-full px-3 text-xs font-semibold transition-colors duration-200',
                        mode === value
                          ? 'text-foreground'
                          : 'text-muted-foreground hover:text-foreground',
                      )}
                    >
                      {mode === value && (
                        <motion.span
                          layoutId="source-mode-thumb"
                          transition={
                            reducedMotion
                              ? { duration: 0 }
                              : { type: 'spring', bounce: 0, duration: 0.3 }
                          }
                          className="absolute inset-0 rounded-full bg-card shadow-sm"
                        />
                      )}
                      <span className="relative z-10">
                        {actionLabel(value)}
                      </span>
                    </button>
                  ))}
                </fieldset>
              </div>
            </InputGroupAddon>
          )}
          <InputGroupTextarea
            aria-label="Your prompt"
            value={prompt}
            onChange={(event) => setPrompt(event.target.value)}
            placeholder={placeholder(source ? mode : undefined)}
            maxLength={6000}
            onKeyDown={(event) => {
              if (
                event.key === 'Enter' &&
                !event.shiftKey &&
                !event.nativeEvent.isComposing
              ) {
                event.preventDefault();
                formRef.current?.requestSubmit();
              }
            }}
            className="generation-composer-input"
          />
          <InputGroupAddon
            align="block-end"
            className="generation-composer-actions"
          >
            <InputGroupButton
              size="icon-sm"
              variant="secondary"
              className="composer-icon-button"
              aria-label={uploading ? 'Uploading image' : 'Attach image'}
              disabled={uploading}
              onClick={() => fileInput.current?.click()}
            >
              <PlusIcon />
            </InputGroupButton>
            {!source && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <InputGroupButton
                    size="icon-sm"
                    variant="secondary"
                    aria-label="Generation settings"
                    title="Generation settings"
                    className="composer-icon-button ml-auto"
                  >
                    <SlidersHorizontalIcon />
                  </InputGroupButton>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" side="top" className="w-44">
                  <DropdownMenuGroup>
                    <DropdownMenuLabel>Quality</DropdownMenuLabel>
                    <DropdownMenuRadioGroup
                      value={quality}
                      onValueChange={selectQuality}
                    >
                      {QUALITIES.map((value) => (
                        <DropdownMenuRadioItem key={value} value={value}>
                          {qualityLabel(value)}
                        </DropdownMenuRadioItem>
                      ))}
                    </DropdownMenuRadioGroup>
                  </DropdownMenuGroup>
                  <DropdownMenuSeparator />
                  <DropdownMenuGroup>
                    <DropdownMenuLabel>Aspect ratio</DropdownMenuLabel>
                    <DropdownMenuRadioGroup
                      value={aspect}
                      onValueChange={selectAspect}
                    >
                      {ASPECT_RATIOS.map((value) => (
                        <DropdownMenuRadioItem key={value} value={value}>
                          {value.split(' ')[0]}
                        </DropdownMenuRadioItem>
                      ))}
                    </DropdownMenuRadioGroup>
                  </DropdownMenuGroup>
                </DropdownMenuContent>
              </DropdownMenu>
            )}
            <InputGroupButton
              type="submit"
              size="icon-sm"
              variant="default"
              className={cn('composer-icon-button', source && 'ml-auto')}
              disabled={!canGenerate}
              aria-label={source ? actionLabel(mode) : 'Generate image'}
              title={source ? actionLabel(mode) : 'Generate image'}
            >
              <ArrowUpIcon />
            </InputGroupButton>
          </InputGroupAddon>
        </InputGroup>
      )}
      {error && !isDraggingImage && (
        <p role="alert" className="composer-error">
          {error}
        </p>
      )}
    </form>
  );
}

function actionLabel(mode: GenerationMode) {
  if (mode === 'image-to-video') return 'Animate';
  return 'Edit';
}

function placeholder(mode?: GenerationMode) {
  if (mode === 'image-to-video') return 'Describe the motion and sound…';
  if (mode) return 'Describe what to change…';
  return 'Describe an image…';
}

function qualityLabel(quality: Quality) {
  if (quality === 'low') return '1080p';
  return '2K';
}

function imageContentType(file: File) {
  if (IMAGE_TYPES.includes(file.type)) return file.type;
  const name = file.name.toLowerCase();
  if (name.endsWith('.jpg') || name.endsWith('.jpeg')) return 'image/jpeg';
  if (name.endsWith('.png')) return 'image/png';
  if (name.endsWith('.webp')) return 'image/webp';
  if (name.endsWith('.heic')) return 'image/heic';
  return null;
}

function readImageSize(file: File) {
  return createImageBitmap(file).then((bitmap) => {
    const size = { width: bitmap.width, height: bitmap.height };
    bitmap.close();
    return size;
  });
}
