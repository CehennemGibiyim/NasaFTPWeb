# HEASARC FTP Kontrol Paneli

NASA Goddard Uzay Uçuş Merkezi (HEASARC) X-ışını / gama ışını arşivi için hazırlanmış, **sunucu gerektirmeyen tek sayfalık** interaktif kontrol paneli. Tüm arayüz, gökyüzü projeksiyonu, FPS/spektrum/zamanlama hesaplamaları ve sanal FTP ağacı tarayıcıda çalışır.

## GitHub Pages neden açılmıyordu?

Deponun GitHub Pages ayarı `Build and deployment → Source: GitHub Actions` (`build_type: workflow`, dal: `main`) olarak yapılandırılmıştı, ancak depoda **hiçbir GitHub Actions workflow dosyası yoktu** ve hiçbir Pages derlemesi oluşmamıştı (`GET /pages/builds/latest → 404`). Bu yüzden `https://cehennemgibiyim.github.io/NasaFTPWeb/` adresi boş/404 dönüyordu.

### Çözüm
- `.github/workflows/deploy.yml` eklendi: `main` dalına push geldiğinde `npm ci` → `npm run build` → `dist/` klasörü GitHub Pages'e yayınlanır.
- `vite.config.ts` içine `base: "./"` ve `vite-plugin-singlefile` ile tamamen bağımsız tek dosya çıktısı ayarlandı; böylece `/NasaFTPWeb/` alt dizininde sorunsuz açılır.

Yerel test:
```bash
npm ci
npm run dev      # geliştirme
npm run build    # dist/index.html (tek dosya)
npm run preview
```

## FTP girişi hakkında önemli bilgi (araştırma sonucu)

NASA HEASARC, federal şifreleme politikası gereği **şifrelenmemiş FTP erişimini 20 Eylül 2019'da kapattı** ([NASA FTP Warning](https://heasarc.gsfc.nasa.gov/docs/FTPWarning.html), [Command-line access](https://heasarc.gsfc.nasa.gov/docs/cookbook/command_line_downloads.html)). Güncel durum:

| Yöntem | Durum |
| --- | --- |
| `ftp://` (şifresiz, Windows Gezgini / klasik `ftp` komutu) | **Kapalı** — giriş başarısız olur |
| **Explicit FTPS**, Port 21, Pasif mod, `AUTH TLS` | **Çalışır** — kullanıcı `anonymous`, şifre e-posta adresiniz |
| `https://heasarc.gsfc.nasa.gov/FTP/...` | **Çalışır** — tarayıcıda dizin listesi ve indirme |
| Tarayıcıdan `ftp://` / `ftps://` | **Çalışmaz** — Chrome 88/95, Firefox 90 ve Edge FTP desteğini kaldırdı |

Bu paneldeki tüm arşiv bağlantıları isteğiniz üzerine doğrudan `ftp://heasarc.gsfc.nasa.gov/...` adreslerine yönlendirilir (HTTPS'e zorlanmaz). Gerçek bir FTP istemcisiyle bağlanmak için:

- **FileZilla**: Sunucu `heasarc.gsfc.nasa.gov`, Port `21`, Şifreleme `FTP over explicit TLS (AUTH TLS)`, Mod `Pasif`, Kullanıcı `anonymous`, Şifre e-posta adresiniz
- **curl**: `curl --ftp-ssl -u anonymous:siz@eposta.com -O ftp://heasarc.gsfc.nasa.gov/fermi/README`
- **wget**: `wget ftps://heasarc.gsfc.nasa.gov/fermi/README`
- **lftp**: `lftp -u anonymous,siz@eposta.com heasarc.gsfc.nasa.gov` → `set ftp:ssl-force true; set ftp:passive-mode true`

> Dikkat: FTPS ile kök dizin doğrudan görev klasörleridir (`fermi/`, `xte/`, `chandra/` …). HTTPS'te kullanılan `/FTP` ön eki yalnızca web yansısına özeldir; FTP/FTPS yoluna `/FTP` eklenmemelidir. Paneldeki Dosya Gezgini ve Terminal bu hataya karşı düzeltildi.

## Sekmeler
**Ana panel (10 sekme, `1`–`0` kısayolları):** Kontrol Paneli, Gökyüzü Haritası, Görüntü İşleme (FITS), Analiz Laboratuvarı (Zamanlama/Spektrum), Dosya Gezgini, FTP Terminali, Arşiv Hacmi, Görevler, Katalog Sorgusu ve Erişim Yöntemleri.

**Yeni araçlar (42 sekme):**
- **FTPS Bağlantı** — Port 21 / Explicit TLS / Pasif mod sihirbazı; FileZilla site XML'i, `lftp`, `curl`, `wget` ve hata kodu çözümleri
- **Canlı TAP** — `heasarc.gsfc.nasa.gov/xamin/vo/tap/sync` üzerinden ADQL/VOTable sorgusu, hazır sorgular, ADQL yardımcısı (`CONTAINS` / koni), kaynak merkezinden koordinat aktarımı, sorgu geçmişi (Replay) ve çevrimdışı yerel katalog yedeği
- **İndirme Planlayıcı** — Dosya Gezgini'nden seçilen yollar için FTPS `wget`/`curl`/`lftp` betiği, **FileZilla kuyruk XML'i** (`Dosya → İçe Aktar → Kuyruk`, Protocol 4 = Explicit TLS, Pasif), `.txt` aktarım listesi, boyut tahmini, bant genişliğine göre süre tahmini ve kayıtlı planlar
- **Astro Araçlar** — mCrab ↔ erg cm⁻² s⁻¹ ↔ Jy, keV ↔ Å ↔ Hz, z ↔ mesafe (H₀ kaydırıcısı), MJD ↔ UTC, Galaktik ⇄ ekvatoral
- **HiPS / Aladin** — CDS Aladin Lite v3 ile RASS, Fermi-LAT, DSS/PanSTARRS ve 2MASS gökyüzü katmanları
- **Görev Karşılaştır** — enerji bandı, açısal çözünürlük, toplama alanı, arşiv hacmi ve hedef sınıfı
- **Gözlem Planlayıcı** — yer tabanlı yükseklik grafiği ve uzay teleskopları için Güneş açısı görünürlüğü
- **Çapraz Eşleştir** — RA/Dec CSV yükleyip yerel katalog veya canlı TAP ile açısal mesafe eşleştirmesi
- **Favoriler & Notlar** — yıldızlı kaynaklar, notlar, kayıtlı ADQL sorguları, son sekme; `localStorage` + JSON içe/dışa aktarma
- **Ayarlar & PWA** — TR/EN dil, renk körü dostu palet, yüksek kontrast, azaltılmış hareket, ana ekrana yükleme
- **İlk 5 Dakika** — 5 adımlı rehberli tur
- **Bağlantı Denetimi** — paneldeki tüm NASA / CDS / SIMBAD / VO bağlantılarının protokol ve `/FTP/` ön eki denetimi (`ftp://` bağlantıları HTTPS'e zorlanmaz)
- **Servis Sağlığı** — 8 NASA/VO uç noktasına tarayıcıdan gerçek HTTP/CORS yoklaması, süre ölçümü ve durum etiketleri (varsayılan "çevrimiçi" varsayımı yok)
- **ADQL Oluşturucu** — tablo, koni (`CONTAINS`), `exposure`, MJD zaman aralığı ve `TOP` alanlarından geçerli ADQL üretip Canlı TAP'a aktarma; resmi TAP şema/XAMIN bağlantıları
- **Eğitim Senaryoları** — Crab Fe Kα, Sco X-1 kHz QPO ve Chandra ACIS FITS zinciri için 3 senaryo, 9 adım, ipucu/çözüm ve laboratuvara yönlendirme
- **Oturum & Dışa Aktarım** — profil JSON yedekleme/geri yükleme; işlenmiş FITS, ışık eğrisi CSV, spektrum CSV ve seed/parametre/pipeline içeren yeniden üretim manifest'i
- **Erişilebilirlik Denetimi** — canlı WCAG kontrast oranı, `:focus-visible`, skip link, ARIA işaretleri, `lang` ve `?` kısayol yardım penceresi
- **ObsID / Ürün Paketi Rehberi** — nicer/xte/asca/chandra/xmm/nustar için belgelenmiş örnek dizinler, `evt`/`gti`/`rmf`/`arf`/`screen`/`hk` ürün listesi, FTPS `wget`/`curl` şablonları ve W3Browse doğrulama bağlantısı; girilen ObsID'li yollar açıkça *temsilî yol* olarak işaretlenir
- **FITS Bütünlük & Standart Denetimi** — yerel SHA-256 özeti, 80 karakterlik kartlar, 2880B blok hizası, `END`/`SIMPLE`/`BITPIX`/`NAXIS`/veri boyutu tutarlılığı; yüklenen, FitsViewer'daki veya ImageProcessor çıktısı FITS için rapor (.txt)
- **HEASARC Kolon Sözlüğü** — `ra`, `dec`, `exposure`, `obsid`, `count_rate`, `time` vb. gerçek kolonların birim/UCD/tablo bilgisi, ADQL Oluşturucu'ya tek tıkla aktarım ve resmi `TAP_SCHEMA` bağlantısı
- **Toplu Kaynak Seçimi** — Gökyüzü Haritası/Kaynak Merkezi'nden çoklu seçim → birleşik koni ADQL, toplu W3Browse konileri, indirme planı ve seçili kaynak CSV dışa aktarımı
- **XSPEC Model Rehberi** — `phabs`, `powerlaw`, `gauss`, `apec`, `bbodyrad`, `diskbb` parametreleri, birimleri, tipik aralıkları ve resmi XSPEC kılavuzu; Spektrum Lab'ına yönlendirme
- **Dinamik Spektrum** — kısa pencereli FFT zaman–frekans ısı haritası, rms–akı konturu, yaklaşık Poisson anlamlılık göstergesi ve CSV dışa aktarımı (açıkça SİMÜLASYON)
- **Çalışma Alanları** — "Ders / Crab / Sco X-1" gibi adlandırılmış bağımsız favori/not/sorgu/plan profilleri ve JSON yedekleme
- **Uygulama İçi Öz-Doğrulama** — FITS yazıcı gidiş-dönüşü, başlık/WCS denetimi, ADQL sözdizimi, depolama göçü, TR/EN sözlük eşitliği ve bağlantı denetimi gerçekten çalıştırılır

**Roadmap5–8 (11 yeni sekme, 32 özellik):**
- **TAP Köprüsü & Maliyet** — VOTable → gerçek FITS BINTABLE (`XTENSION='BINTABLE'`, 8/8 yapısal kontrol), TAP satırlarından toplu seçime aktarım, tahmini sorgu maliyeti ve Canlı TAP'ta `AbortController` ile iptal
- **Model Uyumu & Kalite** — `phabs(powerlaw)`/`bbodyrad`/`diskbb` için yerel χ² uyumu (SİMÜLASYON), SHA-256 girdi özetli yeniden üretilebilir analiz manifest'i ve FITS piksel kalite istatistikleri (medyan/MAD/doygun/histogram)
- **Gözlem Takvimi** — MJD penceresinde görev aralıkları ve örtüşmeler (temsilî şablon), Gözlem Planlayıcı'ya aktarım
- **Sürüm Geçmişi & A/B** — yerel profil anlık görüntüleri, geri yükleme ve iki çalışma alanı arasında alan bazlı fark
- **Erişilebilir Veri Gezgini** — ok tuşlarıyla piksel/spektrum/ışık eğrisi gezintisi, `aria-live`, Ctrl/⌘+F odak turu ve kısayol haritası
- **Bant & İndirme Simülatörü** — bant/kota simülasyonu, HTTPS `HEAD` ile gerçek boyut keşfi (CORS engelli ise tahmin) ve ObsID ürün eksikliği denetimi
- **Eğitim & Doğrulama** — yerel kısa sınav + JSON rozet, çapraz eşleştirme referans çiftleri ve NICER/NuSTAR/Chandra/XMM için temsilî HEASoft/CIAO/SAS şablonları
- **Katalog & Başlık Doğrulama** — FITS `OBJECT`/`CRVAL` → gerçek W3Browse/SIMBAD bağlantısı, zaman damgalı dizin önbelleği ve NASA duyuru sayfası (alınamazsa *doğrulanamadı*)
- **Şeffaflık Merkezi** — sekme bazlı veri sözleşmesi, veri kökeni denetim raporu (JSON), bilimsel terim sözlüğü, TR/EN tutarlılık denetimi, de/es dil altyapısı taslağı ve sürüm günlüğü
- **FITS Derinlik & Projeksiyon** — HDU/uzantı gezgini, damgalı yayın kalitesinde SVG/PNG grafik, fizik sabiti doğrulaması ve Hammer/Mollweide/dikdörtgen + Galaktik ⇄ ICRS dönüşüm testi
- **Saha Modu & Sağlık Geçmişi** — düşük bant genişliği görünümü, çevrimdışı istek kuyruğu ve gerçek HTTP yoklamalarının yerel geçmişi

**Roadmap9–11 (6 yeni sekme, 24 özellik):**
- **FITS Köprüsü** — yerel FITS BINTABLE okuyucu, HDU/uzantı bölme ve birleştirme, başlık farkı karşılaştırması ve PHA/ışık eğrisi verisini Spektrum/Zamanlama laboratuvarlarına aktarma
- **İleri Zamanlama** — Lomb–Scargle periyodogramı, faz katlama ve çapraz korelasyon gecikmesi (açıkça SİMÜLASYON)
- **İleri Spektrum** — χ² artık grafiği, en kötü uyumlu enerji bantları, enerji bandı kesişim analizi ve model karşılaştırması (SİMÜLASYON)
- **Paylaşım & Arama** — senaryo kodu kodlama/çözme (URL parçası), WCAG denetim özeti, hazır ADQL kütüphanesi ve tüm sekmelerde uygulama içi arama
- **Belgeler & Doğrulama** — yerel NASA/HEASARC belge dizini araması, canlı `TAP_SCHEMA.columns` yoklaması (alınamazsa *doğrulanamadı*) ve FTPS hata kodu günlüğü
- **Önbellek & Makrolar** — `localStorage`/IndexedDb önbellek listeleme ve temizleme, onaylı çok adımlı makro başlatma

**Veri sözleşmesi:** Şeffaflık Merkezi'nde her sekmenin hangi gerçek uç noktayı çağırdığı, hangi hesabı tarayıcıda yaptığı ve hangi değerleri tahmin ettiği tek bakışta görünür; başarısız ağ istekleri asla uydurma durumla doldurulmaz.

**Kaynak Merkezi:** Gökyüzü Haritası'nda bir kaynağa tıklayınca açılan yan panel gerçek W3Browse 30′ koni sorgusuna, doğru FTPS görev dizinlerine, favori/not eklemeye, Canlı TAP / Gözlem Planlayıcı / İndirme Planlayıcı'ya tek tıkla aktarım sunar.

**İşlenmiş FITS indirme:** Görüntü İşleme'de uygulanan zincir sonucu `BITPIX = -32` (IEEE float32, 2880 bayt bloklu) ve `HISTORY` başlığıyla gerçek `.fits` dosyası olarak indirilebilir; FitsViewer'da yeniden açılabilir.

**Çevrimdışı & erişilebilirlik:** Üst çubukta çevrimiçi/çevrimdışı rozeti ve çevrimdışı uyarı bandı; Ayarlar'da önbellek durumu/temizleme; küçük ekranlarda tüm sekmelere erişen mobil menü, `İçeriğe geç` bağlantısı, `aria-current`, görünür klavye odak halkası ve `Ctrl/⌘+K` / `1`–`0` kısayolları.

**Veri kökeni rozetleri** her sekmede `GERÇEK VERİ` / `SİMÜLASYON` / `YAKLAŞIK MODEL` ve NASA kaynak bağlantısıyla gösterilir. `Ctrl/⌘+K` komut paleti sekmeler, kaynaklar ve FTPS komutları arasında arama yapar.

**Gerçek FITS akışı:** FitsViewer'da sürükle-bırak ile açılan 2B görüntü veya BINTABLE (PHA/ARF/RMF) uzantısı; piksel verisi Görüntü İşleme'ye, satır toplamı 1B ışık eğrisi olarak Zamanlama'ya, PHA/spektrum verisi Spektrum Laboratuvarı'na otomatik aktarılır. Spektrum Laboratuvarı'ndaki **RMF Yanıt Matrisi** alet bazlı (ACIS-I, EPIC-pn, NuSTAR FPM, XRT, GBM) yaklaşık dağılım × etkin alan ısı haritası çizer; RMF/EBOUNDS FITS yüklenirse gerçek kanal enerji sınırları kullanılır. Dosyalar sunucuya gönderilmez.

**Yerel FITS doğrulama:** Bütünlük sekmesi, yüklediğiniz veya ürettiğiniz FITS baytlarını sunucuya göndermeden SHA-256 ile özetler ve FITS standardı yapısal kontrollerini raporlar; Öz-Doğrulama sekmesi FITS yazıcı gidiş-dönüşü, başlık/WCS, ADQL, depolama göçü, TR/EN paritesi, bağlantı denetimi ve fizik sabitleri olmak üzere 8 yerel testi gerçekten çalıştırır.

**FITS Başlık Düzenleyici:** Görüntü İşleme sekmesinde yüklenen FITS'in `OBJECT`, `TELESCOP`, `EXPOSURE`, WCS (`CRVAL/CRPIX/CDELT/CTYPE`) kartları düzenlenebilir; zorunlu kartlar ve WCS sınırları doğrulanıp güncellenmiş gerçek `.fits` indirilebilir. Piksel verisi değişmez.

**TAP Sonuç Köprüsü:** Canlı TAP VOTable sonuçları CSV olarak indirilebilir, RA/Dec dağılımı çizilebilir ve her satır Gökyüzü Haritası'na veya Kaynak Merkezi'ne (geçici TAP koordinatı olarak) aktarılabilir.

**Dokunmatik Görünüm:** Gökyüzü Haritası ve FITS görüntüleyicisi tek parmak kaydırma / iki parmak yakınlaştırma ve görünür yakınlaştırma düğmeleriyle mobil cihazlarda kullanılabilir.

**TR/EN:** 1361/1361 simetrik TR/EN sözlük (anahtar farkı 0; EN görünümünde Türkçe arayüz metni sızıntısı yok) ile üst menü, durum çubuğu, veri kökeni rozetleri, tüm araçların arayüzü, komut paleti, 5 adımlı rehberli tur ve analiz laboratuvarlarının bilimsel metinleri (Zamanlama/PSD·QPO, Spektrum/phabs·Fe Kα, RMF yanıt matrisi, FITS görüntü işleme ve görüntüleyici) Türkçe/İngilizce olarak değiştirilebilir (Ayarlar & PWA).

**PWA:** `public/manifest.webmanifest` ve `public/sw.js` sayesinde uygulama ana ekrana eklenebilir ve önbelleklenmiş kabukla çevrimdışı açılır; canlı TAP ve HiPS için internet gerekir.

Bu panel NASA ile resmi bir bağlantı değildir; veri kaynağı [NASA HEASARC](https://heasarc.gsfc.nasa.gov/)'tır.
