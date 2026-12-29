/**
 * Writes a PDF in which every page is a picture, with links on top.
 *
 * Pages are pictures because the browser can then draw any text a visitor writes, in any
 * language and with emoji. Real text in a PDF needs a font file that has all of it.
 *
 * Sizes and positions are in points (1/72 inch), counted from the top left of the page.
 *
 * @typedef {{ x: number, y: number, width: number, height: number, url: string }} Link
 * @typedef {{ jpeg: Blob, pixels: { width: number, height: number }, links: Link[] }} Page
 */

/** Text in a PDF is put in parentheses, so those are escaped. @param {string} url */
const pdfString = (url) => `(${new URL(url).href.replace(/[\\()]/g, '\\$&')})`;

/**
 * @param {Page[]} pages
 * @param {{ width: number, height: number }} size
 * @returns {Blob}
 */
export function writePdf(pages, size) {
  /** @type {(string | Blob)[]} */
  const parts = [];
  /** Where each object starts in the file. @type {number[]} */
  const offsets = [];
  let length = 0;

  /** @param {...(string | Blob)} added */
  function write(...added) {
    for (const part of added) {
      parts.push(part);
      // Everything written as text is ASCII, so one character is one byte.
      length += typeof part === 'string' ? part.length : part.size;
    }
  }

  /** Objects are numbered from 1, in the order they are written. @param {...(string | Blob)} content */
  function writeObject(...content) {
    offsets.push(length);
    write(`${offsets.length} 0 obj\n`, ...content, '\nendobj\n');
  }

  // The catalog is object 1 and the list of pages is object 2. After those, each page has three.
  const pageNumber = (/** @type {number} */ index) => 3 + index * 3;

  write('%PDF-1.4\n');
  writeObject('<< /Type /Catalog /Pages 2 0 R >>');
  writeObject(`<< /Type /Pages /Count ${pages.length} /Kids [${pages.map((_, i) => `${pageNumber(i)} 0 R`).join(' ')}] >>`);

  pages.forEach(({ jpeg, pixels, links }, index) => {
    const number = pageNumber(index);
    const annotations = links.map(({ x, y, width, height, url }) => {
      // A PDF counts from the bottom of the page.
      const corners = [x, size.height - y - height, x + width, size.height - y].map((n) => n.toFixed(2));
      return `<< /Type /Annot /Subtype /Link /Border [0 0 0] /Rect [${corners.join(' ')}] /A << /S /URI /URI ${pdfString(url)} >> >>`;
    });
    writeObject(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${size.width} ${size.height}] /Contents ${number + 1} 0 R `,
      `/Resources << /XObject << /Picture ${number + 2} 0 R >> >> /Annots [${annotations.join('\n')}] >>`
    );
    const drawing = `${size.width} 0 0 ${size.height} 0 0 cm /Picture Do`;
    writeObject(`<< /Length ${drawing.length} >>\nstream\n${drawing}\nendstream`);
    writeObject(
      `<< /Type /XObject /Subtype /Image /Width ${pixels.width} /Height ${pixels.height} `,
      `/ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.size} >>\nstream\n`,
      jpeg,
      '\nendstream'
    );
  });

  const start = length;
  write(
    `xref\n0 ${offsets.length + 1}\n0000000000 65535 f \n`,
    ...offsets.map((offset) => `${String(offset).padStart(10, '0')} 00000 n \n`),
    `trailer\n<< /Size ${offsets.length + 1} /Root 1 0 R >>\nstartxref\n${start}\n%%EOF\n`
  );
  return new Blob(parts, { type: 'application/pdf' });
}
