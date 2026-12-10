"use client";

import { modulSdk } from "./lijeno";

/** UI SDK Segmented Control, lijeno hidriran (vidi `lijeno.tsx`). */
const { dio, predUcitaj } = modulSdk(() => import("@ui-sdk/react/segmented-control"));

export { predUcitaj };

export const SegmentedControl = dio("SegmentedControl");

export const SegmentedControlIndicator = dio("SegmentedControlIndicator");

export const SegmentedControlItem = dio("SegmentedControlItem");
