"use client";

import { modulSdk } from "./lijeno";

/** UI SDK Button, lijeno hidriran (vidi `lijeno.tsx`). */
const { dio, predUcitaj } = modulSdk(() => import("@ui-sdk/react/button"));

export { predUcitaj };

export const Button = dio("Button");
