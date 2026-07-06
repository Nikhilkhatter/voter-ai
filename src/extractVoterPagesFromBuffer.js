import pdf from 'pdf-parse';
import { itemsToLines } from './extractLinesFromItems.js';
import { parseVoterLines } from './parseVoterRow.js';

/**
 * @param {Buffer} pdfBuffer
 * @param {{ pageRange?: [number, number] }} [options]
 */
export async function extractVoterPagesFromBuffer(pdfBuffer, options = {}) {
  /** @type {{ page: number, lines: string[], voters: ReturnType<typeof parseVoterLines> }[]} */
  const pages = [];

  const data = await pdf(pdfBuffer, {
    pagerender: async (pageData) => {
      const pageNumber = pageData.pageIndex + 1;
      const [startPage, endPage] = options.pageRange ?? [1, Number.MAX_SAFE_INTEGER];

      if (pageNumber < startPage || pageNumber > endPage) {
        pages.push({ page: pageNumber, lines: [], voters: [] });
        return '';
      }

      const content = await pageData.getTextContent();
      const lines = itemsToLines(content.items);
      const voters = parseVoterLines(lines, pageNumber);

      pages.push({ page: pageNumber, lines, voters });
      return lines.join('\n');
    },
  });

  pages.sort((left, right) => left.page - right.page);

  const voters = pages.flatMap((page) => page.voters);

  return {
    voters,
    pages,
    numpages: data.numpages,
  };
}
