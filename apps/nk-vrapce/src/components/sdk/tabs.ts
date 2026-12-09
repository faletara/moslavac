"use client";

import { modulSdk } from "./lijeno";

/** UI SDK Tabs, lijeno hidrirani (vidi `lijeno.tsx`). */
const { dio, predUcitaj } = modulSdk(() => import("@ui-sdk/react/tabs"));

export { predUcitaj };

export const Tabs = dio("Tabs");

export const TabsList = dio("TabsList");

export const TabsTab = dio("TabsTab");

export const TabsPanel = dio("TabsPanel");
