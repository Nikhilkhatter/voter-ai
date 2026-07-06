import pdf from 'pdf-parse';
import { itemsToLines } from './extractLinesFromItems.js';

/**
 * @param {Buffer} pdfBuffer
 * @param {{ pageRange?: [number, number] }} [options]
 * @returns {Promise<{ fullText: string, pages: { page: number, text: string, lines: string[] }[], numpages: number }>}
 */
export async function extractTextFromPdf(pdfBuffer, options = {}) {
  /** @type {{ page: number, text: string, lines: string[] }[]} */
  const pages = [];

  const data = await pdf(pdfBuffer, {
    pagerender: async (pageData) => {
      const pageNumber = pageData.pageIndex + 1;
      const [startPage, endPage] = options.pageRange ?? [1, Number.MAX_SAFE_INTEGER];

      if (pageNumber < startPage || pageNumber > endPage) {
        pages.push({ page: pageNumber, text: '', lines: [] });
        return '';
      }

      const content = await pageData.getTextContent();
      const lines = itemsToLines(content.items);
      const text = lines.join('\n');

      pages.push({ page: pageNumber, text, lines });
      return text;
    },
  });

  pages.sort((a, b) => a.page - b.page);

  const fullText = pages.map((page) => page.text).filter(Boolean).join('\n\n');

  return {
    fullText: fullText || data.text,
    pages,
    numpages: data.numpages,
  };
}
