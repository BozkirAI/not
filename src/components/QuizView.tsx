import React, { useEffect, useState } from 'react';
import type { QuizQuestion } from '../types/study';
import { CheckIcon, CloseIcon } from './Icons';

interface QuizViewProps {
  deckId: string;
  questions: QuizQuestion[];
  onWrongAnswer: (question: QuizQuestion) => void;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D', 'E'];

function formatSeconds(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export const QuizView: React.FC<QuizViewProps> = ({ deckId, questions, onWrongAnswer }) => {
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [elapsedSec, setElapsedSec] = useState(0);
  const [timerActive, setTimerActive] = useState(false);
  const [finished, setFinished] = useState(false);

  // Reset quiz state cleanly when active deck changes
  useEffect(() => {
    setIndex(0);
    setAnswers({});
    setElapsedSec(0);
    setTimerActive(false);
    setFinished(false);
  }, [deckId]);

  useEffect(() => {
    if (!timerActive || finished) return;
    const id = window.setInterval(() => {
      setElapsedSec((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerActive, finished]);

  if (questions.length === 0) {
    return (
      <div className="empty-box">
        <p>Bu destede henüz çoktan seçmeli soru yok. Daha uzun veya tanım içeren bir ders notundan yeni deste üretin.</p>
      </div>
    );
  }

  const currentQuestion = questions[Math.min(index, questions.length - 1)]!;
  const chosenIndex = answers[currentQuestion.id];
  const hasAnsweredCurrent = chosenIndex !== undefined;

  const answeredCount = Object.keys(answers).length;
  const correctCount = questions.filter((q) => answers[q.id] === q.correctIndex).length;
  const wrongCount = answeredCount - correctCount;

  const handleSelectOption = (optionIdx: number) => {
    if (hasAnsweredCurrent) return;
    if (!timerActive) setTimerActive(true);
    setAnswers((prev) => ({ ...prev, [currentQuestion.id]: optionIdx }));
    if (optionIdx !== currentQuestion.correctIndex) {
      onWrongAnswer(currentQuestion);
    }
  };

  const handleRestart = () => {
    setIndex(0);
    setAnswers({});
    setElapsedSec(0);
    setTimerActive(false);
    setFinished(false);
  };

  return (
    <section aria-label="Süreli mini test">
      <div className="quiz-topbar">
        <div className="inline-row">
          <span className="tag-pill">
            Soru {index + 1} / {questions.length}
          </span>
          <span className="tag-pill">Doğru: {correctCount}</span>
          <span className="tag-pill">Yanlış: {wrongCount}</span>
        </div>

        <div className="inline-row">
          <span className="quiz-timer" aria-label="Geçen süre">
            {formatSeconds(elapsedSec)}
          </span>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => setTimerActive((prev) => !prev)}
            disabled={finished}
          >
            {timerActive ? 'Duraklat' : 'Süreyi başlat'}
          </button>
          <button type="button" className="btn btn-sm" onClick={handleRestart}>
            Sıfırla
          </button>
        </div>
      </div>

      {finished ? (
        <div className="quiz-card stack-md" role="status" aria-live="polite">
          <h3 className="panel-heading">Mini test tamamlandı</h3>
          <p style={{ margin: 0 }}>
            {questions.length} sorudan {correctCount} doğru, {wrongCount} yanlış yaptınız. Süre:{' '}
            <strong>{formatSeconds(elapsedSec)}</strong>.
          </p>
          {wrongCount > 0 && (
            <p className="notice-banner notice-warn" style={{ margin: 0 }}>
              Yanlış işaretlenen {wrongCount} soru, Bilgi Kartları bölümündeki Tekrar destesine otomatik eklendi.
            </p>
          )}
          <div className="inline-row">
            <button type="button" className="btn btn-primary" onClick={handleRestart}>
              Testi tekrar çöz
            </button>
          </div>
        </div>
      ) : (
        <div className="quiz-card">
          <p className="quiz-question-text">{currentQuestion.question}</p>

          <div className="quiz-options" role="group" aria-label="Soru seçenekleri">
            {currentQuestion.options.map((option, optIdx) => {
              const isSelected = chosenIndex === optIdx;
              const isCorrectOption = optIdx === currentQuestion.correctIndex;
              let stateClass = '';
              let statusText = '';

              if (hasAnsweredCurrent) {
                if (isCorrectOption) {
                  stateClass = 'quiz-option-correct';
                  statusText = 'Doğru';
                } else if (isSelected) {
                  stateClass = 'quiz-option-wrong';
                  statusText = 'Yanlış';
                }
              }

              return (
                <button
                  key={`${currentQuestion.id}-opt-${optIdx}`}
                  type="button"
                  className={`quiz-option-btn ${stateClass}`}
                  disabled={hasAnsweredCurrent}
                  onClick={() => handleSelectOption(optIdx)}
                >
                  <span className="quiz-option-letter">{OPTION_LETTERS[optIdx] ?? optIdx + 1})</span>
                  <span style={{ flex: 1 }}>{option}</span>
                  {statusText && (
                    <span className="inline-row" style={{ gap: '0.25rem', fontSize: '0.8rem' }}>
                      {isCorrectOption ? <CheckIcon size={14} /> : <CloseIcon size={14} />}
                      <span>{statusText}</span>
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {hasAnsweredCurrent && (
            <div
              className={`quiz-feedback ${
                chosenIndex === currentQuestion.correctIndex ? 'notice-ok' : 'notice-err'
              }`}
              role="status"
              aria-live="polite"
            >
              <strong>
                {chosenIndex === currentQuestion.correctIndex
                  ? 'Doğru yanıt.'
                  : 'Yanlış yanıt. Bu soru tekrar kartlarına eklendi.'}
              </strong>
              <p style={{ margin: '0.35rem 0 0' }}>{currentQuestion.explanation}</p>
              {currentQuestion.sourceSentence && (
                <p style={{ margin: '0.35rem 0 0', fontSize: '0.84rem' }}>
                  Kaynak cümle: {currentQuestion.sourceSentence}
                </p>
              )}
            </div>
          )}

          <div className="inline-row" style={{ marginTop: '1rem', justifyContent: 'space-between' }}>
            <button
              type="button"
              className="btn btn-sm"
              disabled={index === 0}
              onClick={() => setIndex((prev) => Math.max(0, prev - 1))}
            >
              Önceki soru
            </button>

            {index + 1 < questions.length ? (
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => setIndex((prev) => Math.min(questions.length - 1, prev + 1))}
              >
                Sonraki soru
              </button>
            ) : (
              <button
                type="button"
                className="btn btn-primary btn-sm"
                disabled={answeredCount === 0}
                onClick={() => {
                  setFinished(true);
                  setTimerActive(false);
                }}
              >
                Testi bitir
              </button>
            )}
          </div>
        </div>
      )}
    </section>
  );
};
