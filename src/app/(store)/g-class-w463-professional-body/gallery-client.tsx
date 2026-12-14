"use client";

import { useState } from "react";
import Image from "next/image";

const GALLERY_IMAGES = [
  {
    src: "/images/g-class-w463-professional/body-full.jpg",
    alt: "Mercedes-Benz G-Class W463 G 350 d Professional Complete Unused White Body",
    caption: "Complete Unused White W463 Professional Body in Dry Storage (Brackenfell, Cape Town)",
  },
  {
    src: "/images/g-class-w463-professional/g350d-rear.jpg",
    alt: "Mercedes-Benz G 350 d Rear Quarter & Tailgate Emblem",
    caption: "Rear Tailgate — G 350 d Emblem & Hinged Door",
  },
  {
    src: "/images/g-class-w463-professional/g-professional-badge.jpg",
    alt: "Genuine G PROFESSIONAL Side Badge",
    caption: "Original G PROFESSIONAL Exterior Badge",
  },
];

export default function GClassGalleryClient() {
  const [selected, setSelected] = useState(0);

  return (
    <div className="space-y-3">
      <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl border border-slate-200 bg-slate-900 shadow-sm">
        <Image
          src={GALLERY_IMAGES[selected].src}
          alt={GALLERY_IMAGES[selected].alt}
          fill
          sizes="(max-width: 1024px) 100vw, 55vw"
          className="object-cover"
          priority
        />
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent p-4">
          <p className="text-xs sm:text-sm font-medium text-white">
            {GALLERY_IMAGES[selected].caption}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3">
        {GALLERY_IMAGES.map((img, idx) => (
          <button
            key={img.src}
            type="button"
            onClick={() => setSelected(idx)}
            className={`relative aspect-[4/3] overflow-hidden rounded-xl border-2 transition-all ${
              selected === idx
                ? "border-slate-900 ring-2 ring-slate-900/20"
                : "border-slate-200 opacity-75 hover:opacity-100"
            }`}
          >
            <Image
              src={img.src}
              alt={img.alt}
              fill
              sizes="200px"
              className="object-cover"
            />
          </button>
        ))}
      </div>
    </div>
  );
}
