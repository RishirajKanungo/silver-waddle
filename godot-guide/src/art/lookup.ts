// Browser-side Lookup for the mockup compositor: sheet definitions plus their rendered RGBA, cached.
import { SHEETS, renderSheet } from './index';
import type { Lookup } from './mockups';
import type { RGBAImage } from './types';

const cache = new Map<string, RGBAImage>();
export const browserLookup: Lookup = (id) => {
  const def = SHEETS[id];
  if (!def) return undefined;
  let img = cache.get(id);
  if (!img) {
    img = renderSheet(id);
    if (!img) return undefined;
    cache.set(id, img);
  }
  return { def, img };
};
