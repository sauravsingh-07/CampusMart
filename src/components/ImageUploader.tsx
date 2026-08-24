import { useState, useRef, useCallback, type DragEvent } from 'react';
import { Upload, X, ImageIcon } from 'lucide-react';
import { MAX_IMAGES, MAX_IMAGE_SIZE } from '@/lib/constants';
import { compressImage, validateImageFile, cn } from '@/lib/utils';

export type UploadedImage = {
  file: File;
  preview: string;
};

type ImageUploaderProps = {
  images: UploadedImage[];
  onChange: (images: UploadedImage[]) => void;
  onError?: (message: string) => void;
};

export function ImageUploader({ images, onChange, onError }: ImageUploaderProps) {
  const [isDragging, setIsDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFiles = useCallback(async (files: FileList | File[]) => {
    const fileArray = Array.from(files).filter((f) => f.type.startsWith('image/'));

    if (images.length + fileArray.length > MAX_IMAGES) {
      onError?.(`You can upload a maximum of ${MAX_IMAGES} images.`);
      return;
    }

    const newImages: UploadedImage[] = [];
    for (const file of fileArray) {
      const error = validateImageFile(file);
      if (error) {
        onError?.(error);
        continue;
      }
      try {
        const compressed = await compressImage(file);
        const preview = URL.createObjectURL(compressed);
        newImages.push({ file: compressed, preview });
      } catch {
        const preview = URL.createObjectURL(file);
        newImages.push({ file, preview });
      }
    }

    if (newImages.length > 0) {
      onChange([...images, ...newImages]);
    }
  }, [images, onChange, onError]);

  function handleDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setIsDragging(false);
    handleFiles(e.dataTransfer.files);
  }

  function removeImage(index: number) {
    const image = images[index];
    URL.revokeObjectURL(image.preview);
    onChange(images.filter((_, i) => i !== index));
  }

  const remaining = MAX_IMAGES - images.length;

  return (
    <div>
      <div
        onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        onClick={() => inputRef.current?.click()}
        className={cn(
          'flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed p-8 text-center transition-colors',
          isDragging
            ? 'border-brand-500 bg-brand-50 dark:bg-brand-900/20'
            : 'border-gray-300 hover:border-brand-400 hover:bg-gray-50 dark:border-gray-700 dark:hover:bg-gray-800'
        )}
      >
        <div className="mb-3 grid h-12 w-12 place-items-center rounded-full bg-brand-100 text-brand-600 dark:bg-brand-900/40 dark:text-brand-400">
          <Upload className="h-6 w-6" />
        </div>
        <p className="text-sm font-medium text-gray-700 dark:text-gray-300">
          Drag & drop images here, or click to browse
        </p>
        <p className="mt-1 text-xs text-gray-400 dark:text-gray-500">
          {remaining > 0
            ? `${remaining} of ${MAX_IMAGES} remaining · JPG, PNG, WebP · Max 5MB`
            : 'Maximum images reached'}
        </p>
        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif"
          multiple
          className="hidden"
          disabled={remaining <= 0}
          onChange={(e) => {
            if (e.target.files) handleFiles(e.target.files);
            e.target.value = '';
          }}
        />
      </div>

      {images.length > 0 && (
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5">
          {images.map((image, index) => (
            <div
              key={index}
              className="group relative aspect-square overflow-hidden rounded-xl border border-gray-200 dark:border-gray-700"
            >
              <img src={image.preview} alt={`Preview ${index + 1}`} className="h-full w-full object-cover" />
              {index === 0 && (
                <span className="absolute left-1.5 top-1.5 rounded-md bg-brand-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
                  Cover
                </span>
              )}
              <button
                onClick={(e) => { e.stopPropagation(); removeImage(index); }}
                className="absolute right-1.5 top-1.5 grid h-6 w-6 place-items-center rounded-full bg-black/60 text-white opacity-0 transition-opacity group-hover:opacity-100 hover:bg-red-600"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
          {remaining > 0 && (
            <button
              onClick={() => inputRef.current?.click()}
              className="grid aspect-square place-items-center rounded-xl border-2 border-dashed border-gray-300 text-gray-400 transition-colors hover:border-brand-400 hover:text-brand-500 dark:border-gray-700"
            >
              <ImageIcon className="h-6 w-6" />
            </button>
          )}
        </div>
      )}
    </div>
  );
}
