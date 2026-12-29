const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH || "";

/**
 * Prefixes root-relative public asset URLs with NEXT_PUBLIC_BASE_PATH
 * so images and Blender GLB models resolve correctly on GitHub Pages subpaths
 * (e.g. /butex-3d/images/...) as well as at domain root on Vercel/localhost.
 */
export function withBasePath(path: string): string {
  if (!path || path.startsWith("http://") || path.startsWith("https://")) {
    return path;
  }
  const normalized = path.startsWith("/") ? path : `/${path}`;
  return `${BASE_PATH}${normalized}`;
}
