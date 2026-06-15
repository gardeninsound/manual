/** Build the live URL for an interactive island from its name. */
export function interactiveUrl(name, site, base) {
  const cleanSite = site.replace(/\/+$/, '');
  const cleanBase = `/${base.replace(/^\/+|\/+$/g, '')}/`;
  return `${cleanSite}${cleanBase}lab/${name}`;
}

/** Fallback caption: "poster-pole" -> "Poster pole". */
export function humanizeCaption(name) {
  const words = name.split(/[-_]+/).join(' ');
  return words.charAt(0).toUpperCase() + words.slice(1);
}
