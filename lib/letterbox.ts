// Films are often exported letterboxed: the 16:9 file has black bands baked in above and
// below the picture. These helpers measure the bands so the page can crop them away.

export type Letterbox = { top: number; bottom: number };

const cacheKey = (src: string) => `letterbox:${src}`;

export function cachedLetterbox(src: string): Letterbox | null {
  try {
    const value = localStorage.getItem(cacheKey(src));
    return value ? JSON.parse(value) : null;
  } catch {
    return null;
  }
}

export function rememberLetterbox(src: string, value: Letterbox) {
  try { localStorage.setItem(cacheKey(src), JSON.stringify(value)); } catch {}
}

/** Fractions of the height taken by black bands at the top and bottom, or null if there are none. */
export function measureLetterbox(source: HTMLVideoElement | HTMLImageElement): Letterbox | null {
  const width = source instanceof HTMLVideoElement ? source.videoWidth : source.naturalWidth;
  const height = source instanceof HTMLVideoElement ? source.videoHeight : source.naturalHeight;
  if (!width || !height) return null;

  // A narrow strip keeps every row, so the crop lands on the exact edge of the picture.
  const columns = 48;
  const rows = Math.min(height, 1080);
  const canvas = document.createElement("canvas");
  canvas.width = columns;
  canvas.height = rows;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) return null;

  let pixels: Uint8ClampedArray;
  try {
    context.drawImage(source, 0, 0, columns, rows);
    pixels = context.getImageData(0, 0, columns, rows).data;
  } catch {
    return null; // Media from another origin can't be read.
  }

  const isBlack = (row: number) => {
    let bright = 0;
    for (let column = 0; column < columns; column++) {
      const i = (row * columns + column) * 4;
      if (Math.max(pixels[i], pixels[i + 1], pixels[i + 2]) > 28) bright++;
    }
    return bright <= 1;
  };

  let top = 0;
  while (top < rows && isBlack(top)) top++;
  let bottom = 0;
  while (bottom < rows - top && isBlack(rows - 1 - bottom)) bottom++;

  const picture = rows - top - bottom;
  // Ignore a frame that is mostly black (a fade), and bands too thin to matter.
  if (picture < rows * 0.4 || top + bottom < rows * 0.02) return null;
  // Trim one extra row each side so no dark hairline survives scaling.
  return { top: (top + (top ? 1 : 0)) / rows, bottom: (bottom + (bottom ? 1 : 0)) / rows };
}

type FilmFrame = { width: number; height: number; top: number; bottom: number };

/** Shape of a film measured ahead of time (content/work/film-frames.json), so the page renders it right first time. */
export function knownFilmStyle(frame: FilmFrame | undefined) {
  if (!frame) return undefined;
  // Two extra pixels each side so no soft dark edge survives scaling.
  const band = (pixels: number) => (pixels ? pixels + 2 : 0) / frame.height;
  return letterboxStyle(frame.width, frame.height, { top: band(frame.top), bottom: band(frame.bottom) });
}

/** Style for a box that shows only the picture: its shape, and where to anchor the cropped media. */
export function letterboxStyle(width: number, height: number, bands: Letterbox) {
  const visible = 1 - bands.top - bands.bottom;
  const cut = bands.top + bands.bottom;
  return {
    "--film-ratio": String(width / (height * visible)),
    "--film-position": `50% ${cut ? (bands.top / cut) * 100 : 50}%`,
  } as Record<string, string>;
}
