<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./public/brand/bozkiredu-white.png" />
    <source media="(prefers-color-scheme: light)" srcset="./public/brand/bozkiredu-black.png" />
    <img alt="BozkırEdu" src="./public/brand/bozkiredu-black.png" width="320" />
  </picture>
</p>

# BozkırEdu Not

[![Canlı Uygulama](https://img.shields.io/badge/Canl%C4%B1-not.bozkiredu.org-000000?style=flat-square)](https://not.bozkiredu.org/)
[![Lisans: MIT](https://img.shields.io/badge/Lisans-MIT-000000?style=flat-square)](./LICENSE)
[![Çevrimdışı PWA](https://img.shields.io/badge/PWA-%25100%20%C3%87evrimd%C4%B1%C5%9F%C4%B1-141414?style=flat-square)](#temel-özellikler)
[![Başlangıç JS](https://img.shields.io/badge/Ba%C5%9Flang%C4%B1%C3%A7%20JS-%3C%2060%20kB%20gzip-141414?style=flat-square)](#performans-ve-mimari)
[![Sunucusuz](https://img.shields.io/badge/Veri-Yaln%C4%B1zca%20Taray%C4%B1c%C4%B1da-141414?style=flat-square)](#temel-özellikler)

PDF, Word (`.docx`), PowerPoint (`.pptx`), Markdown ve düz metin ders notlarını tarayıcı içinde çevrimdışı olarak okuma özetine, FSRS-5/Leitner bilgi kartlarına, süreli mini testlere ve cevap anahtarlı A4 çalışma kâğıdına dönüştüren ücretsiz, reklamsız, açık kaynak PWA aracı.

Canlı adres: https://not.bozkiredu.org/  
Geliştirici: Deniz Çınar Güven (BozkırAI / BozkırEdu)  
Lisans: [MIT](./LICENSE)

![BozkırEdu Not etkileşimli tanıtım ve çalışma masası önizlemesi](./docs/assets/demo.gif)

![BozkırEdu Not Ekran Görüntüsü (1440x900)](./docs/assets/preview.png)

## Temel özellikler

- Üyelik, reklam ve sunucu yok. Yüklediğiniz PDF, `.docx`, `.pptx`, `.md` ve `.txt` dosyaları tarayıcınızdan dışarı çıkmaz; desteler cihazdaki `IndexedDB` deposunda, tercihler ise `localStorage` alanında saklanır.
- Yerel ve tembel yüklenen dosya okuyucular: `pdfjs-dist` (yerel worker ile PDF sayfa aralığı seçimi) ve `fflate` tabanlı Office ayrıştırıcı (`.docx` başlık/paragraf/madde okuma ve `.pptx` sayısal slayt sırası + konuşmacı notları) yalnızca ilgili dosya seçildiğinde dinamik `import()` ile yüklenir.
- API anahtarsız Türkçe yerel motor: Metindeki tanımları (`nedir`, `denir`, `:`, `—`), başlıkları ve maddeleri ayrıştırarak madde madde özet, boşluk doldurmalı (Cloze) 3D bilgi kartları ve 4 şıklı çoktan seçmeli sorular üretir.
- Üç hazır MEB ders notu: 9. Sınıf Biyoloji (Hücre ve Organeller), 10. Sınıf Fizik (Elektrik Akımı ve Devreler) ve 11. Sınıf Tarih (17 ve 18. Yüzyılda Osmanlı Diplomasisi) tek tıkla denenebilir.
- BozkırEdu monokrom tasarım dili: Yerel `Plus Jakarta Sans Variable` ve `JetBrains Mono Variable` fontlarıyla 7 hazır tema (Saf Beyaz `#FFFFFF`, Saf Siyah OLED `#000000`, Sıcak Kâğıt `#FAF8F4`, Mürekkep Gri, Arşiv Sepya, Defter Yeşili, Yüksek Kontrast) ve animasyonları kapatan tek tıkla Düşük RAM modu bulunur.

## Çalışma modları ve A4 çalışma kâğıdı

1. Okuma özeti: Başlık hiyerarşisi, anahtar kavram çipleriyle anında filtreleme, `A- / A / A+` metin boyutu denetimi ve tek tıkla A4 çalışma kâğıdı önizlemesi.
2. 3D Bilgi kartları (FSRS-5 ve Leitner): `Space` tuşuyla kartı çevirme, `1` ile `4` tuşlarıyla Tekrar, Zor, İyi, Kolay puanlaması, kart düzenleme ve elle yeni kart ekleme.
3. Süreli mini test: Çeldiricili çoktan seçmeli sorularla deneme çözme, kaynak cümle açıklamasıyla anında dönüt alma ve yanlış soruların otomatik olarak tekrar destesine eklenmesi.
4. Cevap anahtarlı A4 çalışma kâğıdı (`@media print`): Öğrenci bilgi satırı, konu özeti, boşluk doldurma soruları, çoktan seçmeli test ve son sayfada ayrı cevap anahtarıyla koyu temada bile saf siyah-beyaz A4 PDF çıktısı.

## İsteğe bağlı ücretsiz AI ve kopyalanabilir istem

Uygulama varsayılan olarak çevrimdışı çalışır. İsterseniz üst çubuktaki **AI / İstem** penceresinden üç yöntemden birini kullanabilirsiniz:

1. OpenRouter ücretsiz modelleri: API anahtarı yalnızca `localStorage` içinde tutulur. `openrouter/free` (varsayılan), `nvidia/nemotron-3-ultra-550b-a55b:free`, `google/gemma-4-31b-it:free`, `google/gemma-4-26b-a4b-it:free` ve `nvidia/nemotron-3.5-lightning:free` yerleşik gelir; liste `GET https://openrouter.ai/api/v1/models` üzerinden canlı yenilenebilir ve özel model ID girilebilir.
2. Yerel Ollama: `http://localhost:11434` üzerinden bilgisayardaki yerel modellerle bağlantı kurar (tarayıcı erişimi için `OLLAMA_ORIGINS="*"` ayarı gerekir).
3. Kopyalanabilir AI istemi: API anahtarı girmek istemeyenler seçili PDF, Word, slayt veya ders metnini JSON şemasıyla birlikte tek tıkla panoya kopyalayıp dış bir sohbet aracından aldığı JSON çıktısını doğrudan desteye dönüştürebilir.

Uzun metinler otomatik parçalara (chunking) bölünür. Bozuk JSON veya HTTP `429` hız sınırı geldiğinde uygulama durmaz, Türkçe uyarı verir ve kalan bölümü yerel çevrimdışı motorla tamamlar.

## Dışa aktarma ve yedekleme

- `.json` (BozkırEdu Not yedeği): İçe aktarmada **Birleştir** ve **Üzerine yaz** seçenekleri.
- `.tsv` (Anki uyumlu): `#separator:tab`, `#html:true` ve `#tags column:3` başlıklarıyla hazır Anki kartları.
- `.md` (Markdown): Başlıklar, kavramlar, kartlar ve test sorularıyla taşınabilir ders özeti.
- A4 PDF / Yazdırma: Bölüm seçimli önizleme ve ayrı sayfa sonlu cevap anahtarı.

## Performans ve mimari

- Başlangıç JS paketi `< 60 kB` gzip bütçesine sabitlenmiştir (`npm run check:budget`).
- `pdfjs-dist`, `fflate` (`.docx`/`.pptx`), `fsrs`, çalışma modları ve yardımcı pencereler dinamik `import()` ile ayrılmıştır.
- Cloudflare Pages güvenlik başlıkları ([public/_headers](./public/_headers)), çevrimdışı Service Worker ([public/sw.js](./public/sw.js)), tasarım sistemi dokümanı ([DESIGN.md](./DESIGN.md)) ve `not.bozkiredu.org` SEO/JSON-LD etiketleri hazırdır.

## Geliştirme ve doğrulama komutları

```bash
npm install
npm run dev
npm run typecheck
npm test
npm run build
npm run check:budget
```
