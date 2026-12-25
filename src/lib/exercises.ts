export type Localized = [string, string]; // [tr, en]

export interface ExerciseStep {
  title: Localized;
  body: Localized;
  hint: Localized;
  solution: Localized;
  tool: "sky" | "lab" | "image" | "tap" | "fits";
}

export interface Exercise {
  id: string;
  level: "Başlangıç" | "Orta";
  levelEn: "Beginner" | "Intermediate";
  title: Localized;
  summary: Localized;
  source?: { id: string; name: string };
  steps: ExerciseStep[];
}

export const EXERCISES: Exercise[] = [
  {
    id: "crab-fe",
    level: "Başlangıç",
    levelEn: "Beginner",
    title: ["Crab Nebula: 6,4 keV Fe Kα çizgisi", "Crab Nebula: the 6.4 keV Fe Kα line"],
    summary: [
      "Bir X-ışını spektrumunda soğurma, güç yasası ve demir çizgisinin birbirinden nasıl ayrıldığını öğrenin.",
      "Learn how absorption, a power law and an iron line are separated in an X-ray spectrum.",
    ],
    source: { id: "crab", name: "Crab Nebula" },
    steps: [
      {
        title: ["Kaynağı gökyüzünde bulun", "Locate the source on the sky"],
        body: [
          "Gökyüzü Haritası'ndan Crab Nebula'yı seçin (R.A. 83.633°, Dec +22.014°) ve Kaynak Merkezi'ndeki W3Browse 30′ koni bağlantısını inceleyin.",
          "Select Crab Nebula in the Sky Map (R.A. 83.633°, Dec +22.014°) and inspect the W3Browse 30′ cone link in the Source Inspector.",
        ],
        hint: ["Kategori filtresi 'SNR / PWN' veya arama kutusu 'Crab'.", "Filter 'SNR / PWN' or type 'Crab' in the search box."],
        solution: ["Crab, Taurus'ta (l ≈ 184.6°, b ≈ −5.8°) parlak bir SNR/PWN'dir; W3Browse bağlantısı 30′ yarıçapında tüm arşiv tablolarını sorgular.", "Crab is a bright SNR/PWN in Taurus (l ≈ 184.6°, b ≈ −5.8°); the W3Browse link queries all archive tables within a 30′ radius."],
        tool: "sky",
      },
      {
        title: ["Fe çizgisini modele ekleyin", "Add the Fe line to the model"],
        body: [
          "Analiz Laboratuvarı → Spektrum sekmesinde 'Seyfert 1' hazır ayarını açın. Fe çizgi enerjisini 6.40 keV, eşdeğer genişliği (EW) 150 eV civarına getirin.",
          "Open Analysis Lab → Spectrum, choose the 'Seyfert 1' preset and set the Fe line energy to 6.40 keV with EW ≈ 150 eV.",
        ],
        hint: ["Çizgi genişliği σ ≈ 80 eV, NH = 10²¹·⁵ cm⁻².", "Line width σ ≈ 80 eV, NH = 10²¹·⁵ cm⁻²."],
        solution: ["Gauss bileşeni 6,4 keV'de sürekli spektruma eklenir; kalıntı panelinde çizgi bölgesinde artı fazla sayım görülür.", "The Gaussian component is added at 6.4 keV on top of the continuum; the residual panel shows excess counts at the line."],
        tool: "lab",
      },
      {
        title: ["Δχ² ile çizgi önemini ölçün", "Measure line significance with Δχ²"],
        body: [
          "EW kaydırıcısını 0 eV'ye çekip tam model ile sürekli model arasındaki Δχ² farkını karşılaştırın. Ardından 3–5 farklı seed ile gerçeklemeyi tekrarlayın.",
          "Set EW to 0 eV and compare Δχ² between the full and continuum models. Then repeat with 3–5 different realization seeds.",
        ],
        hint: ["Tek ek parametre için önem ≈ √Δχ² σ.", "For one extra parameter, significance ≈ √Δχ² σ."],
        solution: ["EW = 0 i çizgi kapanır ve Δχ² ≈ 0'a düşer; EW ≈ 150 eV ve 40 ks pozlamada Δχ² genellikle > 25 (≈ 5σ) olur.", "With EW = 0 the line vanishes and Δχ² ≈ 0; at EW ≈ 150 eV and 40 ks exposure Δχ² is typically > 25 (≈ 5σ)."],
        tool: "lab",
      },
    ],
  },
  {
    id: "sco-qpo",
    level: "Orta",
    levelEn: "Intermediate",
    title: ["Sco X-1: kHz QPO arayışı", "Sco X-1: hunting for a kHz QPO"],
    summary: [
      "Leahy-normalize güç yoğunluğu spektrumunda kırmızı gürültü ile Lorentzian QPO tepe ayırımını çalışın.",
      "Practice separating red noise from a Lorentzian QPO peak in a Leahy-normalized power density spectrum.",
    ],
    source: { id: "sco-x1", name: "Sco X-1" },
    steps: [
      {
        title: ["Zaman çözünürlüğünü seçin", "Choose the time resolution"],
        body: [
          "Gökyüzü Haritası'ndan Sco X-1'i seçin, ardından Zamanlama Laboratuvarı'nda 'Sco X-1 · kHz QPO' hazır ayarını ve Δt = 1/2048 s seçeneğini doğrulayın.",
          "Select Sco X-1 in the Sky Map, then confirm the 'Sco X-1 · kHz QPO' preset and Δt = 1/2048 s in the Timing Lab.",
        ],
        hint: ["Nyquist frekansı = 1/(2Δt) = 1024 Hz.", "Nyquist frequency = 1/(2Δt) = 1024 Hz."],
        solution: ["850 Hz QPO için Nyquist ≥ 1700 Hz olmalı; Δt = 1/2048 s → 1024 Hz yeterlidir ve bın genişliği ≈ 0,488 Hz'dir.", "For an 850 Hz QPO Nyquist ≥ 1700 Hz would be ideal; Δt = 1/2048 s gives 1024 Hz and a frequency resolution ≈ 0.488 Hz."],
        tool: "lab",
      },
      {
        title: ["QPO parametrelerini değiştirin", "Vary the QPO parameters"],
        body: [
          "QPO fraksiyonel rms değerini %18'den %2'ye indirin ve PSD'deki otomatik Lorentzian fitinin tepe/continuum oranına etkisini izleyin.",
          "Lower the QPO fractional rms from 18% to 2% and watch the automatic Lorentzian fit's peak/continuum ratio.",
        ],
        hint: ["Beyaz gürültü için Leahy ⟨P⟩ = 2.", "Leahy white-noise level is ⟨P⟩ = 2."],
        solution: ["Sinyal gücü rms² ile ölçeklenir; rms 9 kat azalınca tepe gücü ~81 kat düşer ve zayıf QPO kırmızı gürültüye gömülür.", "Signal power scales as rms²; reducing rms by 9× lowers peak power ~81× and buries the QPO under red noise."],
        tool: "lab",
      },
      {
        title: ["Ölçüm sapmasını yorumlayın", "Interpret the measurement bias"],
        body: [
          "'Otomatik QPO Analizi' tablosundaki girdi ve PSD'den ölçüm sütunlarını karşılaştırın; birkaç yeni seed ile sapmanın nasıl değiştiğini gözlemleyin.",
          "Compare input vs. measured columns in the 'Automatic QPO Analysis' table; regenerate with several seeds to see how the deviation changes.",
        ],
        hint: ["Tek 1024-bınlık gerçekleme sınırlı frekans çözünürlüğü verir.", "A single 1024-bin realization has finite frequency resolution."],
        solution: ["Tek gerçeklemede merkez frekans ve FWHM sapması birkaç bın mertebesindedir; gerçek NICER analizinde bağımsız segmentler ortalanır (averaging).", "In one realization centroid/FWHM deviations are of order a few bins; real NICER analyses average independent segments."],
        tool: "lab",
      },
    ],
  },
  {
    id: "acis-fits",
    level: "Başlangıç",
    levelEn: "Beginner",
    title: ["Chandra ACIS: FITS'ten işlenmiş görüntüye", "Chandra ACIS: from FITS to a processed image"],
    summary: [
      "Ham sayım piksellerini temizleyin, kaynakları tespit edin ve HISTORY kayıtlı gerçek bir .fits dosyası üretin.",
      "Clean raw count pixels, detect sources and export a real .fits file with HISTORY cards.",
    ],
    steps: [
      {
        title: ["FITS dosyası yükleyin veya üretin", "Load or generate a FITS file"],
        body: [
          "Görüntü İşleme sekmesindeki FitsViewer'da 'örnek FITS üret & aç' tuşuna basın ya da Chandra *_img*.fits dosyanızı sürükleyip bırakın.",
          "In the FitsViewer below Image Processing, click 'Generate & open demo FITS' or drag & drop your own Chandra *_img*.fits file.",
        ],
        hint: [".fits.gz desteklenmez; önce gunzip gerekir.", ".fits.gz is not supported; run gunzip first."],
        solution: ["FitsViewer piksel verisini otomatik olarak Görüntü İşleme, Zamanlama ve Spektrum laboratuvarlarına aktarır; veri sunucuya gönderilmez.", "FitsViewer automatically bridges pixel data to Image Processing, Timing and Spectrum labs; nothing is uploaded."],
        tool: "fits",
      },
      {
        title: ["İşleme zincirini uygulayın", "Apply the processing chain"],
        body: [
          "Sıcak piksel reddi ve median 3² filtresini açık tutun, 'Otomatik ölçek (μ±σ)' ile kontrastı ayarlayın ve 'önce / sonra' sürgüsüyle ham/ işlenmiş farkını görün.",
          "Keep hot-pixel rejection and median 3² enabled, use 'Auto scale (μ±σ)', and compare raw vs. processed with the before/after slider.",
        ],
        hint: ["σ-eşiği bindirmesi 3σ veya 5σ seçilebilir.", "σ-threshold overlay can be set to 3σ or 5σ."],
        solution: ["Sıcak piksel reddi tek piksel artışlarını medyana çeker; median filtre gürültüyü azaltırken nokta kaynakların tepe akısını korur.", "Hot-pixel rejection replaces isolated spikes with the local median; median filtering suppresses noise while preserving point-source peaks."],
        tool: "image",
      },
      {
        title: ["Kaynakları ve FITS çıktısını alın", "Extract sources and export FITS"],
        body: [
          "Otomatik kaynak tespiti tablosundaki ≥6σ tepeleri inceleyin, ardından 'İşlenmiş FITS İndir (.fits)' ile dosyayı indirip FitsHeaderEditor veya FitsViewer'da yeniden açın.",
          "Inspect ≥6σ peaks in the automatic source-detection table, then download via 'Download Processed FITS (.fits)' and reopen it in FitsHeaderEditor or FitsViewer.",
        ],
        hint: ["FITS başlığındaki HISTORY satırları uyguladığınız adımları kaydeder.", "HISTORY cards in the FITS header record every step you applied."],
        solution: ["Dışa aktarılan dosya BITPIX = -32 (IEEE float32), 2880 bayt bloklu ve 80 karakterlik kartlardan oluşur; FitsViewer tarafından doğrudan okunur.", "The exported file uses BITPIX = -32 (IEEE float32), 2880-byte blocks and 80-char cards; FitsViewer reads it directly."],
        tool: "image",
      },
    ],
  },
];
