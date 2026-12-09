import { OG_CONTENT_TYPE, OG_SIZE, slikaSajta } from "@/lib/og/okvir";

export const size = OG_SIZE;

export const contentType = OG_CONTENT_TYPE;

export default function OpengraphImage() {
  return slikaSajta();
}
