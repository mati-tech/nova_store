"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { uploadProductImageAction } from "./actions";

type UploadState = {
  status: "idle" | "success" | "error";
  message: string;
  imageUrl?: string;
};

const initialState: UploadState = { status: "idle", message: "" };
const IMAGE_SIZE = 800;
const MAX_OUTPUT_BYTES = 500 * 1024;

async function normalizeProductImage(file: File): Promise<File> {
  if (!["image/jpeg", "image/png", "image/webp", "image/avif"].includes(file.type)) {
    throw new Error("Choisissez une image JPG, PNG, WebP ou AVIF.");
  }
  if (file.size > 10 * 1024 * 1024) {
    throw new Error("L’image d’origine ne doit pas dépasser 10 Mo.");
  }

  const bitmap = await createImageBitmap(file);
  console.info("[Nova Market] Product image dimensions", {
    width: bitmap.width,
    height: bitmap.height,
  });
  try {
    const canvas = document.createElement("canvas");
    canvas.width = IMAGE_SIZE;
    canvas.height = IMAGE_SIZE;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Impossible de préparer cette image.");

    context.fillStyle = "#f7f6f1";
    context.fillRect(0, 0, IMAGE_SIZE, IMAGE_SIZE);

    // Contain the complete product in a consistent square frame (no cropping).
    const scale = Math.min(IMAGE_SIZE / bitmap.width, IMAGE_SIZE / bitmap.height);
    const width = Math.round(bitmap.width * scale);
    const height = Math.round(bitmap.height * scale);
    context.drawImage(
      bitmap,
      Math.round((IMAGE_SIZE - width) / 2),
      Math.round((IMAGE_SIZE - height) / 2),
      width,
      height
    );

    let quality = 0.84;
    let blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/webp", quality)
    );
    while (blob && blob.size > MAX_OUTPUT_BYTES && quality > 0.55) {
      quality -= 0.07;
      blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, "image/webp", quality)
      );
    }
    if (!blob) throw new Error("La conversion WebP a échoué.");
    if (blob.size > MAX_OUTPUT_BYTES) {
      throw new Error("Cette image reste trop volumineuse après compression.");
    }

    const safeName = file.name.replace(/\.[^.]+$/, "").slice(0, 80) || "produit";
    return new File([blob], `${safeName}.webp`, {
      type: "image/webp",
      lastModified: Date.now(),
    });
  } finally {
    bitmap.close();
  }
}

export function ProductImageUpload({
  productId,
  imageUrl,
}: {
  productId: string;
  imageUrl: string | null;
}) {
  const [state, setState] = useState<UploadState>(initialState);
  const [pending, setPending] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [converting, setConverting] = useState(false);
  const [conversionError, setConversionError] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const visibleImage = previewUrl ?? state.imageUrl ?? imageUrl;

  useEffect(() => {
    return () => {
      if (previewUrl?.startsWith("blob:")) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  useEffect(() => {
    if (state.status === "success") {
      setPreviewUrl(null);
      if (inputRef.current) inputRef.current.value = "";
    }
  }, [state.status, state.imageUrl]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending || converting) return;

    const formData = new FormData(event.currentTarget);
    setPending(true);
    setState({ status: "idle", message: "Envoi de la photo…" });
    try {
      const result = await uploadProductImageAction(initialState, formData);
      setState(result);
    } catch (error) {
      setState({
        status: "error",
        message: error instanceof Error ? error.message : "Impossible d'enregistrer cette photo.",
      });
    } finally {
      setPending(false);
    }
  }

  async function handleFileChange(file: File | undefined) {
    setConversionError("");
    setPreviewUrl(null);
    if (!file || !inputRef.current) return;

    setConverting(true);
    try {
      const normalized = await normalizeProductImage(file);
      const transfer = new DataTransfer();
      transfer.items.add(normalized);
      inputRef.current.files = transfer.files;
      setPreviewUrl(URL.createObjectURL(normalized));
    } catch (error) {
      inputRef.current.value = "";
      setConversionError(
        error instanceof Error ? error.message : "Impossible de convertir cette image."
      );
    } finally {
      setConverting(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      aria-busy={pending || converting}
      className="flex flex-col gap-3 border-t pt-3 sm:flex-row sm:items-end"
    >
      <input type="hidden" name="product_id" value={productId} />
      <div className="flex items-center gap-3">
        <div
          role={visibleImage ? "img" : "presentation"}
          aria-label={visibleImage ? "Photo actuelle ou aperçu du produit" : undefined}
          className="flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-lg border bg-muted bg-contain bg-center bg-no-repeat"
          style={visibleImage ? { backgroundImage: `url("${visibleImage}")` } : undefined}
        >
          {!visibleImage ? (
            <span className="px-1 text-center text-xs text-muted-foreground">Pas de photo</span>
          ) : null}
        </div>
        <div className="min-w-0 space-y-1">
          <Label htmlFor={`image-${productId}`}>Photo du produit</Label>
          <Input
            ref={inputRef}
            id={`image-${productId}`}
            name="image"
            type="file"
            accept="image/jpeg,image/png,image/webp,image/avif"
            required
            disabled={pending || converting}
            onChange={(event) => void handleFileChange(event.currentTarget.files?.[0])}
          />
          <p className="text-xs text-muted-foreground">
            JPG, PNG, WebP ou AVIF · 10 Mo maximum. Conversion automatique en WebP carré 800 ×
            800 px (500 Ko maximum).
          </p>
        </div>
      </div>
      <Button
        type="submit"
        size="sm"
        variant="outline"
        disabled={pending || converting || Boolean(conversionError)}
        className="sm:ml-auto"
      >
        {converting
          ? "Optimisation…"
          : pending
            ? "Envoi…"
            : imageUrl || state.imageUrl
              ? "Remplacer la photo"
              : "Téléverser la photo"}
      </Button>
      <p
        aria-live="polite"
        className={`text-sm sm:basis-full ${
          state.status === "error" || conversionError
            ? "text-destructive"
            : "text-muted-foreground"
        }`}
      >
        {conversionError || state.message}
      </p>
    </form>
  );
}
