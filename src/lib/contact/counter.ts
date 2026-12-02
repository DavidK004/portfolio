import { uiStrings } from "@/lib/content/shared";
import { formatTemplate } from "@/lib/text/template";
import { MESSAGE_MAX_LENGTH } from "./types";

const ANNOUNCE_FROM = 1900;

export function counterAnnouncement(length: number, max: number = MESSAGE_MAX_LENGTH): string | null {
  if (length < ANNOUNCE_FROM) {
    return null;
  }
  if (length <= max) {
    return formatTemplate(uiStrings.contact.counterRemaining, { count: max - length });
  }
  return formatTemplate(uiStrings.contact.counterOver, { count: length - max });
}
