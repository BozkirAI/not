import React, { useState } from 'react';
import type { ReaderSize, StudyDeck } from '../types/study';
import { DownloadIcon, PrinterIcon } from './Icons';

interface SummaryViewProps {
  deck: StudyDeck;
  readerSize: ReaderSize;
  onReaderSizeChange: (size: ReaderSize) => void;
  onExportMarkdown: () => void;
  onOpenWorksheet: () => void;
}

const SIZE_ORDER: ReaderSize[] = ['sm', 'md', 'lg', 'xl'];

function highlightTerm(text: string, term: string | null): React.ReactNode {
  if (!term) return text;
  const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const parts = text.split(new RegExp(`(${escaped})`, 'gi'));
  return parts.map((part, i) =>
    part.toLocaleLowerCase('tr-TR') === term.toLocaleLowerCase('tr-TR') ? (
      <mark key={i} className="highlight-mark">
        {part}
      </mark>
    ) : (
      part
    )
  );
}

export const SummaryView: React.FC<SummaryViewProps> = ({
  deck,
  readerSize,
  onReaderSizeChange,
  onExportMarkdown,
  onOpenWorksheet,
}) => {
  const [selectedConcept, setSelectedConcept] = useState<string | null>(null);

  const currentIdx = SIZE_ORDER.indexOf(readerSize);
  const decreaseSize = () => {
    const next = SIZE_ORDER[Math.max(0, currentIdx - 1)];
    if (next) onReaderSizeChange(next);
  };
  const increaseSize = () => {
    const next = SIZE_ORDER[Math.min(SIZE_ORDER.length - 1, currentIdx + 1)];
    if (next) onReaderSizeChange(next);
  };

  const filteredSections = selectedConcept
    ? deck.summary.sections
        .map((section) => ({
          ...section,
          bullets: section.bullets.filter((b) =>
            b.toLocaleLowerCase('tr-TR').includes(selectedConcept.toLocaleLowerCase('tr-TR'))
          ),
        }))
        .filter((section) => section.bullets.length > 0)
    : deck.summary.sections;

  return (
    <section aria-label="Okuma özeti">
      <div className="summary-toolbar">
        <div className="font-size-group" role="group" aria-label="Metin boyutu">
          <button
            type="button"
            className="font-size-btn"
            onClick={decreaseSize}
            disabled={currentIdx <= 0}
            aria-label="Metni küçült"
          >
            A-
          </button>
          <button
            type="button"
            className="font-size-btn"
            aria-pressed={readerSize === 'md'}
            onClick={() => onReaderSizeChange('md')}
            aria-label="Varsayılan metin boyutu"
          >
            A
          </button>
          <button
            type="button"
            className="font-size-btn"
            onClick={increaseSize}
            disabled={currentIdx >= SIZE_ORDER.length - 1}
            aria-label="Metni büyüt"
          >
            A+
          </button>
        </div>

        <div className="inline-row">
          <button type="button" className="btn btn-sm btn-icon-lead" onClick={onOpenWorksheet}>
            <PrinterIcon size={14} />
            <span>A4 Çalışma Kâğıdı</span>
          </button>
          <button type="button" className="btn btn-sm btn-icon-lead" onClick={onExportMarkdown}>
            <DownloadIcon size={14} />
            <span>Markdown (.md)</span>
          </button>
        </div>
      </div>

      <article className="summary-article">
        {deck.summary.overview && <p className="summary-overview">{deck.summary.overview}</p>}

        {deck.summary.keyConcepts.length > 0 && (
          <div>
            <h3 className="panel-heading" style={{ marginBottom: '0.5rem' }}>
              Anahtar kavramlar
            </h3>
            <div className="concept-bar" role="group" aria-label="Kavrama göre filtrele">
              {selectedConcept && (
                <button
                  type="button"
                  className="chip-btn"
                  onClick={() => setSelectedConcept(null)}
                >
                  Filtreyi temizle
                </button>
              )}
              {deck.summary.keyConcepts.map((concept) => {
                const active = selectedConcept === concept;
                return (
                  <button
                    key={concept}
                    type="button"
                    className="chip-btn"
                    aria-pressed={active}
                    onClick={() => setSelectedConcept(active ? null : concept)}
                  >
                    {concept}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {filteredSections.length === 0 ? (
          <div className="empty-box">
            <p>Seçilen kavrama ait madde bulunamadı. Filtreyi temizleyerek tüm özete dönebilirsiniz.</p>
          </div>
        ) : (
          filteredSections.map((section) => (
            <div key={section.id} className="summary-section">
              <h3 className="summary-section-heading">{section.heading}</h3>
              <ul className="summary-bullets">
                {section.bullets.map((bullet, idx) => (
                  <li key={`${section.id}-${idx}`}>{highlightTerm(bullet, selectedConcept)}</li>
                ))}
              </ul>
            </div>
          ))
        )}
      </article>
    </section>
  );
};
