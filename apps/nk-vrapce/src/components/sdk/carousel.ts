"use client";

import { modulSdk } from "./lijeno";

/** UI SDK Carousel, lijeno hidriran (vidi `lijeno.tsx`). */
const { dio, predUcitaj } = modulSdk(() => import("@ui-sdk/react/carousel"));

export { predUcitaj };

export const Carousel = dio("Carousel");

export const CarouselViewport = dio("CarouselViewport");

export const CarouselContent = dio("CarouselContent");

export const CarouselItem = dio("CarouselItem");

export const CarouselPrevious = dio("CarouselPrevious");

export const CarouselNext = dio("CarouselNext");
