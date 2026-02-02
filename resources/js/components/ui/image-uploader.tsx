import { DndContext, DragEndEvent, closestCenter } from "@dnd-kit/core";
import {
  SortableContext,
  useSortable,
  verticalListSortingStrategy
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { X } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { useDropzone } from "react-dropzone";
import { v4 as uuid } from "uuid";
import { Button } from "./button";

type ImageFile = {
  id: string;
  file?: File;
  preview: string;
  isStored?: boolean;
};

type Props = {
  onChange: (files: File[], storedImageIds: string[]) => void;
  initialImages?: { id: string; imageUrl: string }[];
};

function SortableImage({
  image,
  onRemove
}: {
  image: ImageFile;
  onRemove: (id: string) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition } =
    useSortable({ id: image.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition
  };

  return (
    <div
      ref={setNodeRef}
      {...attributes}
      style={style}
      className="relative w-24 h-24 rounded border overflow-hidden shadow-sm cursor-move"
    >
      <img
        src={image.preview}
        className="w-full h-full object-cover"
        {...listeners}
      />
      <Button
        type="button"
        onClick={() => onRemove(image.id)}
        className="absolute top-1 right-1 bg-red-500 text-white text-xs rounded px-1 w-6 h-6 cursor-pointer z-10"
      >
        <X />
      </Button>
    </div>
  );
}

export default function ImageUploader({ onChange, initialImages }: Props) {
  const [images, setImages] = useState<ImageFile[]>([]);

  useEffect(() => {
    if (!images.length) {
      if (initialImages?.length) {
        const stored = initialImages.map((img) => ({
          id: img.id,
          preview: `/storage/${img.imageUrl}`,
          isStored: true
        }));
        setImages(stored);
      } else {
        setImages([]);
      }
    }
  }, [initialImages]);

  const emitChange = (imgs: ImageFile[]) => {
    const files = imgs.filter((i) => !i.isStored).map((i) => i.file!) as File[];
    const storedImageIds = imgs.filter((i) => i.isStored).map((i) => i.id);
    onChange(files, storedImageIds);
    setImages(imgs);
  };

  const onDrop = useCallback(
    (acceptedFiles: File[]) => {
      const newImages: ImageFile[] = acceptedFiles.map((file) => ({
        id: uuid(),
        file,
        preview: URL.createObjectURL(file),
        isStored: false
      }));

      const updated = [...images, ...newImages];
      setImages(updated);
      emitChange(updated);
    },
    [images]
  );

  const onRemove = (id: string) => {
    const updated = images.filter((i) => i.id !== id);
    setImages(updated);
    emitChange(updated);
  };

  const onDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const oldIndex = images.findIndex((img) => img.id === active.id);
    const newIndex = images.findIndex((img) => img.id === over.id);

    const reordered = [...images];
    const [moved] = reordered.splice(oldIndex, 1);
    reordered.splice(newIndex, 0, moved);

    setImages(reordered);
    emitChange(reordered);
  };

  const clearAll = () => {
    setImages([]);
    emitChange([]);
  };

  const { getRootProps, getInputProps, isDragActive } = useDropzone({ onDrop });

  return (
    <div className="space-y-2">
      <div
        {...getRootProps()}
        className={`border-2 border-dashed rounded p-4 text-center cursor-pointer ${
          isDragActive ? "border-blue-500" : "border-neutral-300"
        }`}
      >
        <input {...getInputProps()} pattern="image/*" />
        <p>Arraste imagens aqui ou clique para selecionar</p>
      </div>

      {images.length > 0 && (
        <div className="flex gap-2 flex-wrap">
          <DndContext collisionDetection={closestCenter} onDragEnd={onDragEnd}>
            <SortableContext
              items={images.map((i) => i.id)}
              strategy={verticalListSortingStrategy}
            >
              {images.map((image) => (
                <SortableImage
                  key={image.id}
                  image={image}
                  onRemove={onRemove}
                />
              ))}
            </SortableContext>
          </DndContext>
        </div>
      )}

      {images.length > 0 && (
        <Button
          type="button"
          onClick={() => clearAll()}
          className="text-sm mt-2"
          variant="destructive"
        >
          Remover todas
        </Button>
      )}
    </div>
  );
}
