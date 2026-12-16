"use client";

import { useActionState, useEffect, useRef, useState } from "react";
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

export function ProductImageUpload({
  productId,
  imageUrl,
}: {
  productId: string;
  imageUrl: string | null;
}) {
  const [state, formAction, pending] = useActionState(uploadProductImageAction, initialState);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const visibleImage = previewUrl ?? state.imageUrl ?? imageUrl;

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  useEffect(() => {
    if (state.status === "success") {
      setPreviewUrl(null);
      if (inputRef.current) inputRef.current.value = "";
    }
  }, [state.status, state.imageUrl]);

  return (
    <form
      action={formAction}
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
          {!visibleImage ? <span className="px-1 text-center text-xs text-muted-foreground">Pas de photo</span> : null}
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
            disabled={pending}
            onChange={(event) => {
              const file = event.currentTarget.files?.[0];
              setPreviewUrl(file ? URL.createObjectURL(file) : null);
            }}
          />
          <p className="text-xs text-muted-foreground">JPG, PNG, WebP ou AVIF · 5 Mo maximum. L’aperçu apparaît avant l’envoi.</p>
        </div>
      </div>
      <Button type="submit" size="sm" variant="outline" disabled={pending} className="sm:ml-auto">
        {pending ? "Envoi…" : imageUrl || state.imageUrl ? "Remplacer la photo" : "Téléverser la photo"}
      </Button>
      <p aria-live="polite" className={`text-sm sm:basis-full ${state.status === "error" ? "text-destructive" : "text-muted-foreground"}`}>
        {state.message}
      </p>
    </form>
  );
}
