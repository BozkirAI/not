export interface SampleLesson {
  id: string;
  shortLabel: string;
  grade: string;
  subject: string;
  title: string;
  content: string;
}

export const SAMPLE_LESSONS: SampleLesson[] = [
  {
    id: 'sample-biyoloji-9',
    shortLabel: '9. Biyoloji: Hücre',
    grade: '9. Sınıf',
    subject: 'Biyoloji',
    title: '9. Sınıf Biyoloji: Hücre ve Organeller',
    content: `# Hücre ve Organeller

## Hücre Çeşitleri
Prokaryot hücre: Zarla çevrili çekirdeği ve zarlı organelleri bulunmayan, kalıtım materyali sitoplazmada dağınık duran hücre yapısına denir. Bakteriler ve arkeler prokaryot hücre yapısına sahiptir.
Ökaryot hücre: Zarla çevrili gerçek bir çekirdeğe ve zarlı organellere sahip olan gelişmiş hücrelere denir. Protistler, mantarlar, bitkiler ve hayvanlar ökaryot canlılardır.
Hücre zarı: Hücreyi dış ortamdan ayıran, madde alışverişini düzenleyen seçici geçirgen ve esnek canlı tabakadır.

## Zarsız Organeller
- Ribozom: Tüm canlı hücrelerde ortak olarak bulunan, protein sentezinin gerçekleştiği en küçük organeldir. rRNA ve protein yapılı iki alt birimden oluşur.
- Sentrozom: Hayvan hücrelerinde hücre bölünmesi sırasında iğ ipliklerinin düzenlenmesini sağlayan organeldir. Gelişmiş bitki hücrelerinde ve olgun alyuvarlarda sentrozom bulunmaz.

## Tek Zarlı Organeller
- Endoplazmik Retikulum: Hücre içi madde taşınmasını sağlayan, çekirdek zarından hücre zarına uzanan kanalcıklar sistemidir. Granüllü ER üzerinde ribozom taşır ve protein işler; granülsüz ER ise lipit sentezi ve zehirli maddelerin etkisizleştirilmesini yürütür.
- Golgi Aygıtı: Endoplazmik retikulumdan gelen protein ve lipitleri paketleyen, salgı maddelerini üreten ve glikoprotein sentezleyen organeldir.
- Lizozom: İçerisinde sindirim enzimleri taşıyan, hücre içi sindirimden ve yaşlanmış organellerin parçalanmasından sorumlu tek zarlı organeldir. Lizozom zarının parçalanması sonucu hücrenin kendi kendini sindirmesine otoliz denir.
- Koful: Hücre içinde su, besin ve atık maddelerin depolandığı keseciklerdir. Tatlı suda yaşayan tek hücreli canlılarda fazla suyu dışarı atan yapıya kontraktil koful denir.

## Çift Zarlı Organeller
Mitokondri — Oksijenli solunum ile hücrenin ihtiyaç duyduğu ATP enerjisini üreten çift zarlı organeldir. Kendine özgü halkasal DNA, RNA ve ribozomları bulunur; iç zarının oluşturduğu kıvrımlara krista, içini dolduran sıvıya matriks denir.
Kloroplast — Bitki ve alg hücrelerinde fotosentez yaparak ışık enerjisini kimyasal bağ enerjisine dönüştüren yeşil renkli plastittir. Klorofil pigmenti tilakoit zarlarda yer alır ve iç sıvısına stroma denir.
Hücre iskeleti: Ökaryot hücrelere şekil veren, organellerin yerini sabitleyen ve hücre içi hareketi sağlayan mikrofilament, ara filament ve mikrotübül ağından oluşur.`,
  },
  {
    id: 'sample-fizik-10',
    shortLabel: '10. Fizik: Elektrik',
    grade: '10. Sınıf',
    subject: 'Fizik',
    title: '10. Sınıf Fizik: Elektrik Akımı ve Devreler',
    content: `# Elektrik Akımı ve Devreler

## Temel Kavramlar
Elektrik akımı: Bir iletkenin dik kesitinden birim zamanda geçen net elektrik yükü miktarına elektrik akımı denir. SI birim sisteminde elektrik akımı şiddetinin birimi Amper (A) olarak ölçülür ve devrede ampermetre seri bağlanır.
Potansiyel farkı: Birim yükün devrenin iki noktası arasında hareket etmesi için harcanan enerjiye potansiyel farkı (gerilim) denir. Gerilim birimi Volt (V) olup devreye paralel bağlanan voltmetre ile ölçülür.
Direnç: Bir iletkenin elektrik akımının geçişine karşı gösterdiği zorluğa direnç denir. Direncin SI birimi Ohm (Ω) sembolüyle gösterilir.

## Ohm Yasası ve İletken Direnci
- Ohm Yasası: Sabit sıcaklıkta bir iletkenin uçları arasındaki potansiyel farkının geçen akım şiddetine oranı sabittir ve bu oran direnci verir (V = I · R).
- Özdirenç: Birim uzunluk ve birim kesit alanındaki iletkenin direncine özdirenç denir; maddenin cinsine ve sıcaklığa bağlı ayırt edici bir özelliktir.
- Bir iletkenin direnci uzunluğu ile doğru, kesit alanı ile ters orantılıdır (R = ρ · L / A).

## Dirençlerin Bağlanması
- Seri bağlama: Dirençlerin uç uca eklenerek tek bir kol oluşturduğu bağlantı şeklidir. Seri bağlı devrede her dirençten aynı akım geçer ve eşdeğer direnç tüm dirençlerin toplamına eşittir.
- Paralel bağlama: Dirençlerin aynı iki düğüm noktası arasına bağlanmasıdır. Paralel kollardaki potansiyel farkları eşittir ve eşdeğer direnç devredeki en küçük dirençten bile daha küçüktür.
- Kısa devre: Akımın dirençli kol yerine dirençsiz boş iletken yolu tercih ederek devreyi tamamlaması olayına kısa devre denir.

## Elektriksel Enerji ve Güç
Elektriksel güç — Bir elektrikli cihazın birim zamanda tükettiği veya dönüştürdüğü elektrik enerjisine elektriksel güç denir ve birimi Watt (W) olarak ifade edilir (P = V · I).
Elektriksel enerji: Güç ile çalışma süresinin çarpımına eşittir (E = P · t); ev elektrik faturalarında yaygın olarak kilovatsaat (kWh) birimi kullanılır.
Üreteç: Devrede potansiyel farkı oluşturarak yüklerin sürekli hareket etmesini sağlayan pil veya akü gibi enerji kaynaklarına üreteç denir.`,
  },
  {
    id: 'sample-tarih-11',
    shortLabel: '11. Tarih: Diplomasi',
    grade: '11. Sınıf',
    subject: 'Tarih',
    title: '11. Sınıf Tarih: 17-18. Yüzyılda Osmanlı Diplomasisi',
    content: `# 17 ve 18. Yüzyılda Osmanlı Diplomasisi

## Siyasi Dengenin Değişmesi
Zitvatorok Antlaşması: 1606 yılında Osmanlı Devleti ile Avusturya arasında imzalanan ve protokolde Avusturya arşidükünün Osmanlı padişahına denk sayıldığı antlaşmadır. Bu antlaşma ile Osmanlı Devleti Orta Avrupa üzerindeki diplomatik üstünlüğünü kaybetmiştir.
Mütekabiliyet: Devletler arası ilişkilerde ve diplomasi protokolünde karşılıklı eşitlik ilkesine mütekabiliyet denir.
Kutsal İttifak: 1683 II. Viyana Kuşatması sonrasında Papa öncülüğünde Avusturya, Lehistan, Venedik, Malta ve Rusya'nın Osmanlı Devleti'ne karşı kurduğu askerî birliğe denir.

## Büyük Toprak Kayıpları ve Dönüm Noktaları
- Karlofça Antlaşması (1699): Osmanlı Devleti'nin Batı'da ilk kez büyük ölçekte toprak kaybettiği ve saldırıdan savunma konumuna geçtiği antlaşmadır. Bu antlaşma ile Macaristan'ın büyük bölümü Avusturya'ya, Mora ve Dalmaçya kıyıları Venedik'e bırakılmıştır.
- İstanbul Antlaşması (1700): Rusya ile imzalanmış, Azak Kalesi Rusya'ya bırakılmış ve Rusya İstanbul'da sürekli elçi bulundurma hakkı kazanmıştır.
- Pasarofça Antlaşması (1718): Osmanlı Devleti'nin Batı'nın askerî ve teknik üstünlüğünü resmen kabul etmesine yol açan antlaşmadır. Bu antlaşmayla başlayan barış ve ıslahat dönemine Lale Devri denir.

## Lale Devri ve 18. Yüzyıl Antlaşmaları
- Lale Devri (1718-1730): Avrupa başkentlerine ilk kez geçici elçiliklerin gönderildiği, İbrahim Müteferrika tarafından ilk özel Türk matbaasının kurulduğu ve çiçek aşısının uygulandığı dönemdir.
- Belgrad Antlaşması (1739): Osmanlı Devleti'nin 18. yüzyılda Avusturya ve Rusya karşısında imzaladığı son kazançlı antlaşmadır; Karadeniz'in son kez Türk gölü olduğu onaylanmıştır.
- Küçük Kaynarca Antlaşması (1774): Kırım'ın Osmanlı yönetiminden ayrılıp bağımsız sayıldığı, Rusya'ya Karadeniz'de ticaret ve Osmanlı sınırlarındaki Ortodoksları himaye iddiası fırsatı veren ağır antlaşmadır.

## Denge Siyaseti ve Daimi Elçilikler
Denge siyaseti — Osmanlı Devleti'nin büyük Avrupa devletleri arasındaki çıkar çatışmalarından yararlanarak toprak bütünlüğünü koruma stratejisine denge siyaseti denir.
Daimi elçilik: III. Selim döneminde Avrupa siyasetini yakından izlemek amacıyla 1793 yılında ilk kez Londra'da açılan sürekli diplomatik temsilcilik sistemidir.
Reisülküttab: 17. yüzyıldan itibaren diplomasinin önem kazanmasıyla dış ilişkileri yürütmekten sorumlu hâle gelen Divan-ı Hümayun görevlisidir.`,
  },
];
