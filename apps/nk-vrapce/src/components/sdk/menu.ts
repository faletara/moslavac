"use client";

import { modulSdk } from "./lijeno";

/** UI SDK Menu, lijeno hidriran (vidi `lijeno.tsx`). */
const { dio, predUcitaj } = modulSdk(() => import("@ui-sdk/react/menu"));

export { predUcitaj };

export const Menu = dio("Menu");

export const MenuTrigger = dio("MenuTrigger");

export const MenuContent = dio("MenuContent");

export const MenuGroup = dio("MenuGroup");

export const MenuGroupLabel = dio("MenuGroupLabel");

export const MenuItem = dio("MenuItem");

export const MenuSeparator = dio("MenuSeparator");
