import React, { useState } from 'react';
import { SAMPLE_LESSON_METAS, type SampleLessonMeta } from '../data/sampleMeta';
import { THEMES, type ThemeId } from '../types/study';
import {
  BoltIcon,
  CheckIcon,
  ClipboardIcon,
  CodeIcon,
  DownloadIcon,
  InfinityIcon,
  LayersIcon,
  LockIcon,
  NoteIcon,
  PaletteIcon,
  ShieldIcon,
  SparkIcon,
} from './Icons';

interface LandingPageProps {
  theme: ThemeId;
  onThemeChange: (theme: ThemeId) => void;
  lowRam: boolean;
  onToggleLowRam: () => void;
  savedDeckCount: number;
  onOpenWorkbench: () => void;
  onStartWithSample: (sample: SampleLessonMeta) => void;
}

type PreviewTab = 'summary' | 'card' | 'quiz';

export const LandingPage: React.FC<LandingPageProps> = ({
  theme,
  onThemeChange,
  lowRam,
  onToggleLowRam,
  savedDeckCount,
  onOpenWorkbench,
  onStartWithSample,
}) => {
  const [selectedSampleId, setSelectedSampleId] = useState(SAMPLE_LESSON_METAS[0]!.id);
  const [previewTab, setPreviewTab] = useState<PreviewTab>('card');
  const [previewFlipped, setPreviewFlipped] = useState(false);

  const selectedSample =
    SAMPLE_LESSON_METAS.find((item) => item.id === selectedSampleId) ?? SAMPLE_LESSON_METAS[0]!;

  return (
    <main id="main-content" className="landing-main">
      {/* HERO: Dot-grid backdrop + mtal.bozkiredu.org two-column composition */}
      <section className="landing-hero" aria-labelledby="hero-heading">
        <div className="landing-container hero-grid">
          <div className="hero-copy">
            <div className="hero-eyebrow-row">
              <span className="hero-status-pill">
                <span className="hero-status-dot" aria-hidden="true" />
                <span>Açık kaynak · %100 ücretsiz · Çevrimdışı PWA</span>
              </span>
            </div>

            <h1 id="hero-heading" className="hero-title">
              PDF ve ders notlarını <em>anında özet, kart</em> ve teste dönüştür.
            </h1>

            <p className="hero-lead">
              Öğrenciler için, öğrenciler tarafından hazırlandı. PDF, Word (.docx), PowerPoint (.pptx),
              Markdown ve düz metin notlarını tek yerde özete, FSRS-5 bilgi kartına, mini teste ve A4
              çalışma kâğıdına çevir; abonelik ve reklam yok.{' '}
              <strong>Verin cihazından asla ayrılmaz.</strong>
            </p>

            <div className="quickstart-card">
              <div className="quickstart-head">
                <h2 className="quickstart-title">Hemen başla</h2>
                <span className="mono-pill" translate="no">
                  IndexedDB · sunucusuz
                </span>
              </div>

              <div className="stack-sm">
                <span className="field-label">Hazır Türkçe ders notu seç veya kendi PDF&apos;ini yükle</span>
                <div className="quickstart-samples" role="group" aria-label="Hazır ders notu seçimi">
                  {SAMPLE_LESSON_METAS.map((sample) => (
                    <button
                      key={sample.id}
                      type="button"
                      className="quickstart-sample-btn"
                      aria-pressed={selectedSample.id === sample.id}
                      onClick={() => setSelectedSampleId(sample.id)}
                    >
                      {sample.shortLabel}
                    </button>
                  ))}
                </div>
              </div>

              <div className="quickstart-actions">
                <button
                  type="button"
                  className="btn btn-primary btn-lg"
                  onClick={() => onStartWithSample(selectedSample)}
                >
                  Seçili dersle başla
                </button>
                <button type="button" className="btn btn-lg" onClick={onOpenWorkbench}>
                  {savedDeckCount > 0 ? `Çalışma masasına dön (${savedDeckCount})` : 'Boş masayı aç'}
                </button>
              </div>

              <p className="quickstart-foot">
                Hesap açmadan doğrudan çalışmaya başlayabilir, dilediğin zaman kendi PDF / .md / .txt
                notlarını sürükleyip bırakabilirsin.
              </p>
            </div>
          </div>

          {/* Interactive macOS-style Live Preview Window */}
          <div className="preview-window" aria-label="Etkileşimli çalışma masası önizlemesi">
            <div className="preview-chrome">
              <div className="inline-row" style={{ gap: '0.6rem', minWidth: 0 }}>
                <span className="preview-dots" aria-hidden="true">
                  <span className="preview-dot" />
                  <span className="preview-dot preview-dot-solid" />
                </span>
                <span className="preview-path" translate="no">
                  9. Sınıf / Biyoloji / Hücre ve Organeller
                </span>
              </div>
              <span className="mono-pill">Canlı Önizleme</span>
            </div>

            <div className="preview-tabs" role="tablist" aria-label="Önizleme modları">
              <button
                type="button"
                role="tab"
                className="preview-tab-btn"
                aria-selected={previewTab === 'summary'}
                onClick={() => setPreviewTab('summary')}
              >
                Okuma Özeti
              </button>
              <button
                type="button"
                role="tab"
                className="preview-tab-btn"
                aria-selected={previewTab === 'card'}
                onClick={() => setPreviewTab('card')}
              >
                3D Bilgi Kartı
              </button>
              <button
                type="button"
                role="tab"
                className="preview-tab-btn"
                aria-selected={previewTab === 'quiz'}
                onClick={() => setPreviewTab('quiz')}
              >
                Mini Test
              </button>
            </div>

            <div className="preview-body">
              {previewTab === 'summary' && (
                <>
                  <span className="preview-kicker">Bölüm 02 / 04 · Zarsız Organeller</span>
                  <h3 className="preview-heading">Ribozom ve Protein Sentezi</h3>
                  <p className="preview-text">
                    Tüm canlı hücrelerde ortak olarak bulunan ribozom, rRNA ve protein yapılı iki alt
                    birimden oluşur. Prokaryot ve ökaryot hücrelerde protein sentezini yürütür.
                  </p>
                  <div className="preview-code-box" translate="no">
                    Kavram: Ribozom · Sentrozom · Mitokondri<br />
                    Çıktı : 4 bölüm · 12 kart · 8 test sorusu
                  </div>
                  <div className="preview-callout">
                    <strong>Çevrimdışı motor:</strong> API anahtarı olmadan Türkçe tanımları ayrıştırır ve
                    kavram çipleriyle filtreler.
                  </div>
                </>
              )}

              {previewTab === 'card' && (
                <>
                  <span className="preview-kicker">FSRS-5 + Leitner Kutu 1 · Çevirmek için karta dokun</span>
                  <button
                    type="button"
                    className={`preview-mini-card ${previewFlipped ? 'preview-mini-card-flipped' : ''}`}
                    aria-pressed={previewFlipped}
                    aria-label={
                      previewFlipped
                        ? 'Önizleme kartının ön yüzünü göster'
                        : 'Önizleme kartını çevir ve cevabı gör'
                    }
                    onClick={() => setPreviewFlipped((prev) => !prev)}
                  >
                    <span className="card-face-label">
                      <span>{previewFlipped ? 'Cevap (Arka yüz)' : 'Boşluk doldurma (Ön yüz)'}</span>
                      <span className="kbd-cap" translate="no">
                        Space
                      </span>
                    </span>
                    <span className="card-face-body" style={{ fontSize: '1rem' }}>
                      {previewFlipped
                        ? 'Ribozom: rRNA ve protein yapılı iki alt birimden oluşur; tüm canlı hücrelerde protein sentezini yürütür.'
                        : 'Boşluğu doldur: […] tüm canlı hücrelerde ortak olarak bulunan, protein sentezinin gerçekleştiği en küçük organeldir.'}
                    </span>
                    <span className="card-face-label">
                      <span>Tekrar: 10 dk · Zor: 12 sa · İyi: 3 gün · Kolay: 16 gün</span>
                    </span>
                  </button>
                </>
              )}

              {previewTab === 'quiz' && (
                <>
                  <span className="preview-kicker">Süreli Mini Test · Soru 01 / 08</span>
                  <h3 className="preview-heading">
                    Lizozom zarının parçalanmasıyla hücrenin kendi kendini sindirmesine ne ad verilir?
                  </h3>
                  <div className="preview-code-box">
                    A) Otoliz  (Doğru)<br />
                    B) Kontraktil koful<br />
                    C) Stroma<br />
                    D) Krista
                  </div>
                  <div className="preview-callout">
                    <strong>Otomatik tekrar destesi:</strong> Yanlış işaretlenen her soru bilgi kartlarına
                    anında eklenir.
                  </div>
                </>
              )}
            </div>

            <div className="preview-stats" aria-label="Öne çıkan metrikler">
              <div className="preview-stat-cell">
                <strong>3</strong>
                <span>Hazır Ders</span>
              </div>
              <div className="preview-stat-cell">
                <strong>7</strong>
                <span>Okuma Teması</span>
              </div>
              <div className="preview-stat-cell">
                <strong>FSRS-5</strong>
                <span>Tekrar Motoru</span>
              </div>
              <div className="preview-stat-cell">
                <strong>%0</strong>
                <span>Sunucu Yükü</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 1: 4-column Value Cards */}
      <section className="landing-section" aria-labelledby="values-heading">
        <div className="landing-container">
          <div className="landing-section-head">
            <h2 id="values-heading" className="landing-h2">
              Öğrenciler için, <em>öğrenciler tarafından</em>
            </h2>
            <p className="landing-sub">
              BozkırEdu Not ticari bir abonelik aracı değildir. Ücretsiz, reklamsız, açık kaynaklı ve
              dosyalarına dokunmayan bağımsız bir çalışma alanıdır.
            </p>
          </div>

          <div className="four-col-grid">
            <article className="value-card">
              <span className="icon-badge-solid">
                <InfinityIcon size={17} />
              </span>
              <h3 className="card-title">Sınırsız ve %100 Bedava</h3>
              <p className="card-desc">
                Sayfa sınırı, günlük kart kotası, reklam ya da kredi kartı yok. PDF ve metin ders notlarını
                istediğin kadar işleyebilirsin.
              </p>
            </article>

            <article className="value-card">
              <span className="icon-badge-solid">
                <LockIcon size={17} />
              </span>
              <h3 className="card-title">Verin Bilgisayarından Ayrılmaz</h3>
              <p className="card-desc">
                Sunucu, takip çerezi veya harici veritabanı yok. Yüklediğin PDF ve desteler yalnızca senin
                cihazındaki tarayıcı deposunda saklanır.
              </p>
            </article>

            <article className="value-card">
              <span className="icon-badge-solid">
                <CodeIcon size={17} />
              </span>
              <h3 className="card-title">Açık Kaynak ve Şeffaf</h3>
              <p className="card-desc">
                MIT lisanslı kaynak kodu, çevrimdışı yerel Türkçe ayrıştırıcısı ve şeffaf FSRS-5
                zamanlayıcısı ile her adım incelenebilir.
              </p>
            </article>

            <article className="value-card">
              <span className="icon-badge-solid">
                <ShieldIcon size={17} />
              </span>
              <h3 className="card-title">Veri Tamamen Senin</h3>
              <p className="card-desc">
                Destelerini tek tıkla <code translate="no">.json</code> yedeğiyle birleştir, Anki uyumlu{' '}
                <code translate="no">.tsv</code> olarak aktar veya Markdown özeti indir.
              </p>
            </article>
          </div>
        </div>
      </section>

      {/* SECTION 2: 3x2 Numbered Feature Grid (01-06) */}
      <section id="nasil-calisir" className="landing-section landing-section-subtle" aria-labelledby="features-heading">
        <div className="landing-container">
          <div className="landing-section-head">
            <h2 id="features-heading" className="landing-h2">
              Sıkmayan <em>çalışma modları</em>
            </h2>
            <p className="landing-sub">
              Ders notlarını pasif okumaktan çıkarıp aktif tekrar, boşluk doldurma ve süreli test akışına
              dönüştüren altı temel araç.
            </p>
          </div>

          <div className="six-card-grid">
            <article className="feature-card">
              <div className="feature-card-top">
                <span className="icon-badge-soft">
                  <NoteIcon size={16} />
                </span>
                <span className="feature-index">01</span>
              </div>
              <h3 className="card-title">Çevrimdışı PDF, Word ve Slayt Okuma</h3>
              <p className="card-desc">
                PDF, <code translate="no">.docx</code> ve <code translate="no">.pptx</code> dosyaları
                yalnızca seçildiğinde tarayıcıda tembel yüklenerek yerel olarak ayrıştırılır.
              </p>
            </article>

            <article className="feature-card">
              <div className="feature-card-top">
                <span className="icon-badge-soft">
                  <LayersIcon size={16} />
                </span>
                <span className="feature-index">02</span>
              </div>
              <h3 className="card-title">Okuma Özeti ve Kavram Filtresi</h3>
              <p className="card-desc">
                Başlık hiyerarşisi, anahtar kavram çipleriyle anında vurgulama ve{' '}
                <code translate="no">A- / A / A+</code> metin boyutu denetimi.
              </p>
            </article>

            <article className="feature-card">
              <div className="feature-card-top">
                <span className="icon-badge-soft">
                  <CheckIcon size={16} />
                </span>
                <span className="feature-index">03</span>
              </div>
              <h3 className="card-title">3D FSRS-5 ve Leitner Kartları</h3>
              <p className="card-desc">
                <span className="kbd-cap" translate="no">Space</span> ile kartı çevir,{' '}
                <span className="kbd-cap" translate="no">1–4</span> tuşlarıyla Tekrar, Zor, İyi, Kolay
                puanla; kartları düzenle veya yenisini ekle.
              </p>
            </article>

            <article className="feature-card">
              <div className="feature-card-top">
                <span className="icon-badge-soft">
                  <BoltIcon size={16} />
                </span>
                <span className="feature-index">04</span>
              </div>
              <h3 className="card-title">Süreli Mini Test ve Tekrar Destesi</h3>
              <p className="card-desc">
                Çeldiricili çoktan seçmeli sorularla deneme çöz, kaynak cümle açıklamasını gör; yanlışların
                otomatik olarak tekrar destesine düşsün.
              </p>
            </article>

            <article className="feature-card">
              <div className="feature-card-top">
                <span className="icon-badge-soft">
                  <SparkIcon size={16} />
                </span>
                <span className="feature-index">05</span>
              </div>
              <h3 className="card-title">Ücretsiz OpenRouter ve Yerel Ollama</h3>
              <p className="card-desc">
                İsteğe bağlı <code translate="no">openrouter/free</code>, Nemotron, Gemma 4 modelleri veya{' '}
                <code translate="no">localhost:11434</code> Ollama desteği; 429 sınırında yerel kurtarma.
              </p>
            </article>

            <article className="feature-card">
              <div className="feature-card-top">
                <span className="icon-badge-soft">
                  <ClipboardIcon size={16} />
                </span>
                <span className="feature-index">06</span>
              </div>
              <h3 className="card-title">Kopyalanabilir AI İstemi Köprüsü</h3>
              <p className="card-desc">
                API anahtarı girmeden seçili PDF metnini ve JSON şemasını tek tıkla kopyala; dış AI&apos;dan
                aldığın JSON çıktısını yapıştırıp desteye çevir.
              </p>
            </article>
          </div>
        </div>
      </section>

      {/* SECTION 3: 4-col Control Cards + Live Theme Switcher + Inverted CTA Banner */}
      <section className="landing-section" aria-labelledby="control-heading">
        <div className="landing-container">
          <div className="landing-section-head">
            <h2 id="control-heading" className="landing-h2">
              Senin cihazında, <em>senin kontrolünde</em>
            </h2>
            <p className="landing-sub">
              Kendi PDF ders notlarını ekle, 7 monokrom temadan birini seç, düşük RAM moduyla okul
              bilgisayarında bile sıfır kasma ile çalış.
            </p>
          </div>

          <div className="four-col-grid">
            <article className="value-card">
              <span className="icon-badge-solid">
                <NoteIcon size={16} />
              </span>
              <h3 className="card-title">3 Hazır MEB Ders Notu</h3>
              <p className="card-desc">
                9. Sınıf Hücre/Organeller, 10. Sınıf Elektrik Akımı ve 11. Sınıf Osmanlı Diplomasisi tek
                tıkla denenebilir.
              </p>
            </article>

            <article className="value-card">
              <span className="icon-badge-solid">
                <DownloadIcon size={16} />
              </span>
              <h3 className="card-title">A4 Çalışma Kâğıdı, JSON ve Anki</h3>
              <p className="card-desc">
                Cevap anahtarı son sayfada tek tıkla A4 PDF yazdır; destelerini JSON, Anki TSV veya
                Markdown olarak indir.
              </p>
            </article>

            <article className="value-card">
              <span className="icon-badge-solid">
                <PaletteIcon size={16} />
              </span>
              <h3 className="card-title">7 Özel Okuma Teması</h3>
              <p className="card-desc">
                Saf Beyaz, Saf Siyah OLED, Sıcak Kâğıt, Mürekkep Gri, Arşiv Sepya, Defter Yeşili ve Yüksek
                Kontrast.
              </p>
            </article>

            <article className="value-card">
              <span className="icon-badge-solid">
                <BoltIcon size={16} />
              </span>
              <h3 className="card-title">Düşük RAM ve Hız Modu</h3>
              <p className="card-desc">
                Üst bardan animasyonları, 3D çevirmeyi ve cam bulanıklığını tek tıkla kapat; eski
                cihazlarda akıcı çalış.
              </p>
            </article>
          </div>

          <div className="theme-showcase-panel">
            <div className="quickstart-head">
              <h3 className="card-title">Temaları canlı dene</h3>
              <span className="mono-pill">Anında önizleme</span>
            </div>
            <div className="theme-showcase" role="group" aria-label="Canlı tema önizlemesi">
              {THEMES.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className="theme-swatch-btn"
                  aria-pressed={theme === item.id}
                  onClick={() => onThemeChange(item.id)}
                >
                  <span
                    className="swatch-dot"
                    aria-hidden="true"
                    style={{ backgroundColor: item.bgHex, borderColor: item.inkHex }}
                  />
                  <span>{item.label}</span>
                </button>
              ))}

              <button
                type="button"
                className={`theme-swatch-btn ${lowRam ? 'btn-active' : ''}`}
                aria-pressed={lowRam}
                onClick={onToggleLowRam}
              >
                <BoltIcon size={14} />
                <span>{lowRam ? 'Düşük RAM: Açık' : 'Düşük RAM'}</span>
              </button>
            </div>
          </div>

          {/* Inverted High-Contrast CTA Banner (mtal.bozkiredu.org signature) */}
          <div className="inverted-cta-banner">
            <div className="inverted-cta-copy">
              <img
                src="/bozkiredu-icon.png"
                alt="BozkırEdu logosu"
                width={44}
                height={44}
                className="brand-cta-icon"
              />
              <div>
                <h2 className="inverted-cta-title">Tamamen ücretsiz ve sınırsız, hemen başla</h2>
                <p className="inverted-cta-sub">
                  PDF dosyanı bırak veya hazır ders notlarından birini seç; hiçbir veri sunucuya
                  gönderilmeden özet, bilgi kartı ve test anında açılsın.
                </p>
              </div>
            </div>

            <div className="inverted-cta-actions">
              <button
                type="button"
                className="btn btn-inv-primary btn-lg"
                onClick={onOpenWorkbench}
              >
                Çalışma masasını aç
              </button>
              <button
                type="button"
                className="btn btn-inv-outline"
                onClick={() => onStartWithSample(SAMPLE_LESSON_METAS[0]!)}
              >
                9. Sınıf Biyoloji ile dene
              </button>
            </div>
          </div>

          <div className="ecosystem-bar">
            <span>
              Bu platform <strong translate="no">bozkiredu.org</strong> ekosistemi için geliştirildi.
            </span>
            <span translate="no">MIT · %100 Yerel ve Çevrimdışı</span>
          </div>
        </div>
      </section>
    </main>
  );
};

export default LandingPage;
