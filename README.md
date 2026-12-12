# BozkırEdu Not

PDF, Markdown ve düz metin ders notlarını tarayıcı içinde çevrimdışı olarak okuma özetine, FSRS-5/Leitner bilgi kartlarına ve çoktan seçmeli mini testlere dönüştüren açık kaynak çalışma aracı.

Canlı adres: https://not.bozkiredu.org/
Geliştirici: Deniz Çınar Güven (BozkırAI / BozkırEdu)
Lisans: MIT

## Temel özellikler

- Üyelik, reklam ve sunucu yok. Yüklediğiniz PDF, `.md` ve `.txt` dosyaları cihazınızdan dışarı çıkmaz; oluşturulan desteler tarayıcı içindeki `IndexedDB` deposunda, tercihler ise `localStorage` alanında saklanır.
- PDF okuyucu (`pdfjs-dist`) yalnızca bir PDF seçildiğinde dinamik olarak yüklenir ve kendi yerel worker dosyasıyla çevrimdışı çalışır. Sayfa aralığı seçimi, karakter ve tahmini sayfa sayacı içerir.
- İlk açılışta deneme yapılabilmesi için üç hazır Türkçe ders notu gelir: 9. Sınıf Biyoloji (Hücre ve Organeller), 10. Sınıf Fizik (Elektrik Akımı ve Devreler) ve 11. Sınıf Tarih (17 ve 18. Yüzyılda Osmanlı Diplomasisi).
- API anahtarı olmadan çalışan yerel Türkçe motor; metindeki tanımları (`nedir`, `denir`, `:`, `—`), başlıkları ve maddeleri ayrıştırarak madde madde özet, boşluk doldurmalı (Cloze) bilgi kartları ve çeldiricili test soruları üretir.
- Yedi hazır okuma teması (Saf Beyaz `#FFFFFF`, Saf Siyah OLED `#000000`, Sıcak Kâğıt `#FAF8F4`, Mürekkep Gri, Arşiv Sepya, Defter Yeşili, Yüksek Kontrast) ve animasyonları kapatan tek tıkla "Düşük RAM" modu bulunur.

## Çalışma modları ve ekran düzeni

Masaüstünde sol sütun kaynak yükleme ve kayıtlı desteleri, sağ alan ise çalışma modlarını gösterir. Mobil ekranlarda (360px ve üstü) üstteki dört sekme (Kaynak, Özet, Kartlar, Test) tek sütun içinde taşma olmadan geçiş sağlar.

1. Okuma özeti: Başlık hiyerarşisi, anahtar kavram çipleriyle filtreleme ve `A- / A / A+` metin boyutu denetimi.
2. Bilgi kartları (FSRS-5 ve Leitner): `Space` tuşuyla kartı çevirme, `1` ile `4` tuşlarıyla Tekrar, Zor, İyi, Kolay puanlaması, kart düzenleme ve elle yeni kart ekleme.
3. Mini test: Süreli deneme akışı, anında doğru/yanlış değerlendirmesi ve kaynak cümle açıklaması. Yanlış cevaplanan sorular otomatik olarak tekrar destesine eklenir.

## İsteğe bağlı AI ve kopyalanabilir istem akışı

Uygulama varsayılan olarak çevrimdışı çalışır. Daha kapsamlı özet veya soru seti isteyenler üst menüdeki "AI / İstem" penceresinden üç yöntemden birini kullanabilir:

1. OpenRouter ücretsiz modelleri: API anahtarı yalnızca `localStorage` içinde saklanır. `openrouter/free`, `nvidia/nemotron-3-ultra-550b-a55b:free`, `google/gemma-4-31b-it:free`, `google/gemma-4-26b-a4b-it:free` ve `nvidia/nemotron-3.5-lightning:free` yerleşik gelir; liste `GET https://openrouter.ai/api/v1/models` üzerinden canlı yenilenebilir.
2. Yerel Ollama: `http://localhost:11434` üzerinden bilgisayarda çalışan yerel modellerle bağlantı kurar (tarayıcı erişimi için `OLLAMA_ORIGINS="*"` ayarı gerekir).
3. Kopyalanabilir AI istemi: Seçili ders metni ve beklenen JSON şeması tek tıkla panoya kopyalanır. Herhangi bir dış sohbet aracından alınan JSON yanıtı geri yapıştırıldığında anında desteye çevrilir.

Uzun PDF metinleri otomatik parçalara (chunk) bölünür. Bozuk JSON veya `429` hız sınırı durumunda uygulama işlemi kesmez, Türkçe uyarı verir ve kalan bölümü yerel çevrimdışı motorla tamamlar.

## Dışa aktarma ve yedekleme

- `.json`: Tüm desteler için BozkırEdu Not yedeği. İçe aktarmada "Birleştir" veya "Üzerine yaz" seçenekleri sunulur.
- `.tsv`: Sekme ayırıcılı ve etiket sütunlu Anki içe aktarma dosyası.
- `.md`: Başlıklar, kavramlar, kartlar ve test sorularıyla Markdown ders özeti.

## Geliştirme komutları

```bash
npm install
npm run dev
npm run typecheck
npm test
npm run build
npm run check:budget
```
