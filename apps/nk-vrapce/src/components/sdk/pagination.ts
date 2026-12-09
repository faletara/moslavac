"use client";

import { modulSdk } from "./lijeno";

/** UI SDK Pagination, lijeno hidrirana (vidi `lijeno.tsx`); poveznice rade i prije toga. */
const { dio, predUcitaj } = modulSdk(() => import("@ui-sdk/react/pagination"));

export { predUcitaj };

export const Pagination = dio("Pagination");

export const PaginationList = dio("PaginationList");

export const PaginationItem = dio("PaginationItem");

export const PaginationLink = dio("PaginationLink");

export const PaginationEllipsis = dio("PaginationEllipsis");

export const PaginationPrevious = dio("PaginationPrevious");

export const PaginationNext = dio("PaginationNext");
