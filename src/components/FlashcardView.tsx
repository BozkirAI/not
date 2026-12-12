import React, { useEffect, useMemo, useState } from 'react';
import { isCardDue, previewIntervalLabel } from '../lib/fsrs';
import type { Flashcard, Rating } from '../types/study';

interface FlashcardViewProps {
  cards: Flashcard[];
  onRateCard: (cardId: string, rating: Rating) => void;
  onSaveCard: (card: { id?: string; front: string; back: string; hint?: string; kind: 'cloze' | 'qa' | 'retry' }) => void;
  onDeleteCard: (cardId: string) => void;
}

const RATING_LABELS: Array<{ rating: Rating; label: string; keyCap: string }> = [
  { rating: 1, label: 'Tekrar', keyCap: '1' },
  { rating: 2, label: 'Zor', keyCap: '2' },
  { rating: 3, label: 'İyi', keyCap: '3' },
  { rating: 4, label: 'Kolay', keyCap: '4' },
];

export const FlashcardView: React.FC<FlashcardViewProps> = ({
  cards,
  onRateCard,
  onSaveCard,
  onDeleteCard,
}) => {
  const [filterMode, setFilterMode] = useState<'all' | 'due' | 'retry'>('all');
  const [cursor, setCursor] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [editorMode, setEditorMode] = useState<'closed' | 'create' | 'edit'>('closed');
  const [frontDraft, setFrontDraft] = useState('');
  const [backDraft, setBackDraft] = useState('');
  const [hintDraft, setHintDraft] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);

  const visibleCards = useMemo(() => {
    const now = Date.now();
    if (filterMode === 'due') return cards.filter((c) => isCardDue(c.fsrs, now));
    if (filterMode === 'retry') return cards.filter((c) => c.kind === 'retry' || c.fsrs.lapses > 0);
    return cards;
  }, [cards, filterMode]);

  const dueCount = useMemo(() => cards.filter((c) => isCardDue(c.fsrs)).length, [cards]);
  const retryCount = useMemo(
    () => cards.filter((c) => c.kind === 'retry' || c.fsrs.lapses > 0).length,
    [cards]
  );

  const safeIndex = visibleCards.length > 0 ? Math.min(cursor, visibleCards.length - 1) : 0;
  const activeCard = visibleCards[safeIndex] ?? null;

  useEffect(() => {
    setIsFlipped(false);
    setConfirmDelete(false);
  }, [activeCard?.id, filterMode]);

  // Keyboard shortcuts: Space flips card, 1-4 rates when flipped
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (editorMode !== 'closed' || !activeCard) return;
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }

      if (event.code === 'Space') {
        event.preventDefault();
        setIsFlipped((prev) => !prev);
      } else if (isFlipped && (event.key === '1' || event.key === '2' || event.key === '3' || event.key === '4')) {
        event.preventDefault();
        const rating = Number(event.key) as Rating;
        onRateCard(activeCard.id, rating);
        setIsFlipped(false);
        setCursor((prev) => (prev + 1 < visibleCards.length ? prev + 1 : 0));
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeCard, editorMode, isFlipped, onRateCard, visibleCards.length]);

  const openCreateEditor = () => {
    setFrontDraft('');
    setBackDraft('');
    setHintDraft('');
    setEditorMode('create');
  };

  const openEditEditor = () => {
    if (!activeCard) return;
    setFrontDraft(activeCard.front);
    setBackDraft(activeCard.back);
    setHintDraft(activeCard.hint ?? '');
    setEditorMode('edit');
  };

  const handleSaveEditor = (e: React.FormEvent) => {
    e.preventDefault();
    if (!frontDraft.trim() || !backDraft.trim()) return;
    onSaveCard({
      id: editorMode === 'edit' ? activeCard?.id : undefined,
      front: frontDraft.trim(),
      back: backDraft.trim(),
      hint: hintDraft.trim() || undefined,
      kind: editorMode === 'edit' && activeCard ? activeCard.kind : 'qa',
    });
    setEditorMode('closed');
  };

  const handleRate = (rating: Rating) => {
    if (!activeCard) return;
    onRateCard(activeCard.id, rating);
    setIsFlipped(false);
    setCursor((prev) => (prev + 1 < visibleCards.length ? prev + 1 : 0));
  };

  return (
    <section aria-label="Bilgi kartları çalışması">
      <div className="cards-toolbar">
        <div className="inline-row" role="group" aria-label="Kart filtresi">
          <button
            type="button"
            className="chip-btn"
            aria-pressed={filterMode === 'all'}
            onClick={() => {
              setFilterMode('all');
              setCursor(0);
            }}
          >
            Tümü ({cards.length})
          </button>
          <button
            type="button"
            className="chip-btn"
            aria-pressed={filterMode === 'due'}
            onClick={() => {
              setFilterMode('due');
              setCursor(0);
            }}
          >
            Tekrar zamanı ({dueCount})
          </button>
          <button
            type="button"
            className="chip-btn"
            aria-pressed={filterMode === 'retry'}
            onClick={() => {
              setFilterMode('retry');
              setCursor(0);
            }}
          >
            Tekrar destesi ({retryCount})
          </button>
        </div>

        <button type="button" className="btn btn-sm" onClick={openCreateEditor}>
          Yeni kart ekle
        </button>
      </div>

      {editorMode !== 'closed' && (
        <form className="card-editor-box" onSubmit={handleSaveEditor}>
          <h3 className="panel-heading">
            {editorMode === 'create' ? 'Yeni bilgi kartı oluştur' : 'Kartı düzenle'}
          </h3>
          <label className="field-label" htmlFor="card-front-input">
            Ön yüz (soru veya boşluklu cümle)
            <textarea
              id="card-front-input"
              className="textarea-control"
              style={{ minHeight: '78px' }}
              value={frontDraft}
              onChange={(e) => setFrontDraft(e.target.value)}
              required
            />
          </label>
          <label className="field-label" htmlFor="card-back-input">
            Arka yüz (cevap)
            <textarea
              id="card-back-input"
              className="textarea-control"
              style={{ minHeight: '78px' }}
              value={backDraft}
              onChange={(e) => setBackDraft(e.target.value)}
              required
            />
          </label>
          <label className="field-label" htmlFor="card-hint-input">
            Bölüm / ipucu (isteğe bağlı)
            <input
              id="card-hint-input"
              type="text"
              className="text-input"
              value={hintDraft}
              onChange={(e) => setHintDraft(e.target.value)}
            />
          </label>
          <div className="inline-row">
            <button type="submit" className="btn btn-primary btn-sm">
              Kaydet
            </button>
            <button type="button" className="btn btn-sm" onClick={() => setEditorMode('closed')}>
              Vazgeç
            </button>
          </div>
        </form>
      )}

      {!activeCard ? (
        <div className="empty-box">
          <p>
            {filterMode === 'due'
              ? 'Şu an tekrar zamanı gelmiş kart kalmadı. Tüm kartları gözden geçirmek için Tümü sekmesine geçebilirsiniz.'
              : filterMode === 'retry'
                ? 'Tekrar destesinde henüz kart yok. Mini testte yanlış yaptığınız sorular buraya otomatik eklenir.'
                : 'Bu destede henüz bilgi kartı bulunmuyor. Yeni kart ekleyebilir veya nottan kart üretebilirsiniz.'}
          </p>
        </div>
      ) : (
        <>
          <div className="card-meta-bar">
            <div className="inline-row">
              <span className="tag-pill">
                Kart {safeIndex + 1} / {visibleCards.length}
              </span>
              <span className="tag-pill">Leitner Kutu {activeCard.fsrs.leitnerBox}</span>
              <span className="tag-pill">
                FSRS Kararlılık: {activeCard.fsrs.stability.toFixed(1)}g
              </span>
              {activeCard.kind === 'retry' && <span className="tag-pill">Testten tekrar</span>}
            </div>
            <div className="inline-row">
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => setCursor((prev) => (prev - 1 + visibleCards.length) % visibleCards.length)}
                disabled={visibleCards.length <= 1}
              >
                Önceki
              </button>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => setCursor((prev) => (prev + 1) % visibleCards.length)}
                disabled={visibleCards.length <= 1}
              >
                Sonraki
              </button>
            </div>
          </div>

          <div className="card-stage">
            <button
              type="button"
              className={`flashcard-button ${isFlipped ? 'is-flipped' : ''}`}
              onClick={() => setIsFlipped((prev) => !prev)}
              aria-pressed={isFlipped}
              aria-label={isFlipped ? 'Kartın ön yüzünü göster' : 'Kartı çevir ve cevabı göster'}
            >
              <span className="card-face card-face-front">
                <span className="card-face-label">
                  <span>{activeCard.kind === 'cloze' ? 'Boşluk doldurma' : 'Soru'}</span>
                  <span>
                    Çevirmek için tıkla veya <span className="kbd-cap" translate="no">Space</span>
                  </span>
                </span>
                <span className="card-face-body">{activeCard.front}</span>
                <span className="card-face-label">
                  <span>{activeCard.hint ? `Bölüm: ${activeCard.hint}` : ''}</span>
                  <span>Ön yüz</span>
                </span>
              </span>

              <span className="card-face card-face-back">
                <span className="card-face-label">
                  <span>Cevap</span>
                  <span>Arka yüz</span>
                </span>
                <span className="card-face-body">{activeCard.back}</span>
                {activeCard.sourceSentence ? (
                  <span className="card-source-note">Kaynak: {activeCard.sourceSentence}</span>
                ) : (
                  <span className="card-face-label">
                    <span>Tekrar için 1-4 tuşlarını kullanın</span>
                  </span>
                )}
              </span>
            </button>
          </div>

          <div className="rating-grid" role="group" aria-label="FSRS-5 tekrar puanlaması">
            {RATING_LABELS.map((item) => (
              <button
                key={item.rating}
                type="button"
                className="rating-btn"
                onClick={() => handleRate(item.rating)}
              >
                <span className="rating-title">
                  <span className="kbd-cap" translate="no">{item.keyCap}</span> {item.label}
                </span>
                <span className="rating-interval">
                  {previewIntervalLabel(activeCard.fsrs, item.rating)}
                </span>
              </button>
            ))}
          </div>

          <div className="inline-row">
            <button type="button" className="btn btn-sm" onClick={openEditEditor}>
              Kartı düzenle
            </button>
            {confirmDelete ? (
              <>
                <button
                  type="button"
                  className="btn btn-danger btn-sm"
                  onClick={() => {
                    onDeleteCard(activeCard.id);
                    setConfirmDelete(false);
                  }}
                >
                  Kartı kalıcı sil
                </button>
                <button type="button" className="btn btn-sm" onClick={() => setConfirmDelete(false)}>
                  Vazgeç
                </button>
              </>
            ) : (
              <button type="button" className="btn btn-sm" onClick={() => setConfirmDelete(true)}>
                Kartı sil
              </button>
            )}
          </div>
        </>
      )}
    </section>
  );
};
