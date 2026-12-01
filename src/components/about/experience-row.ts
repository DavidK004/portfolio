/**
 * The experience row template, shared by the header row (server) and each toggle (client): 3 rows stacked below 768 px,
 * the design's table columns from 768 px. It lives outside the "use client" module, because a value exported from one
 * becomes a client reference on the server, not a string.
 */
export const EXPERIENCE_ROW_CLASS_NAME =
  "grid grid-cols-[2rem_minmax(0,1fr)_1.5rem] items-center gap-x-3 gap-y-1 px-6 md:grid-cols-[2.5rem_minmax(0,1fr)_minmax(0,1.25fr)_minmax(0,1.5fr)_1.5rem] md:gap-x-6";
