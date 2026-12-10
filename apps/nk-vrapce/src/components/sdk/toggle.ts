"use client";

import { modulSdk } from "./lijeno";

/** UI SDK Toggle, lijeno hidriran (vidi `lijeno.tsx`). */
const { dio, predUcitaj } = modulSdk(() => import("@ui-sdk/react/toggle"));

export { predUcitaj };

export const Toggle = dio("Toggle");
