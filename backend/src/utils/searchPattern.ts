/** Finds the text anywhere and in any case. It is taken as it is, not read as a pattern. */
export const toSearchPattern = (text: string): RegExp =>
  new RegExp(text.replace(/[\\^$.*+?()[\]{}|]/g, "\\$&"), "i");
