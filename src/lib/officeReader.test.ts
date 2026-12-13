import { strToU8, zipSync } from 'fflate';
import { describe, expect, it } from 'vitest';
import { extractDocxFromBytes, extractOfficeFile, extractPptxFromBytes } from './officeReader';

function makeDocxZip(): Uint8Array {
  const docXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
  <w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
    <w:body>
      <w:p>
        <w:pPr><w:pStyle w:val="Heading1"/></w:pPr>
        <w:r><w:t>Hücre ve Organeller</w:t></w:r>
      </w:p>
      <w:p>
        <w:pPr><w:numPr><w:ilvl w:val="0"/></w:numPr></w:pPr>
        <w:r><w:t>Ribozom: Protein sentezinin gerçekleştiği zarsız organeldir.</w:t></w:r>
      </w:p>
      <w:p>
        <w:r><w:t>Mitokondri — Hücrenin ATP enerjisini üreten çift zarlı organeldir.</w:t></w:r>
      </w:p>
    </w:body>
  </w:document>`;

  return zipSync({
    'word/document.xml': strToU8(docXml),
    'word/media/huge.png': new Uint8Array([1, 2, 3, 4]),
  });
}

function makePptxZip(): Uint8Array {
  const slide1 = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
  <p:sld xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">
    <p:cSld><p:spTree>
      <p:sp><p:txBody><a:p><a:r><a:t>Elektrik Akımı</a:t></a:r></a:p></p:txBody></p:sp>
      <p:sp><p:txBody><a:p><a:r><a:t>Amper: Elektrik akımı şiddetinin SI birimidir.</a:t></a:r></a:p></p:txBody></p:sp>
    </p:spTree></p:cSld>
  </p:sld>`;

  const slide2 = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
  <p:sld xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">
    <p:cSld><p:spTree>
      <p:sp><p:txBody><a:p><a:r><a:t>Ohm Yasası</a:t></a:r></a:p></p:txBody></p:sp>
      <p:sp><p:txBody><a:p><a:r><a:t>Potansiyel farkının akıma oranı direnci verir.</a:t></a:r></a:p></p:txBody></p:sp>
    </p:spTree></p:cSld>
  </p:sld>`;

  const slide10 = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
  <p:sld xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">
    <p:cSld><p:spTree>
      <p:sp><p:txBody><a:p><a:r><a:t>Kısa Devre</a:t></a:r></a:p></p:txBody></p:sp>
      <p:sp><p:txBody><a:p><a:r><a:t>Akımın dirençsiz yolu seçmesiyle kısa devre oluşur.</a:t></a:r></a:p></p:txBody></p:sp>
    </p:spTree></p:cSld>
  </p:sld>`;

  const notes1 = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
  <p:notes xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">
    <p:cSld><p:spTree>
      <p:sp><p:txBody><a:p><a:r><a:t>Ampermetre devreye seri bağlanır.</a:t></a:r></a:p></p:txBody></p:sp>
    </p:spTree></p:cSld>
  </p:notes>`;

  return zipSync({
    'ppt/slides/slide10.xml': strToU8(slide10),
    'ppt/slides/slide1.xml': strToU8(slide1),
    'ppt/slides/slide2.xml': strToU8(slide2),
    'ppt/notesSlides/notesSlide1.xml': strToU8(notes1),
    'ppt/media/photo1.jpg': new Uint8Array([9, 8, 7]),
  });
}

describe('officeReader (.docx & .pptx offline extraction)', () => {
  it('extracts Word headings, bullet items, and paragraphs from .docx archives', () => {
    const res = extractDocxFromBytes(makeDocxZip(), 'biyoloji.docx');
    expect(res.kind).toBe('docx');
    expect(res.text).toContain('# Hücre ve Organeller');
    expect(res.text).toContain('- Ribozom: Protein sentezinin gerçekleştiği zarsız organeldir.');
    expect(res.text).toContain('Mitokondri');
    expect(res.unitCount).toBe(3);
  });

  it('extracts slides in numeric order (1, 2, 10) with speaker notes from .pptx archives', () => {
    const res = extractPptxFromBytes(makePptxZip(), 'fizik.pptx');
    expect(res.kind).toBe('pptx');
    expect(res.unitCount).toBe(3);

    const idx1 = res.text.indexOf('## Slayt 1: Elektrik Akımı');
    const idx2 = res.text.indexOf('## Slayt 2: Ohm Yasası');
    const idx10 = res.text.indexOf('## Slayt 10: Kısa Devre');

    expect(idx1).toBeGreaterThanOrEqual(0);
    expect(idx2).toBeGreaterThan(idx1);
    expect(idx10).toBeGreaterThan(idx2);
    expect(res.text).toContain('Konuşmacı notu: Ampermetre devreye seri bağlanır.');
  });

  it('rejects legacy binary .doc / .ppt files with clear Turkish guidance', async () => {
    const fakeOldFile = new File(['old binary'], 'eski-ders.ppt', {
      type: 'application/vnd.ms-powerpoint',
    });
    await expect(extractOfficeFile(fakeOldFile)).rejects.toThrow(/\.docx ya da \.pptx/i);
  });

  it('throws clear Turkish error on corrupted archive bytes', () => {
    const garbage = new Uint8Array([0, 1, 2, 3, 4, 5]);
    expect(() => extractDocxFromBytes(garbage, 'bozuk.docx')).toThrow(/Geçersiz \.docx/i);
    expect(() => extractPptxFromBytes(garbage, 'bozuk.pptx')).toThrow(/Geçersiz \.pptx/i);
  });
});
