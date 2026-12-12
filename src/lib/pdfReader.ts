export interface PdfInspectionResult {
  fileName: string;
  totalPages: number;
  fileSizeBytes: number;
}

export interface PdfExtractionResult {
  text: string;
  fromPage: number;
  toPage: number;
  totalPages: number;
  charCount: number;
  wordCount: number;
}

let workerInitialized = false;

async function loadPdfJs() {
  const [pdfjs, workerUrlModule] = await Promise.all([
    import('pdfjs-dist'),
    import('pdfjs-dist/build/pdf.worker.min.mjs?url'),
  ]);

  if (!workerInitialized) {
    pdfjs.GlobalWorkerOptions.workerSrc = workerUrlModule.default;
    workerInitialized = true;
  }

  return pdfjs;
}

export async function inspectPdfFile(file: File): Promise<PdfInspectionResult> {
  const pdfjs = await loadPdfJs();
  const data = new Uint8Array(await file.arrayBuffer());
  const loadingTask = pdfjs.getDocument({ data, useSystemFonts: true });
  const pdf = await loadingTask.promise;
  const totalPages = pdf.numPages;
  await pdf.destroy();

  return {
    fileName: file.name,
    totalPages,
    fileSizeBytes: file.size,
  };
}

export async function extractPdfText(
  file: File,
  options: {
    fromPage?: number;
    toPage?: number;
    onProgress?: (current: number, total: number) => void;
  } = {}
): Promise<PdfExtractionResult> {
  const pdfjs = await loadPdfJs();
  const data = new Uint8Array(await file.arrayBuffer());
  const loadingTask = pdfjs.getDocument({ data, useSystemFonts: true });
  const pdf = await loadingTask.promise;

  const totalPages = pdf.numPages;
  const fromPage = Math.max(1, Math.min(totalPages, Math.floor(options.fromPage ?? 1)));
  const toPage = Math.max(fromPage, Math.min(totalPages, Math.floor(options.toPage ?? totalPages)));
  const pageCount = toPage - fromPage + 1;

  const pagesText: string[] = [];

  for (let pageNum = fromPage; pageNum <= toPage; pageNum += 1) {
    const page = await pdf.getPage(pageNum);
    const content = await page.getTextContent();

    let lastY: number | null = null;
    const lines: string[] = [];
    let currentLine = '';

    for (const item of content.items) {
      if (!('str' in item)) continue;
      const textPart = item.str;
      const transform = item.transform as number[] | undefined;
      const y = transform && typeof transform[5] === 'number' ? Math.round(transform[5]) : null;

      if (lastY !== null && y !== null && Math.abs(y - lastY) > 6) {
        if (currentLine.trim()) lines.push(currentLine.trim());
        currentLine = textPart;
      } else {
        const needsSpace = currentLine.length > 0 && !currentLine.endsWith(' ') && !textPart.startsWith(' ');
        currentLine += (needsSpace ? ' ' : '') + textPart;
      }
      if (y !== null) lastY = y;
    }
    if (currentLine.trim()) lines.push(currentLine.trim());

    const pageBody = lines.join('\n').trim();
    if (pageBody) {
      pagesText.push(`## Sayfa ${pageNum}\n${pageBody}`);
    }

    options.onProgress?.(pageNum - fromPage + 1, pageCount);
  }

  await pdf.destroy();

  const text = pagesText.join('\n\n').trim();
  const wordCount = text ? text.split(/\s+/).filter(Boolean).length : 0;

  return {
    text,
    fromPage,
    toPage,
    totalPages,
    charCount: text.length,
    wordCount,
  };
}
