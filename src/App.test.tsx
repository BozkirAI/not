import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { App } from './App';

describe('BozkırEdu Not App integration', () => {
  beforeEach(() => {
    window.history.replaceState({}, '', '/');
  });

  it('renders the landing page with interactive preview window, live themes, and quick-start sample launch', async () => {
    const user = userEvent.setup();
    render(<App />);

    // Landing hero renders with single H1
    expect(
      screen.getByRole('heading', {
        level: 1,
        name: /PDF ve ders notlarını anında özet, kart ve teste dönüştür/i,
      })
    ).toBeInTheDocument();

    // Flip interactive hero preview card & switch preview tabs
    const previewCard = screen.getByRole('button', { name: /Önizleme kartını çevir/i });
    expect(previewCard).toHaveAttribute('aria-pressed', 'false');
    await user.click(previewCard);
    expect(previewCard).toHaveAttribute('aria-pressed', 'true');

    await user.click(screen.getByRole('tab', { name: 'Mini Test' }));
    expect(screen.getByText(/Otomatik tekrar destesi/i)).toBeInTheDocument();

    // Switch theme live from landing swatch
    await user.click(screen.getByRole('button', { name: 'Sıcak Kâğıt' }));
    expect(document.documentElement.getAttribute('data-theme')).toBe('warm');

    // Pick 10. Fizik sample in quick-start card and launch into workbench
    await user.click(screen.getByRole('button', { name: '10. Fizik: Elektrik' }));
    await user.click(screen.getByRole('button', { name: /Seçili dersle başla/i }));
    expect(
      await screen.findByRole('heading', { level: 1, name: /Elektrik Akımı ve Devreler/i })
    ).toBeInTheDocument();
  });

  it('opens workbench, switches themes and low-RAM mode, and switches sample lessons', async () => {
    const user = userEvent.setup();
    window.history.replaceState({}, '', '/?gorunum=calisma');
    render(<App />);

    expect(
      await screen.findByRole('heading', { level: 1, name: /Hücre ve Organeller/i })
    ).toBeInTheDocument();

    const themeSelect = screen.getByLabelText('Tema seçimi');
    await user.selectOptions(themeSelect, 'oled');
    expect(document.documentElement.getAttribute('data-theme')).toBe('oled');

    const lowRamBtn = screen.getByRole('button', { name: /Düşük RAM/i });
    await user.click(lowRamBtn);
    expect(document.documentElement.getAttribute('data-motion')).toBe('reduced');

    await user.click(screen.getByRole('button', { name: /10\. Fizik: Elektrik/i }));
    expect(
      await screen.findByRole('heading', { level: 1, name: /Elektrik Akımı ve Devreler/i })
    ).toBeInTheDocument();
  });

  it('flips flashcard with Space, rates it with FSRS, and adds wrong quiz answers to retry deck', async () => {
    const user = userEvent.setup();
    window.history.replaceState({}, '', '/?gorunum=calisma');
    render(<App />);

    await screen.findByRole('heading', { level: 1, name: /Hücre ve Organeller/i });

    const cardsTab = screen.getAllByRole('tab', { name: /Bilgi kartları/i })[0]!;
    await user.click(cardsTab);

    const flipBtn = await screen.findByRole('button', { name: /Kartı çevir ve cevabı göster/i });
    expect(flipBtn).toHaveAttribute('aria-pressed', 'false');
    await user.keyboard(' ');
    expect(flipBtn).toHaveAttribute('aria-pressed', 'true');

    await user.click(screen.getByRole('button', { name: /3 İyi/i }));

    const quizTab = screen.getAllByRole('tab', { name: /Mini test/i })[0]!;
    await user.click(quizTab);

    await screen.findByText(/Soru 1 \//i);
    const optionButtons = screen.getAllByRole('button', { name: /^[A-D]\)/ });
    expect(optionButtons.length).toBe(4);

    let wrongTriggered = false;
    for (let q = 0; q < 4 && !wrongTriggered; q += 1) {
      const opts = screen.getAllByRole('button', { name: /^[A-D]\)/ });
      await user.click(opts[0]!);
      if (screen.queryByText(/tekrar kartlarına eklendi/i)) {
        wrongTriggered = true;
      } else {
        const nextBtn = screen.queryByRole('button', { name: /Sonraki soru/i });
        if (nextBtn) await user.click(nextBtn);
      }
    }
    expect(wrongTriggered).toBe(true);

    await user.click(cardsTab);
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Tekrar destesi \([1-9]/i })).toBeInTheDocument();
    });
  });

  it('imports a deck directly from pasted external AI JSON in the AI modal', async () => {
    const user = userEvent.setup();
    window.history.replaceState({}, '', '/?gorunum=calisma');
    render(<App />);
    await screen.findByRole('heading', { level: 1, name: /Hücre ve Organeller/i });

    await user.click(screen.getByRole('button', { name: /AI \/ İstem/i }));
    const copyTab = await screen.findByRole('tab', { name: /Kopyalanabilir istem/i });
    await user.click(copyTab);

    const jsonArea = screen.getByLabelText(/Dış AI'dan gelen JSON yanıtı/i);
    const sampleAiJson = JSON.stringify({
      title: 'Dış AI Kimya Destesi',
      summary: {
        overview: 'Atom modelleri kısa özeti.',
        keyConcepts: ['Proton', 'Nötron'],
        sections: [{ heading: 'Atom', bullets: ['Proton pozitif yüklüdür.'], terms: ['Proton'] }],
      },
      cards: [{ front: 'Proton yükü nedir?', back: 'Pozitif (+1)', kind: 'qa', tags: ['Atom'] }],
      questions: [
        {
          question: 'Pozitif yüklü tanecik hangisidir?',
          options: ['Proton', 'Elektron', 'Nötron', 'Foton'],
          correctIndex: 0,
          explanation: 'Proton +1 yüklüdür.',
          sourceSentence: 'Proton pozitif yüklüdür.',
          concept: 'Proton',
        },
      ],
    });

    await user.click(jsonArea);
    await user.paste(sampleAiJson);
    await user.click(screen.getByRole('button', { name: /JSON yanıtını desteye çevir/i }));

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Dış AI Kimya Destesi' })
    ).toBeInTheDocument();
  });

  it('opens printable A4 worksheet preview with answer key and section toggles', async () => {
    const user = userEvent.setup();
    window.history.replaceState({}, '', '/?gorunum=calisma');
    render(<App />);
    await screen.findByRole('heading', { level: 1, name: /Hücre ve Organeller/i });

    await user.click(screen.getByRole('button', { name: /A4 Çalışma Kâğıdı/i }));
    expect(
      await screen.findByRole('heading', { level: 2, name: /Cevap anahtarlı A4 çalışma kâğıdı/i })
    ).toBeInTheDocument();
    expect(screen.getAllByText(/Cevap Anahtarı/i).length).toBeGreaterThan(0);
    expect(screen.getByRole('button', { name: /A4 Yazdır \/ PDF Kaydet/i })).toBeEnabled();
  });
});
