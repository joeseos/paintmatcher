/**
 * Draws a recipe as a PDF, to share with people who do not use Paint Matcher.
 *
 * The recipe is first turned into blocks, such as a line of a note or a row of photos. These
 * are then divided over the pages, and drawn. Sizes are in points, like in the PDF.
 */
import { COFFEE_URL, SITE_URL } from './app.js';
import { COFFEE_ICON } from './coffee-icon.js';
import { matchLink } from './paint.js';
import { writePdf } from './pdf.js';
import { photos } from './photos.svelte.js';
import { colorHex, paintsIn, photosIn, stepName } from './recipe-data.js';

/**
 * @typedef {import('./recipe-data.js').Recipe} Recipe
 * @typedef {{ font: string, color: string, height: number }} Style
 * @typedef {{ text: string, style: Style }} Run Text in one style.
 * @typedef {(Run & { x: number })[]} Line
 * @typedef {{ blob: Blob, ratio: number }} Photo The ratio is the width divided by the height.
 * @typedef {{ context: CanvasRenderingContext2D, links: import('./pdf.js').Link[] }} Paper
 * @typedef {{
 *   height: number,
 *   gap: number,
 *   withNext?: boolean,
 *   draw: (paper: Paper, y: number) => void | Promise<void>
 * }} Block `gap` is the space above it, and `withNext` keeps it on the same page as the next one.
 */

/** A4. */
const PAGE = { width: 595, height: 842 };
/** Pixels per point. This gives 200 pixels per inch, which is sharp on paper too. */
const SCALE = 200 / 72;
const QUALITY = 0.9;
const MARGIN = 44;
const WIDTH = PAGE.width - 2 * MARGIN;
const TOP = 40;
const BOTTOM = PAGE.height - 52;

const DARK = '#121318';
const INK = '#1a1b22';
const MUTED = '#6b6e7a';
const PALE = '#f3f3f6';
const RULE = '#dcdde3';
const COFFEE_YELLOW = '#ffdd00';

const SANS = '"Inter Variable", system-ui, sans-serif';
const MONO = '"JetBrains Mono Variable", monospace';

/** @param {number} weight @param {number} size @param {string} color @param {string} [family] @returns {Style} */
const style = (weight, size, color, family = SANS) => ({
  font: `${weight} ${size}px ${family}`,
  color,
  height: size * 1.4
});

const STYLES = {
  brand: style(600, 13, '#ffffff'),
  brandLink: style(500, 10, '#a4a7b3'),
  title: { ...style(700, 30, '#ffffff'), height: 36 },
  author: { ...style(500, 12, '#c3c5cf'), height: 24 },
  heading: style(650, 16, INK),
  strong: style(600, 11.5, INK),
  body: style(400, 11.5, INK),
  small: style(400, 9.5, MUTED),
  notes: { ...style(400, 11.5, '#3f414b'), height: 17 },
  number: style(500, 10, MUTED, MONO),
  coffee: style(700, 12, DARK),
  coffeeLink: style(500, 9, DARK)
};

const PHOTO_GAP = 8;
const PHOTOS_PER_ROW = 3;
const PHOTO_HEIGHT = 220;
const COVER_HEIGHT = 330;
const SWATCH = 26;
/** The colors of a step stay on one page, unless there are more than this. */
const COLORS_KEPT_TOGETHER = 8;

/** Break text into lines that fit. @param {CanvasRenderingContext2D} context @param {Run[]} runs @param {number} width */
function wrap(context, runs, width) {
  /** @type {Line[]} */
  const lines = [[]];
  let x = 0;
  const newLine = () => {
    lines.push([]);
    x = 0;
  };
  for (const run of runs) {
    context.font = run.style.font;
    for (const word of run.text.match(/\n|[^\S\n]+|\S+/g) ?? []) {
      if (word === '\n') {
        newLine();
        continue;
      }
      // A word that is longer than a line can break anywhere.
      const pieces = context.measureText(word).width > width ? [...word] : [word];
      for (const text of pieces) {
        const pieceWidth = context.measureText(text).width;
        if (x > 0 && x + pieceWidth > width) newLine();
        if (x === 0 && !text.trim()) continue;
        lines[lines.length - 1].push({ text, style: run.style, x });
        x += pieceWidth;
      }
    }
  }
  return lines;
}

/** @param {Line} line */
const lineHeight = (line) => Math.max(...line.map(({ style }) => style.height), STYLES.body.height);
/** @param {Line[]} lines */
const linesHeight = (lines) => lines.reduce((sum, line) => sum + lineHeight(line), 0);

/** @param {CanvasRenderingContext2D} context @param {Line[]} lines @param {number} x @param {number} y */
function drawLines(context, lines, x, y) {
  for (const line of lines) {
    const height = lineHeight(line);
    for (const piece of line) {
      context.font = piece.style.font;
      context.fillStyle = piece.style.color;
      context.fillText(piece.text, x + piece.x, y + height * 0.76);
    }
    y += height;
  }
}

/** One line of text, that ends at `x` when `align` is right. */
function drawText(
  /** @type {CanvasRenderingContext2D} */ context,
  /** @type {string} */ text,
  /** @type {Style} */ { font, color },
  /** @type {number} */ x,
  /** @type {number} */ baseline,
  /** @type {CanvasTextAlign} */ align = 'left'
) {
  context.font = font;
  context.fillStyle = color;
  context.textAlign = align;
  context.fillText(text, x, baseline);
  context.textAlign = 'left';
}

/** @param {CanvasRenderingContext2D} context @param {number[]} box x, y, width and height @param {number} radius */
function roundedPath(context, [x, y, width, height], radius) {
  context.beginPath();
  context.roundRect(x, y, width, height, radius);
}

/** @param {CanvasRenderingContext2D} context @param {string | null} hex @param {number} x @param {number} y */
function drawSwatch(context, hex, x, y) {
  roundedPath(context, [x, y, SWATCH, SWATCH], 7);
  context.fillStyle = hex === null ? PALE : `#${hex}`;
  context.fill();
  // White paint would not show on white paper without an edge.
  context.strokeStyle = 'rgba(18, 19, 24, 0.18)';
  context.lineWidth = 0.75;
  context.stroke();
  if (hex === null) drawText(context, '?', STYLES.number, x + SWATCH / 2, y + SWATCH / 2 + 3.5, 'center');
}

/** @param {CanvasRenderingContext2D} context @param {ImageBitmap} logo @param {number} x @param {number} y @param {number} size */
function drawLogo(context, logo, x, y, size) {
  context.save();
  roundedPath(context, [x, y, size, size], size / 4);
  context.clip();
  context.drawImage(logo, x, y, size, size);
  context.restore();
}

/** Photos that are not on this device are left out. @param {Recipe} recipe @returns {Promise<Map<string, Photo>>} */
async function loadPhotos(recipe) {
  const loaded = new Map();
  for (const id of photosIn(recipe)) {
    const blob = await photos.get(id);
    if (!blob) continue;
    const image = await createImageBitmap(blob);
    loaded.set(id, { blob, ratio: image.width / image.height });
    image.close();
  }
  return loaded;
}

/** @param {Photo[]} row @param {number} maxHeight @param {number} gap @returns {Block} */
function photoRow(row, maxHeight, gap) {
  const gaps = (row.length - 1) * PHOTO_GAP;
  const ratios = row.reduce((sum, { ratio }) => sum + ratio, 0);
  const height = Math.min(maxHeight, (WIDTH - gaps) / ratios);
  return {
    height,
    gap,
    async draw({ context }, y) {
      roundedPath(context, [MARGIN, y, WIDTH, height], 10);
      context.fillStyle = PALE;
      context.fill();
      let x = MARGIN + (WIDTH - gaps - ratios * height) / 2;
      for (const { blob, ratio } of row) {
        // Opened one at a time, because many open photos can be too much for a phone.
        const image = await createImageBitmap(blob);
        context.save();
        roundedPath(context, [x, y, ratio * height, height], 10);
        context.clip();
        context.drawImage(image, x, y, ratio * height, height);
        context.restore();
        image.close();
        x += ratio * height + PHOTO_GAP;
      }
    }
  };
}

/**
 * @param {CanvasRenderingContext2D} context Only used to measure text.
 * @param {Recipe} recipe
 * @param {Map<string, Photo>} loaded
 * @returns {Block[]}
 */
function recipeBlocks(context, recipe, loaded) {
  /** @type {Block[]} */
  const blocks = [];

  /** @param {string[]} ids @param {number} maxHeight */
  function addPhotos(ids, maxHeight) {
    const found = ids.flatMap((id) => loaded.get(id) ?? []);
    for (let i = 0; i < found.length; i += PHOTOS_PER_ROW) {
      blocks.push(photoRow(found.slice(i, i + PHOTOS_PER_ROW), maxHeight, i === 0 ? 14 : PHOTO_GAP));
    }
  }

  /** A block per line, so that a long note can go on to the next page. @param {string} text */
  function addNotes(text) {
    if (!text.trim()) return;
    wrap(context, [{ text: text.trim(), style: STYLES.notes }], WIDTH).forEach((line, index) => {
      blocks.push({
        height: STYLES.notes.height,
        gap: index === 0 ? 12 : 0,
        draw: ({ context }, y) => drawLines(context, [line], MARGIN, y)
      });
    });
  }

  /** @param {string} text */
  function addHeading(text) {
    const lines = wrap(context, [{ text, style: STYLES.heading }], WIDTH);
    const isFirst = blocks.length === 0;
    blocks.push({
      height: 14 + linesHeight(lines),
      gap: isFirst ? 4 : 26,
      withNext: true,
      draw({ context }, y) {
        context.fillStyle = RULE;
        // It separates a step from what is above it, so not at the top of a page.
        if (!isFirst && y > TOP) context.fillRect(MARGIN, y, WIDTH, 0.75);
        drawLines(context, lines, MARGIN, y + 14);
      }
    });
  }

  /** @param {import('./recipe-data.js').Color} color @param {number | null} number @param {boolean} withNext */
  function addColor(color, number, withNext) {
    /** @type {Run[]} */
    const runs = [];
    if (color.title.trim()) runs.push({ text: `${color.title.trim()}\n`, style: STYLES.strong });
    color.paints.forEach((paint, index) => {
      const mixed = color.paints.length > 1;
      if (mixed) runs.push({ text: `${index > 0 ? '  +  ' : ''}${paint.parts} × `, style: STYLES.small });
      runs.push({ text: paint.name, style: STYLES.body });
      if (!mixed) runs.push({ text: `  ${paint.range}`, style: STYLES.small });
    });
    const left = number === null ? 0 : 22;
    const textLeft = left + SWATCH + 12;
    const lines = wrap(context, runs, WIDTH - textLeft);
    const textHeight = linesHeight(lines);
    const height = Math.max(SWATCH, textHeight);
    blocks.push({
      height,
      gap: 11,
      withNext,
      draw({ context }, y) {
        const middle = y + height / 2;
        if (number !== null) drawText(context, String(number), STYLES.number, MARGIN, middle + 3.5);
        drawSwatch(context, colorHex(color), MARGIN + left, middle - SWATCH / 2);
        drawLines(context, lines, MARGIN + textLeft, middle - textHeight / 2);
      }
    });
  }

  /** Two next to each other. @param {ReturnType<typeof paintsIn>} pair */
  function addPaints(pair) {
    const width = (WIDTH - 20) / 2;
    const cells = pair.map((paint) => {
      const runs = [{ text: paint.name, style: STYLES.strong }];
      if (paint.range) runs.push({ text: `\n${paint.range}`, style: STYLES.small });
      return { paint, lines: wrap(context, runs, width - SWATCH - 12) };
    });
    const height = Math.max(SWATCH, ...cells.map(({ lines }) => linesHeight(lines)));
    blocks.push({
      height,
      gap: 11,
      draw({ context, links }, y) {
        cells.forEach(({ paint, lines }, index) => {
          const x = MARGIN + index * (width + 20);
          drawSwatch(context, paint.hex, x, y + (height - SWATCH) / 2);
          drawLines(context, lines, x + SWATCH + 12, y + (height - linesHeight(lines)) / 2);
          if (paint.hex !== null) links.push({ x, y, width, height, url: SITE_URL + matchLink(paint) });
        });
      }
    });
  }

  addPhotos(recipe.photos, COVER_HEIGHT);
  addNotes(recipe.notes);
  recipe.steps.forEach((step, index) => {
    addHeading(stepName(step, index));
    const { length } = step.colors;
    step.colors.forEach((color, colorIndex) => {
      const withNext = length <= COLORS_KEPT_TOGETHER && colorIndex < length - 1;
      addColor(color, length > 1 ? colorIndex + 1 : null, withNext);
    });
    addNotes(step.notes);
    addPhotos(step.photos, PHOTO_HEIGHT);
  });

  const paints = paintsIn(recipe);
  if (paints.length > 0) addHeading('Paints used');
  for (let i = 0; i < paints.length; i += 2) addPaints(paints.slice(i, i + 2));
  return blocks;
}

/** The end of the PDF: where it was made, and how to support that. @param {ImageBitmap} logo @returns {Block} */
function closingBlock(logo) {
  const height = 76;
  const button = { width: 182, height: 46 };
  const cup = 28;
  return {
    height,
    gap: 30,
    draw({ context, links }, y) {
      roundedPath(context, [MARGIN, y, WIDTH, height], 14);
      context.fillStyle = DARK;
      context.fill();
      const middle = y + height / 2;
      drawLogo(context, logo, MARGIN + 16, middle - 20, 40);
      drawText(context, 'Made with Paint Matcher', STYLES.brand, MARGIN + 68, middle - 3);
      drawText(context, 'Find matching paints across paint ranges', STYLES.brandLink, MARGIN + 68, middle + 13);

      const x = MARGIN + WIDTH - button.width - 16;
      const top = middle - button.height / 2;
      roundedPath(context, [x, top, button.width, button.height], 10);
      context.fillStyle = COFFEE_YELLOW;
      context.fill();
      context.save();
      context.translate(x + 12, middle - cup / 2);
      context.scale(cup / 24, cup / 24);
      context.fillStyle = DARK;
      context.fill(new Path2D(COFFEE_ICON));
      context.restore();
      const textLeft = x + 12 + cup + 8;
      drawText(context, 'Buy me a coffee', STYLES.coffee, textLeft, middle - 2);
      drawText(context, bareAddress(COFFEE_URL), STYLES.coffeeLink, textLeft, middle + 12);
      links.push(
        { x: MARGIN, y, width: x - MARGIN, height, url: SITE_URL },
        { x, y: top, ...button, url: COFFEE_URL }
      );
    }
  };
}

/** @param {string} url */
const bareAddress = (url) => url.replace('https://', '');

/**
 * Divide the blocks over pages. The last block goes at the bottom of the last page.
 * @param {Block[]} blocks
 * @param {number} start Where the first page begins, below its header.
 */
function paginate(blocks, start) {
  /** @type {{ block: Block, y: number }[][]} */
  const pages = [[]];
  let y = start;
  blocks.forEach((block, index) => {
    let end = y + block.gap + block.height;
    for (let i = index; blocks[i].withNext && blocks[i + 1]; i++) end += blocks[i + 1].gap + blocks[i + 1].height;
    if (end > BOTTOM && pages[pages.length - 1].length > 0) {
      pages.push([]);
      y = TOP;
    } else {
      y += block.gap;
    }
    pages[pages.length - 1].push({ block, y });
    y += block.height;
  });
  const last = pages[pages.length - 1].at(-1);
  if (last) last.y = BOTTOM - last.block.height;
  return pages;
}

/** Anything a phone or computer may not allow in the name of a file is left out. @param {string} name */
const fileName = (name) => `${name.replace(/[^\p{L}\p{M}\p{N}()_-]+/gu, ' ').trim().slice(0, 80) || 'Recipe'}.pdf`;

/** @param {Recipe} recipe @param {string} author Can be empty. @returns {Promise<File>} */
export async function recipePdf(recipe, author) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(PAGE.width * SCALE);
  canvas.height = Math.round(PAGE.height * SCALE);
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Could not draw the recipe');
  context.scale(canvas.width / PAGE.width, canvas.height / PAGE.height);
  context.imageSmoothingQuality = 'high';

  const name = recipe.name.trim() || 'Untitled recipe';
  // The fonts are split by alphabet, and the browser only fetches the files that the text needs.
  const text = JSON.stringify(recipe) + author;
  const [loaded, logo] = await Promise.all([
    loadPhotos(recipe),
    fetch('/web-app-manifest-192x192.png').then((response) => response.blob()).then((blob) => createImageBitmap(blob)),
    document.fonts.load(STYLES.body.font, text),
    document.fonts.load(STYLES.number.font, '0123456789?/')
  ]);

  const titleLines = wrap(context, [{ text: name, style: STYLES.title }], WIDTH);
  if (author.trim()) titleLines.push(...wrap(context, [{ text: `Recipe by ${author.trim()}`, style: STYLES.author }], WIDTH));
  const titleTop = 92;
  const headerHeight = titleTop + linesHeight(titleLines) + 22;

  const pages = paginate([...recipeBlocks(context, recipe, loaded), closingBlock(logo)], headerHeight + 10);

  const drawn = [];
  for (const [index, blocks] of pages.entries()) {
    /** @type {Paper} */
    const paper = { context, links: [] };
    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, PAGE.width, PAGE.height);

    if (index === 0) {
      context.fillStyle = DARK;
      context.fillRect(0, 0, PAGE.width, headerHeight);
      drawLogo(context, logo, MARGIN, 30, 32);
      drawText(context, 'Paint Matcher', STYLES.brand, MARGIN + 42, 51);
      drawText(context, bareAddress(SITE_URL), STYLES.brandLink, MARGIN + WIDTH, 50, 'right');
      paper.links.push({ x: MARGIN, y: 26, width: WIDTH, height: 40, url: SITE_URL });
      drawLines(context, titleLines, MARGIN, titleTop);
    }

    for (const { block, y } of blocks) await block.draw(paper, y);

    const footer = PAGE.height - 24;
    drawText(context, bareAddress(SITE_URL), STYLES.small, MARGIN, footer);
    drawText(context, `${index + 1} / ${pages.length}`, STYLES.number, MARGIN + WIDTH, footer, 'right');

    /** @type {Blob} */
    const jpeg = await new Promise((resolve, reject) => {
      canvas.toBlob(
        (blob) => (blob ? resolve(blob) : reject(new Error('Could not save the page'))),
        'image/jpeg',
        QUALITY
      );
    });
    drawn.push({ jpeg, pixels: { width: canvas.width, height: canvas.height }, links: paper.links });
  }
  logo.close();
  return new File([writePdf(drawn, PAGE)], fileName(name), { type: 'application/pdf' });
}
