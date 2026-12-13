import { strFromU8, unzipSync } from 'fflate';

const MAX_OFFICE_FILE_BYTES = 30 * 1024 * 1024; // 30 MB
const MAX_XML_ENTRY_BYTES = 12 * 1024 * 1024; // 12 MB per XML entry guard

export interface OfficeExtractionResult {
  kind: 'docx' | 'pptx';
  fileName: string;
  text: string;
  unitCount: number; // paragraphs/sections for docx, slides for pptx
  charCount: number;
  wordCount: number;
}

function decodeXmlEntities(text: string): string {
  return text
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, num: string) => String.fromCodePoint(Number(num)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex: string) => String.fromCodePoint(parseInt(hex, 16)));
}

function parseXmlDoc(xml: string): Document | null {
  if (typeof DOMParser === 'undefined') return null;
  try {
    const doc = new DOMParser().parseFromString(xml, 'application/xml');
    if (doc.querySelector('parsererror')) return null;
    return doc;
  } catch {
    return null;
  }
}

function getElementsByLocalName(root: Document | Element, localName: string): Element[] {
  const all = root.getElementsByTagName('*');
  const matches: Element[] = [];
  for (let i = 0; i < all.length; i += 1) {
    const el = all[i]!;
    const name = el.localName || el.tagName.split(':').pop() || '';
    if (name === localName) {
      matches.push(el);
    }
  }
  return matches;
}

function extractHeadingLevelFromWordStyle(styleVal: string): 1 | 2 | 3 | null {
  const normalized = styleVal.trim().toLowerCase();
  if (!normalized) return null;
  if (normalized === 'title' || normalized === 'heading1' || normalized === 'heading 1' || normalized === 'baslik1' || normalized === 'başlık1') {
    return 1;
  }
  if (normalized === 'subtitle' || normalized === 'heading2' || normalized === 'heading 2' || normalized === 'baslik2' || normalized === 'başlık2') {
    return 2;
  }
  if (normalized === 'heading3' || normalized === 'heading 3' || normalized === 'baslik3' || normalized === 'başlık3') {
    return 3;
  }
  const numMatch = normalized.match(/heading\s*([1-3])/);
  if (numMatch && numMatch[1]) {
    return Number(numMatch[1]) as 1 | 2 | 3;
  }
  return null;
}

function extractParagraphTextRegex(xml: string, paraTag: string, textTag: string): string[] {
  const paraRe = new RegExp(`<${paraTag}\\b[^>]*>([\\s\\S]*?)<\\/${paraTag}>`, 'g');
  const textRe = new RegExp(`<${textTag}\\b[^>]*>([\\s\\S]*?)<\\/${textTag}>`, 'g');
  const lines: string[] = [];
  let pMatch: RegExpExecArray | null;
  while ((pMatch = paraRe.exec(xml)) !== null) {
    const body = pMatch[1] ?? '';
    const chunks: string[] = [];
    let tMatch: RegExpExecArray | null;
    while ((tMatch = textRe.exec(body)) !== null) {
      if (tMatch[1]) chunks.push(decodeXmlEntities(tMatch[1]));
    }
    const line = chunks.join('').replace(/\s+/g, ' ').trim();
    if (line) lines.push(line);
  }
  return lines;
}

export function extractDocxFromBytes(bytes: Uint8Array, fileName: string): OfficeExtractionResult {
  if (bytes.byteLength > MAX_OFFICE_FILE_BYTES) {
    throw new Error('Word dosyası 30 MB sınırını aşıyor. Daha küçük bir bölüm seçip tekrar deneyin.');
  }

  let unzipped: Record<string, Uint8Array>;
  try {
    unzipped = unzipSync(bytes, {
      filter: (entry) =>
        (entry.name === 'word/document.xml' || entry.name === 'word/footnotes.xml') &&
        entry.originalSize <= MAX_XML_ENTRY_BYTES,
    });
  } catch {
    throw new Error('Geçersiz .docx arşivi. Dosya bozuk veya şifreli olabilir.');
  }

  const docEntry = unzipped['word/document.xml'];
  if (!docEntry) {
    throw new Error('Word belgesi içinde metin içeriği (word/document.xml) bulunamadı.');
  }

  const xml = strFromU8(docEntry);
  const parsed = parseXmlDoc(xml);
  const outputLines: string[] = [];

  if (parsed) {
    const paragraphs = getElementsByLocalName(parsed, 'p');
    for (const p of paragraphs) {
      let headingLevel: 1 | 2 | 3 | null = null;
      let isListItem = false;

      const pPr = getElementsByLocalName(p, 'pPr')[0];
      if (pPr) {
        const pStyle = getElementsByLocalName(pPr, 'pStyle')[0];
        const styleVal = pStyle?.getAttribute('w:val') ?? pStyle?.getAttribute('val') ?? '';
        headingLevel = extractHeadingLevelFromWordStyle(styleVal);
        if (getElementsByLocalName(pPr, 'numPr').length > 0) {
          isListItem = true;
        }
      }

      const textNodes = getElementsByLocalName(p, 't');
      const parts: string[] = [];
      for (const node of textNodes) {
        if (node.textContent) parts.push(node.textContent);
      }

      const line = parts.join('').replace(/\s+/g, ' ').trim();
      if (!line) continue;

      if (headingLevel) {
        outputLines.push(`${'#'.repeat(headingLevel)} ${line}`);
      } else if (isListItem && !/^[-*•]/.test(line)) {
        outputLines.push(`- ${line}`);
      } else {
        outputLines.push(line);
      }
    }
  } else {
    outputLines.push(...extractParagraphTextRegex(xml, 'w:p', 'w:t'));
  }

  const text = outputLines.join('\n').trim();
  if (!text) {
    throw new Error('Word belgesinden okunabilir metin çıkarılamadı.');
  }

  return {
    kind: 'docx',
    fileName,
    text,
    unitCount: outputLines.length,
    charCount: text.length,
    wordCount: text.split(/\s+/).filter(Boolean).length,
  };
}

function slideNumberFromPath(path: string): number {
  const m = path.match(/slide(\d+)\.xml$/i);
  return m && m[1] ? Number(m[1]) : 0;
}

function notesNumberFromPath(path: string): number {
  const m = path.match(/notesSlide(\d+)\.xml$/i);
  return m && m[1] ? Number(m[1]) : 0;
}

function extractDrawingParagraphs(xml: string): string[] {
  const parsed = parseXmlDoc(xml);
  if (!parsed) {
    return extractParagraphTextRegex(xml, 'a:p', 'a:t');
  }
  const paragraphs = getElementsByLocalName(parsed, 'p');
  const lines: string[] = [];
  for (const p of paragraphs) {
    const texts = getElementsByLocalName(p, 't');
    const joined = texts.map((n) => n.textContent ?? '').join('').replace(/\s+/g, ' ').trim();
    if (joined) lines.push(joined);
  }
  return lines;
}

export function extractPptxFromBytes(
  bytes: Uint8Array,
  fileName: string,
  options: { fromSlide?: number; toSlide?: number } = {}
): OfficeExtractionResult {
  if (bytes.byteLength > MAX_OFFICE_FILE_BYTES) {
    throw new Error('PowerPoint dosyası 30 MB sınırını aşıyor. Daha küçük bir sunu seçin.');
  }

  let unzipped: Record<string, Uint8Array>;
  try {
    unzipped = unzipSync(bytes, {
      filter: (entry) =>
        (/^ppt\/slides\/slide\d+\.xml$/i.test(entry.name) ||
          /^ppt\/notesSlides\/notesSlide\d+\.xml$/i.test(entry.name)) &&
        entry.originalSize <= MAX_XML_ENTRY_BYTES,
    });
  } catch {
    throw new Error('Geçersiz .pptx arşivi. Dosya bozuk veya şifreli olabilir.');
  }

  const slidePaths = Object.keys(unzipped)
    .filter((name) => /^ppt\/slides\/slide\d+\.xml$/i.test(name))
    .sort((a, b) => slideNumberFromPath(a) - slideNumberFromPath(b));

  if (slidePaths.length === 0) {
    throw new Error('PowerPoint sunusunda okunabilir slayt (ppt/slides/slide*.xml) bulunamadı.');
  }

  const notesBySlide = new Map<number, string>();
  for (const [name, data] of Object.entries(unzipped)) {
    if (!/^ppt\/notesSlides\/notesSlide\d+\.xml$/i.test(name)) continue;
    const num = notesNumberFromPath(name);
    const noteLines = extractDrawingParagraphs(strFromU8(data)).filter(
      (line) => !/^\d+$/.test(line)
    );
    if (noteLines.length > 0) {
      notesBySlide.set(num, noteLines.join(' '));
    }
  }

  const totalSlides = slidePaths.length;
  const fromSlide = Math.max(1, Math.min(totalSlides, Math.floor(options.fromSlide ?? 1)));
  const toSlide = Math.max(fromSlide, Math.min(totalSlides, Math.floor(options.toSlide ?? totalSlides)));

  const slideSections: string[] = [];

  for (let i = fromSlide - 1; i < toSlide; i += 1) {
    const slidePath = slidePaths[i]!;
    const slideNum = slideNumberFromPath(slidePath) || i + 1;
    const xml = strFromU8(unzipped[slidePath]!);
    const rawLines = extractDrawingParagraphs(xml);

    // Filter out standalone slide page numbers at the end of a slide
    const lines = rawLines.filter((line, idx) => !(idx === rawLines.length - 1 && /^\d{1,3}$/.test(line)));
    const speakerNote = notesBySlide.get(slideNum);

    if (lines.length === 0 && !speakerNote) continue;

    const firstLine = lines[0];
    const hasHeadingTitle = firstLine && firstLine.length <= 72 && !/[.!?]$/.test(firstLine);
    const heading = hasHeadingTitle ? `## Slayt ${slideNum}: ${firstLine}` : `## Slayt ${slideNum}`;
    const bodyLines = hasHeadingTitle ? lines.slice(1) : lines;

    const sectionLines = [heading];
    for (const body of bodyLines) {
      sectionLines.push(/^[-*•]/.test(body) ? body : `- ${body}`);
    }
    if (speakerNote) {
      sectionLines.push(`- Konuşmacı notu: ${speakerNote}`);
    }
    slideSections.push(sectionLines.join('\n'));
  }

  const text = slideSections.join('\n\n').trim();
  if (!text) {
    throw new Error('Slaytlardan metin çıkarılamadı. Sunu yalnızca görsel içeriyor olabilir.');
  }

  return {
    kind: 'pptx',
    fileName,
    text,
    unitCount: toSlide - fromSlide + 1,
    charCount: text.length,
    wordCount: text.split(/\s+/).filter(Boolean).length,
  };
}

export async function extractOfficeFile(file: File): Promise<OfficeExtractionResult> {
  const lower = file.name.toLowerCase();
  if (lower.endsWith('.doc') || lower.endsWith('.ppt')) {
    throw new Error(
      'Eski .doc / .ppt ikili biçimi tarayıcıda desteklenmiyor. Dosyayı Word veya LibreOffice ile .docx ya da .pptx olarak kaydedin.'
    );
  }
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (lower.endsWith('.docx')) {
    return extractDocxFromBytes(bytes, file.name);
  }
  if (lower.endsWith('.pptx')) {
    return extractPptxFromBytes(bytes, file.name);
  }
  throw new Error('Desteklenmeyen Office dosya uzantısı. Yalnızca .docx veya .pptx seçin.');
}
