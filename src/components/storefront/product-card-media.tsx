"use client";

import Image from "next/image";
import { useState } from "react";
import { ImageOff, Package } from "lucide-react";

export function ProductCardMedia({
  imageUrl,
  productName,
  categoryName,
  color,
}: {
  imageUrl: string | null;
  productName: string;
  categoryName: string;
  color: string;
}) {
  const [imageFailed, setImageFailed] = useState(false);
  const showImage = Boolean(imageUrl) && !imageFailed;

  return (
    <div className={`relative aspect-[4/3] overflow-hidden bg-gradient-to-br ${color}`}>
      {showImage && imageUrl ? (
        <Image
          src={imageUrl}
          alt={productName}
          fill
          sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
          className="object-cover transition-transform duration-300 group-hover:scale-105"
          onError={() => setImageFailed(true)}
          unoptimized
        />
      ) : (
        <div className="relative flex h-full flex-col items-center justify-center overflow-hidden px-3 py-5 text-center sm:px-5">
          <div className="absolute -right-8 -top-10 h-32 w-32 rounded-full border-[18px] border-white/25" />
          <div className="absolute -bottom-12 -left-8 h-36 w-36 rounded-full border-[22px] border-white/20" />
          <span className="relative flex h-12 w-12 items-center justify-center rounded-2xl border border-white/70 bg-white/80 text-primary shadow-sm backdrop-blur sm:h-14 sm:w-14">
            <Package className="h-6 w-6 sm:h-7 sm:w-7" />
          </span>
          <span className="relative mt-2 max-w-full truncate rounded-full bg-white/65 px-3 py-1 text-[9px] font-bold uppercase tracking-[0.14em] sm:mt-3 sm:text-[10px]">
            {categoryName}
          </span>
          <p className="relative mt-2 line-clamp-2 max-w-[15rem] text-sm font-extrabold leading-tight sm:text-base">
            {productName}
          </p>
          <span className="relative mt-1 inline-flex items-center gap-1 text-[10px] font-medium text-foreground/60 sm:mt-2">
            <ImageOff className="h-3 w-3" />
            Photo bientôt disponible
          </span>
        </div>
      )}
    </div>
  );
}
