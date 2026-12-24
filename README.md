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
Kontrol Paneli, Gökyüzü Haritası, Görüntü İşleme (FITS), Analiz Laboratuvarı (Zamanlama/Spektrum), Dosya Gezgini, FTP Terminali, Arşiv Hacmi, Görevler, Katalog Sorgusu ve Erişim Yöntemleri — tamamı istemci tarafında çalışır.

Bu panel NASA ile resmi bir bağlantı değildir; veri kaynağı [NASA HEASARC](https://heasarc.gsfc.nasa.gov/)'tır.
