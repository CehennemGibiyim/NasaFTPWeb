// Gerçek X-ışını / gama ışını kaynak kataloğu (J2000 koordinatları)
// Kaynaklar: HEASARC Browse katalogları, ROSAT 1RXS, 4U, Chandra/XMM kaynak listeleri,
// Fermi-LAT kataloğu ve SNR/pulsar derlemelerinden derlenmiştir.
// Akı ve mesafe değerleri ~ (yaklaşık) olup panelde eğitim amaçlıdır.

export type SkyCategory =
  | "gc"
  | "snr"
  | "pwn"
  | "psr"
  | "hmxb"
  | "lmxb"
  | "bh"
  | "mag"
  | "agn"
  | "cluster"
  | "galaxy"
  | "grb"
  | "ulx"
  | "tap"; // ad-hoc coordinates from a live TAP VOTable result

export interface Category {
  key: SkyCategory;
  label: string;
  short: string;
  color: string;
  desc: string;
}

export const CATEGORIES: Category[] = [
  { key: "gc", label: "Galaktik Merkez", short: "GC", color: "#f43f5e", desc: "Sagittarius A* ve onu çevreleyen sıcak gaz" },
  { key: "snr", label: "Süpernova Kalıntısı", short: "SNR", color: "#22d3ee", desc: "Yıldız patlamalarının kalan kabukları; Fe, Si, O çizgi emisyonu" },
  { key: "pwn", label: "Pulsar Rüzgârı Nebulası", short: "PWN", color: "#a3e635", desc: "Hızlı dönen nötron yıldızının beslediği senkrotron nebulası" },
  { key: "psr", label: "İzole Pulsar", short: "PSR", color: "#4ade80", desc: "Manyetosfer kaynaklı termal + non-termal emisyon" },
  { key: "hmxb", label: "Yüksek Kütleli X-İkilisi", short: "HMXB", color: "#f59e0b", desc: "O/B yıldızından akresyon; çoğu yengeç değişkeni" },
  { key: "lmxb", label: "Düşük Kütleli X-İkilisi", short: "LMXB", color: "#fb923c", desc: "Akresyon diski + korona; tipi I patlamalar" },
  { key: "bh", label: "Kara Delik Adayı", short: "BH", color: "#e879f9", desc: "X-ışını transientleri ve mikrokuazarlar" },
  { key: "mag", label: "Magnetar / ACR", short: "MAG", color: "#facc15", desc: "Manyetik alan enerjisiyle beslenen kabuk yıldızları" },
  { key: "agn", label: "Aktif Galaktik Çekirdek", short: "AGN", color: "#60a5fa", desc: "Süper kütleli kara delik jetleri ve torusları" },
  { key: "cluster", label: "Galaksi Kümesi", short: "GRP", color: "#2dd4bf", desc: "Küme içi sıcak gaz (ICM); bremsstrahlung" },
  { key: "galaxy", label: "Normal / Yıldız Oluşumu Galaksisi", short: "GAL", color: "#c084fc", desc: "Yıldız kaynakları, süpernova kalıntıları, LMXB popülasyonu" },
  { key: "grb", label: "Gama Işını Patlaması", short: "GRB", color: "#ff6b6b", desc: "Kozmolojik mesafeli ani patlamaların afterglow'ları" },
  { key: "ulx", label: "Aşırı Parlak X Kaynağı", short: "ULX", color: "#38bdf8", desc: "10³⁹ erg/s üstü; arası kütleli kara delik adayı" },
];

export const CAT_MAP: Record<SkyCategory, Category> = {
  ...CATEGORIES.reduce((acc, c) => ({ ...acc, [c.key]: c }), {} as Record<SkyCategory, Category>),
  tap: { key: "tap", label: "TAP VOTable kaynağı", short: "TAP", color: "#22d3ee", desc: "Canlı TAP sorgusundan gelen geçici koordinat" },
};

export type Band = "soft" | "med" | "hard" | "multi";

export interface SkySource {
  id: string;
  name: string;
  alt?: string;
  ra: number;
  dec: number;
  cat: SkyCategory;
  band: Band;
  flux: number; // ph cm^-2 s^-1 (2-10 keV, ~)
  dist: string;
  instr: string;
  year: number;
  note: string;
  missions: string[];
}

const S = (
  id: string,
  name: string,
  ra: number,
  dec: number,
  cat: SkyCategory,
  band: Band,
  flux: number,
  dist: string,
  instr: string,
  year: number,
  note: string,
  missions: string[],
  alt?: string
): SkySource => ({ id, name, ra, dec, cat, band, flux, dist, instr, year, note, missions, alt });

export const SKY_SOURCES: SkySource[] = [
  // --- Galaktik merkez ---
  S("sgr-a-star", "Sagittarius A*", 266.417, -28.936, "gc", "multi", 2.1e-9, "26.000 ly", "Chandra ACIS", 1999,
    "Sgr A A*, galaksimizin 4,1 milyon Güneş kütleli süper kütleli kara deliği. X-ışını parlaklığı saniyeler içinde 100 kat değişebiliyor.",
    ["chandra", "xmm", "swift", "rxte", " INTEGRAL".trim(), "nicer"]),
  S("gc-nonthermal", "Galaktik Merkez Doğusal Filamanları", 266.42, -28.9, "gc", "med", 8e-10, "26.000 ly", "Chandra / MeerKAT", 1985,
    "Kuzey-güney yönlü manyetik filamanlar; sinkrotron + ters-Compton X-ışını.",
    ["chandra", "xmm", "integral"]),

  // --- Süpernova kalıntıları ---
  S("cas-a", "Cassiopeia A", 350.492, 58.948, "snr", "multi", 7.5e-6, "11.000 ly", "Chandra ACIS", 1947,
    "Genç Fe-kabuklu SNR. Chandra'nın en ikonik görüntüsü; Si, Fe, O kabukları ayrı ayrı çözüldü.",
    ["chandra", "xmm", "suzaku", "nustar", "rosat", "swift"]),
  S("sn-1987a", "SN 1987A", 83.822, -69.25, "snr", "hard", 1.1e-5, "168.000 ly", "Chandra / XMM", 1987,
    "LMC'de modern zamanların en parlak süpernovası; şok-kabuk etkileşimi 2000'lerde X-ışınında parladı.",
    ["chandra", "xmm", "suzaku", "integral"]),
  S("tycho", "Tycho (SN 1572)", 6.34, 64.143, "snr", "multi", 2.9e-7, "9.000 ly", "Chandra ACIS", 1572,
    "Tip Ia kalıntısı; yanma kabuğu ve azot zengin dış kabuk.",
    ["chandra", "xmm", "rosat", "suzaku"]),
  S("kepler", "Kepler (SN 1604)", 262.7, -21.474, "snr", "med", 3.4e-8, "20.000 ly", "Chandra / XMM", 1604,
    "Tip Ia; kalıntı gömülü ortamda oluştu, sert X-ışını baskın.",
    ["chandra", "xmm", "rosat"]),
  S("sn1006", "SN 1006", 225.55, -41.983, "snr", "multi", 8.4e-8, "7.200 ly", "Chandra / XMM", 1006,
    "En parlak historical kalıntı; ince Termal kenar şeritleri.",
    ["chandra", "xmm", "rosat"]),
  S("ic443", "IC 443 (Denizanası)", 94.1, 22.58, "snr", "soft", 1.6e-7, "5.000 ly", "XMM EPIC", 1952,
    "Moleküler bulutla etkileşen yaşlı kalıntı; O, Ne, Fe şeritleri.",
    ["chandra", "xmm", "rosat", "swift"]),
  S("w49b", "W49B", 287.8, 9.16, "snr", "hard", 4.2e-7, "35.000 ly", "Chandra ACIS", 1973,
    "Çift kutuplu, muhtemelen 1680 yılındaki bir patlama; Fe-K kabuğu.",
    ["chandra", "nustar", "xmm"]),
  S("puppis-a", "Puppis A", 126.16, -42.85, "snr", "soft", 9.5e-8, "6.000 ly", "Chandra ACIS", 1955,
    "Oksijen zengin döküntü parçaları; yüksek hızda fırlatılan yıldız çekirdeği.",
    ["chandra", "rosat", "xmm"]),
  S("cygnus-loop", "Cygnus Loop", 311.5, 30.7, "snr", "soft", 4.8e-8, "1.800 ly", "Chandra / ROSAT", 1952,
    "Yaşlı kabuk kalıntısı; 2-3 keV termal emisyon ve ince O şeritleri.",
    ["chandra", "rosat", "xmm", "suzaku"]),
  S("vela-snr", "Vela SNR (G263.9-3.3)", 128.75, -45.18, "snr", "multi", 6.5e-8, "950 ly", "Chandra / IXPE", 1951,
    "Pulsar rüzgârı kabuğu ve merkezî pulsar; IXPE ile polarizasyon haritası.",
    ["chandra", "xmm", "integral", "ixpe", "rosat"]),
  S("rxj1713", "RX J1713.7-3946", 258.45, -39.76, "snr", "hard", 1.9e-8, "9.000 ly", "H.E.S.S. / Chandra", 1997,
    "Kosmik ışın hızlandıran SNR; gama ışını kaynağı olarak doğrulandı.",
    ["chandra", "xmm", "fermi"]),
  S("g112", "G11.2-0.3", 275.4, -6.14, "snr", "hard", 1.1e-8, "10.000 ly", "Chandra ACIS", 1898,
    "Demir zengin kalıntı; 1898'de naked-eye süpernova adayı.",
    ["chandra", "nustar"]),
  S("n132d", "N132D (LMC)", 84.92, -69.1, "snr", "soft", 2.4e-8, "166.000 ly", "Chandra ACIS", 1951,
    "Büyük Macellan Bulutu'nda genç SNR; C, N, O, Ne zengin kabuk.",
    ["chandra", "xmm", "rosat"]),
  S("simeis147", "Simeis 147", 93.3, 18.0, "snr", "soft", 1.2e-9, "3.000 ly", "ROSAT PSPC", 1950,
    "Yaş, filamentli kalıntı; yerinde bir pulsar barındırır.",
    ["rosat", "chandra"]),

  // --- PWN / pulsarlar ---
  S("crab", "Yengeç Nebulası (Crab)", 83.633, 22.014, "pwn", "multi", 2.7e-7, "6.500 ly", "Chandra ACIS", 1054,
    "Tarihî SN 1054 kalıntısı + PSR B0531+21. X-ışını halkaları ve jet; tüm görevlerle tekrar tekrar gözlendi.",
    ["chandra", "xmm", "nustar", "swift", "fermi", "integral", "suzaku", "ixpe", "rosat", "rxte"]),
  S("geminga", "Geminga (PSR B0633+17)", 98.842, 17.76, "psr", "multi", 5.4e-10, "250 ly", "Fermi LAT / XMM", 1972,
    "Radyo-karanlık gama pulsarı; manyetosfer + terminal şok emisyonu.",
    ["xmm", "fermi", "chandra"]),
  S("vela-psr", "Vela Pulsarı (PSR B0833-45)", 128.836, -45.176, "psr", "multi", 1.3e-6, "950 ly", "IXPE / Chandra", 1968,
    "En parlak genç pulsar; glitch'leri ve jetini IXPE polarizasyonuyla gösterdi.",
    ["ixpe", "chandra", "xmm", "integral", "fermi"]),
  S("b1509", "PSR B1509-58 (Nadir Nebulası)", 228.0, -58.99, "pwn", "hard", 2.1e-8, "17.000 ly", "Chandra ACIS", 1982,
    "'El' şeklinde filamentler; pulsar rüzgârı tarafından iyonize edilen gaz.",
    ["chandra", "xmm", "integral"]),
  S("j0537", "PSR J0537-6910", 84.6, -69.36, "psr", "hard", 4.5e-11, "168.000 ly", "Chandra / Fermi", 1999,
    "LMC'de en hızlı spin-up yapan genç pulsar.",
    ["chandra", "fermi"]),
  S("b0540", "PSR B0540-69", 85.3, -69.31, "pwn", "med", 3.2e-11, "168.000 ly", "Chandra HRC", 1985,
    "LMC'deki Crab benzeri genç pulsar; zamanlama standardı.",
    ["chandra", "xmm"]),

  // --- Manyetarlar / ACR ---
  S("1e1207", "1E 1207.9-5238", 181.98, -52.65, "mag", "soft", 2.4e-12, "16.000 ly", "Chandra ACIS", 2002,
    "Soğuyan tek başına manyetar; atmosfer çizgi spektrumu ölçülen ilk nötron yıldızı.",
    ["chandra", "xmm", "integral"]),
  S("sgr1806", "SGR 1806-20", 272.16, -20.41, "mag", "hard", 9.0e-8, "50.000 ly", "Chandra / Swift", 1979,
    "2004 dev parıltısı: 0,1 saniyede Güneş'in 250.000 yıllık ışığı kadar enerji; galaksimizdeki en güçlü patlama.",
    ["chandra", "swift", "integral", "fermi", "rxte"]),
  S("sgr1900", "SGR 1900+14", 251.79, -43.98, "mag", "hard", 3.4e-8, "28.000 ly", "BeppoSAX / RXTE", 1979,
    "1998 ve 2001 dev parıltıları; galaktik düzleme yakın küme içinde.",
    ["rxte", "integral", "chandra"]),

  // --- Yüksek kütleli ikililer ---
  S("cygx3", "Cygnus X-3", 265.9, 3.836, "hmxb", "multi", 1.4e-8, "30.000 ly", "Fermi LAT / NuSTAR", 1971,
    "Yengeç bulutsusu içindeki gizli ikili; 4,8 saat yörünge, gama jetleri.",
    ["nustar", "fermi", "swift", "rxte", "chandra", "xmm"]),
  S("velax1", "Vela X-1", 142.0, -40.75, "hmxb", "hard", 2.4e-8, "9.400 ly", "NuSTAR / IXPE", 1975,
    "Eclipse'lu akresyon ikilisi; IXPE ile manyetik kutuplu akresyon geometrisi ölçüldü.",
    ["ixpe", "nustar", "integral", "xmm", "suzaku"]),
  S("gx3012", "GX 301-2", 186.29, -62.92, "hmxb", "hard", 1.7e-8, "10.000 ly", "INTEGRAL / NuSTAR", 1977,
    "Uzun dönemli pulsar; Be yıldızından disk geçişlerinde parlıyor.",
    ["integral", "nustar", "xmm", "suzaku"]),
  S("4u1700", "4U 1700-37", 255.43, -38.28, "hmxb", "hard", 3.5e-8, "6.000 ly", "NuSTAR / IXPE", 1971,
    "Iapetus sistemi; akresyon kolonu IXPE polarizasyonuyla haritalandı.",
    ["ixpe", "nustar", "integral", "chandra"]),
  S("herx1", "Hercules X-1", 237.6, 35.52, "hmxb", "med", 1.8e-8, "11.000 ly", "NICER / Chandra", 1972,
    "1,24 saniye pulsar; Massive Be yıldızı. X-ışını zamanlamasının kilometre taşı.",
    ["nicer", "chandra", "xmm", "rxte", "swift"]),
  S("xper", "X Persei", 61.55, 31.42, "hmxb", "med", 1.2e-9, "1.800 ly", "XMM / NICER", 1972,
    "Eclipse'siz Be/pulsar sistemi; propeller rejiminde değişkenlik.",
    ["xmm", "nicer", "swift", "chandra"]),

  // --- Düşük kütleli ikililer ---
  S("scox1", "Scorpius X-1", 244.99, -15.63, "lmxb", "soft", 3.5e-7, "2.900 ly", "NICER / RXTE", 1962,
    "Güneş sistemi dışı ilk X-ışını kaynağı (Giacconi 1962). Nükleer alevlenme zamanlamasıyla nötron yıldızı durum denklemini kısıtlıyor.",
    ["nicer", "rxte", "chandra", "xmm", "swift", "rosat"]),
  S("cygx2", "Cygnus X-2", 309.65, 38.22, "lmxb", "med", 1.5e-8, "10.000 ly", "RXTE / NuSTAR", 1968,
    "6,9 saniye pulsarlı LMXB; geçiş (flip-flop) rejimlerinin kaynağı.",
    ["rxte", "nustar", "chandra", "xmm"]),
  S("gx51", "GX 5-1", 265.06, -35.1, "lmxb", "hard", 6.0e-9, "25.000 ly", "NuSTAR / Swift", 1976,
    "Galaktik şiş parıltısı (bulge outburst) kaynağı; galaktik şiş içinde.",
    ["nustar", "swift", "integral", "rxte"]),
  S("4u1820", "4U 1820-30 (Terzan 5)", 275.1, -30.3, "lmxb", "med", 2.4e-8, "26.000 ly", "NuSTAR / RXTE", 1977,
    "Küremsel küme içindeki ilk X-ışını kaynağı; kHz QPO'ların doğum yeri.",
    ["rxte", "nustar", "chandra", "integral"]),
  S("circx1", "Circinus X-1", 213.44, -62.17, "lmxb", "hard", 2.2e-9, "24.000 ly", "Chandra / NuSTAR", 1976,
    "Je-ışıklı mikrokuazar; Chandra jeti net biçimde çözdü.",
    ["chandra", "nustar", "xmm", "swift"]),

  // --- Kara delik adayları ---
  S("cygx1", "Cygnus X-1", 299.59, 35.2, "bh", "multi", 1.6e-8, "6.100 ly", "NuSTAR / Chandra", 1964,
    "İlk kabul edilen kara delik adayı (Bolton 1972). 2021'de HDES ile kütlesi 21 M☉ ölçüldü.",
    ["nustar", "chandra", "swift", "rxte", "integral", "xmm", "fermi"]),
  S("grs1915", "GRS 1915+105 (Microquasar)", 288.8, 10.946, "bh", "hard", 4.2e-8, "28.000 ly", "Chandra / RXTE", 1992,
    "Süperluminal jetler; 'gator' ve 'heartbeat' akresyon rejimleri.",
    ["chandra", "rxte", "nustar", "integral"]),
  S("ss433", "SS 433", 287.96, 4.98, "bh", "hard", 2.7e-8, "18.000 ly", "Chandra / XRISM", 1977,
    "Precesyon yapan relativistik jetler; Doppler-mavi ve kırmızı Fe emisyon çizgileri.",
    ["chandra", "xmm", "suzaku", "xrism", "rxte"]),
  S("v404cyg", "V404 Cygni", 281.52, 32.36, "bh", "multi", 8.0e-9, "9.000 ly", "Swift / NuSTAR", 1989,
    "2015'te 26 yıl sonra patladı; Swift ile anında takip edildi.",
    ["swift", "nustar", "chandra", "integral", "fermi"]),
  S("gro1655", "GRO J1655-40", 253.82, -39.81, "bh", "med", 6.5e-9, "11.000 ly", "RXTE / Chandra", 1994,
    "Superluminal jetli mikrokuazar; spektroskopik kara delik kütlesi ölçülen ilk sistemlerden.",
    ["rxte", "chandra", "swift"]),
  S("4u1543", "4U 1543-47 (QT Muscae)", 236.87, -47.6, "bh", "multi", 3.0e-9, "11.000 ly", "RXTE / Suzaku", 1976,
    "Klasik transient; 1983 patlamasında disk iç yörünge frekansı izlendi.",
    ["rxte", "suzaku", "xmm", "swift"]),
  S("maxi1820", "MAXI J1820+070", 275.24, 7.07, "bh", "multi", 1.1e-9, "10.000 ly", "MAXI / NICER", 2018,
    "ISS üzerindeki MAXI tarafından keşfedilen transient; IXPE ile korona geometrisi tartışması.",
    ["maxi", "nicer", "ixpe", "swift", "nustar"]),
  S("lmcx3", "LMC X-3", 85.06, -69.33, "bh", "hard", 1.5e-8, "168.000 ly", "NuSTAR / Chandra", 1977,
    "Büyük Macellan Bulutu'nda kararlı karadelik ikilisi; 4,4 yörünge.",
    ["nustar", "chandra", "xmm", "rxte"]),

  // --- AGN ---
  S("m87", "M87* (Virgo A / 3C 274)", 187.706, 12.391, "agn", "multi", 1.6e-10, "53,5 milyon ly", "Chandra ACIS", 1966,
    "EHT'nin ilk kara delik görüntüsünün ev sahibi; 1,5 kpc'lik X-ışını jeti ve halka sistemi.",
    ["chandra", "xmm", "swift", "rosat", "fermi", "integral", "nustar"]),
  S("ngc1275", "NGC 1275 (Perseus A)", 49.95, 41.51, "agn", "multi", 2.4e-10, "240 milyon ly", "Chandra / XMM", 1974,
    "Perseus kümesi çekirdeği; kuyruklu gaz filamanları ve soğuk akış.",
    ["chandra", "xmm", "swift", "rosat", "fermi"]),
  S("cena", "Centaurus A (NGC 5128)", 201.365, -43.019, "agn", "multi", 3.8e-9, "12 milyon ly", "Chandra / eROSITA", 1949,
    "En yakın radyo galaksisi; düz, kuvvetli X-ışını jeti ve ev sahibi galaksi kaynağı.",
    ["chandra", "xmm", "swift", "suzaku", "fermi", "srg"]),
  S("ngc4151", "NGC 4151", 182.635, 39.404, "agn", "hard", 7.0e-10, "52 milyon ly", "XMM RGS / NuSTAR", 1966,
    "Seyfert 1; warm absorber O VII / O VIII çizgilerinin arketipi.",
    ["xmm", "nustar", "suzaku", "swift", "chandra"]),
  S("3c273", "3C 273", 187.278, 2.053, "agn", "multi", 1.2e-9, "2,4 milyar ly", "Chandra / Fermi", 1963,
    "İlk kuazar (Schmidt 1963); jet tabanında parlak düğüm.",
    ["chandra", "xmm", "fermi", "swift", "rosat"]),
  S("mrk421", "Mrk 421", 166.114, 18.519, "agn", "hard", 1.5e-9, "470 milyon ly", "Fermi / Swift", 1968,
    "BL Lac; HESS/MAGIC ile birlikte ilk TeV X-ışını bağlantılı kaynak.",
    ["fermi", "swift", "chandra", "xmm"]),
  S("mrk501", "Mrk 501", 254.78, 39.85, "agn", "hard", 1.1e-9, "550 milyon ly", "Fermi / INTEGRAL", 1995,
    "TeV blazara; X-ışını spektral kırılmaları hızlanma modelini test ediyor.",
    ["fermi", "integral", "swift", "xmm", "chandra"]),
  S("ngc1068", "NGC 1068", 40.74, 0.0, "agn", "hard", 6.0e-10, "52 milyon ly", "NuSTAR / XRISM", 1959,
    "Seyfert 2; Compton-kalın torusun 6,4 keV Fe-K çizgisi NuSTAR ile açığa çıktı.",
    ["nustar", "xmm", "swift", "chandra", "xrism"]),
  S("blac", "BL Lacertae", 336.93, 46.22, "agn", "multi", 7.0e-11, "900 milyon ly", "Swift / Fermi", 1968,
    "BL Lac sınıfının atası; sıfır emisyon çizgili spektrum.",
    ["swift", "fermi", "chandra"]),
  S("ngc253", "NGC 253 (Heykel Galaksisi)", 11.89, -25.29, "galaxy", "soft", 2.0e-11, "11,4 milyon ly", "Chandra ACIS", 1783,
    "Yıldız oluşum galaksisinde 250+ X-ışını kaynağı; koronal ve LMXB karışımı.",
    ["chandra", "xmm", "swift"]),

  // --- Küme içi gaz ---
  S("coma", "Coma Kümesi (Abell 1656)", 195.0, 27.98, "cluster", "soft", 3.0e-10, "330 milyon ly", "Chandra / XMM", 1970,
    "Sıcak ICM (8 keV), soğuk akış tartışmaları ve X-ışını ardıllarının (ripples) keşfi.",
    ["chandra", "xmm", "rosat", "suzaku", "srg"]),
  S("bullet", "1E 0657-56 (Kurşun Küme)", 104.66, -55.95, "cluster", "hard", 4.0e-11, "3,7 milyar ly", "Chandra ACIS", 2004,
    "Küme çarpışmasında gaz-kara madde ayrımı; karanlık madde için doğrudan kanıt.",
    ["chandra", "xmm", "suzaku"]),
  S("fornax", "Fornax Kümesi", 54.6, -35.4, "cluster", "soft", 8.0e-11, "62 milyon ly", "eROSITA / XMM", 1970,
    "Yakın, gevşek küme; soğuk gaz filamentleri ve cD galaksisi M87 benzeri çekirdek.",
    ["xmm", "chandra", "srg", "rosat"]),
  S("perseus-icm", "Perseus Küme Gazı", 49.9, 41.3, "cluster", "soft", 1.1e-10, "240 milyon ly", "XRISM Resolve", 1975,
    "XRISM, küme merkezinde türbülansı ~160 km/s ile sınırladı; sıcaklık haritası.",
    ["xrism", "chandra", "xmm", "suzaku"]),

  // --- Galaksiler / düzensiz ---
  S("m31", "M31 (Andromeda)", 10.685, 41.269, "galaxy", "multi", 2.2e-11, "2,5 milyon ly", "XMM / Chandra", 1974,
    "1.000'den fazla X-ışını kaynağı çözüldü: LMXB, SNR, koronal yıldızlar.",
    ["xmm", "chandra", "swift", "rosat", "suzaku"]),
  S("m33", "M33 (Üçgen)", 23.462, 30.66, "galaxy", "soft", 9.0e-12, "2,7 milyon ly", "XMM / Chandra", 1978,
    "Yıldız oluşum bölgeleri ve ultra parlak X-ışını kaynakları (M33 X-7).",
    ["xmm", "chandra", "rosat"]),
  S("lmc", "Büyük Macellan Bulutu", 80.9, -69.76, "galaxy", "multi", 5.5e-11, "163.000 ly", "XMM / ROSAT", 1977,
    "Düşük metaliklikli yıldız popülasyonlarının X-ışını laboratuvarı.",
    ["xmm", "chandra", "rosat", "swift", "integral"]),
  S("smc", "Küçük Macellan Bulutu", 13.2, -72.91, "galaxy", "soft", 3.0e-11, "200.000 ly", "ROSAT / XMM", 1979,
    "SMB X-1 (en parlak LMXB) ve SN 1994D; düşük metal X-ışını spektrumları.",
    ["rosat", "xmm", "chandra"]),
  S("m82", "M82 (Siyar Galaksisi)", 148.93, 69.68, "galaxy", "multi", 1.0e-9, "12 milyon ly", "Chandra / NuSTAR", 1961,
    "Yıldız oluşum patlaması (starburst) galaksisi; 4,6 kpc'lik termal süper-kuyruk (superwind).",
    ["chandra", "nustar", "xmm", "swift", "suzaku"]),

  // --- ULX ---
  S("m82x1", "M82 X-1", 148.96, 69.68, "ulx", "hard", 1.0e-9, "12 milyon ly", "NuSTAR / XMM", 2000,
    "Aşırı parlak X-ışını kaynağı; ~100–400 M☉ arası kütle tartışması (intermediate BH).",
    ["nustar", "xmm", "chandra", "swift", "suzaku"]),
  S("ngc5408x1", "NGC 5408 X-1", 210.93, -31.22, "ulx", "med", 3.2e-10, "24 milyon ly", "Chandra / XMM", 2002,
    "Kuyruklu ULX; manyetosferik sızdıran korona modelleri için test.",
    ["chandra", "xmm", "swift"]),

  // --- GRB'ler ---
  S("grb221009a", "GRB 221009A (BOAT)", 316.9, -32.64, "grb", "multi", 1.0e-6, "2,4 milyar ly", "Fermi / Swift / NICER", 2022,
    "'Yüzyılın Patlaması': tarihin en parlak GRB'si. Fermi/LAT 4 TeV'a kadar foton gördü.",
    ["fermi", "swift", "nicer", "maxi", "integral"]),
  S("grb170817a", "GRB 170817A / AT2017gfo", 197.45, -23.38, "grb", "soft", 4.0e-12, "130 milyon ly", "Fermi GBM / Chandra", 2017,
    "İki nötron yıldızının birleşmesi: GW170817 kütle çekimi dalgası + gama + optik + X-ışını çoklu-mesaj astronomisi.",
    ["fermi", "chandra", "xmm", "swift"]),
  S("grb130427a", "GRB 130427A", 166.12, 38.31, "grb", "multi", 2.0e-7, "12,8 milyar ly", "Fermi / Swift", 2013,
    "En parlak ikinci GRB; 900 saniyede 94 GeV foton — gecikmeli emisyon modellerini test etti.",
    ["fermi", "swift", "chandra"]),

  // --- Küresel kümeler / ek ---
  S("omegacen", "Omega Centauri (NGC 5139)", 208.17, -47.4, "lmxb", "soft", 2.4e-11, "15.800 ly", "Chandra ACIS", 1990,
    "140+ milisaniye pulsar ve 20 LMXB; küresel küme X-ışını arşivi.",
    ["chandra", "xmm", "swift", "rosat"]),
  S("m15", "M15 (NGC 7079)", 322.5, 12.17, "lmxb", "soft", 6.0e-12, "33.600 ly", "Chandra", 1996,
    "Küresel kümedeki ilk karadelik adayı: M15 P-14 (Chandra X-7).",
    ["chandra", "xmm", "rosat"]),
  S("loop1", "Loop I (Yerel Baloncuk Kabuğu)", 155.0, 45.0, "snr", "soft", 5.0e-10, "~100-300 ly", "ROSAT / eROSITA", 1977,
    "Yerel yıldızlararası baloncuğun ince kabuğu; tüm gökyüzünde yaygın termal 0,1 keV emisyonu.",
    ["rosat", "suzaku", "srg", "xmm"]),
];

// Cone-search için isim takma adları
export const ALIASES: Record<string, string> = {
  crab: "crab",
  "crab nebula": "crab",
  "yengeç": "crab",
  m31: "m31",
  andromeda: "m31",
  "cygnus x-1": "cygx1",
  cygx1: "cygx1",
  "sgr a*": "sgr-a-star",
  "galaktik merkez": "sgr-a-star",
  "galactic center": "sgr-a-star",
  m87: "m87",
  "cas a": "cas-a",
  casa: "cas-a",
  lmc: "lmc",
  smc: "smc",
  "m82": "m82",
  "grb 221009a": "grb221009a",
  boat: "grb221009a",
  "170817a": "grb170817a",
  "ss 433": "ss433",
  "vela x-1": "velax1",
  "herc x-1": "herx1",
  "mrk 421": "mrk421",
  "3c 273": "3c273",
  "centaurus a": "cena",
  "coma": "coma",
  "bullet": "bullet",
  "omega centauri": "omegacen",
};

export function findSource(id: string) {
  return SKY_SOURCES.find((s) => s.id === id) ?? null;
}

export function resolveName(q: string): SkySource | null {
  const n = q.trim().toLowerCase();
  if (!n) return null;
  const aliasHit = ALIASES[n];
  if (aliasHit) return findSource(aliasHit);
  const exact = SKY_SOURCES.find((s) => s.name.toLowerCase() === n);
  if (exact) return exact;
  const part = SKY_SOURCES.filter(
    (s) =>
      s.name.toLowerCase().includes(n) ||
      (s.alt ?? "").toLowerCase().includes(n) ||
      s.id.includes(n)
  );
  return part[0] ?? null;
}

// --- Koordinat dönüşümleri ---
const D2R = Math.PI / 180;
const R2D = 180 / Math.PI;
const RA_G = 192.85948 * D2R;
const DE_G = 27.12825 * D2R;
const L_NCP = 122.93192 * D2R;

export function eqToGal(ra: number, dec: number): { l: number; b: number } {
  const a = ra * D2R;
  const d = dec * D2R;
  const sb = Math.sin(DE_G) * Math.sin(d) + Math.cos(DE_G) * Math.cos(d) * Math.cos(a - RA_G);
  const b = Math.asin(Math.max(-1, Math.min(1, sb)));
  const y = Math.cos(d) * Math.sin(a - RA_G);
  const x = Math.sin(d) * Math.cos(DE_G) - Math.cos(d) * Math.sin(DE_G) * Math.cos(a - RA_G);
  let l = L_NCP - Math.atan2(y, x);
  l = ((l * R2D) % 360 + 360) % 360;
  return { l, b: b * R2D };
}

export function galToEq(l: number, b: number): { ra: number; dec: number } {
  const ll = l * D2R;
  const bb = b * D2R;
  const sd = Math.sin(bb) * Math.sin(DE_G) + Math.cos(bb) * Math.cos(DE_G) * Math.cos(L_NCP - ll);
  const dec = Math.asin(Math.max(-1, Math.min(1, sd)));
  const y = Math.cos(bb) * Math.sin(L_NCP - ll);
  const x = Math.sin(bb) * Math.cos(DE_G) - Math.cos(bb) * Math.sin(DE_G) * Math.cos(L_NCP - ll);
  let ra = RA_G + Math.atan2(y, x);
  ra = ((ra * R2D) % 360 + 360) % 360;
  return { ra, dec: dec * R2D };
}

export function angSep(ra1: number, d1: number, ra2: number, d2: number): number {
  const a1 = ra1 * D2R;
  const a2 = ra2 * D2R;
  const d1r = d1 * D2R;
  const d2r = d2 * D2R;
  const c = Math.sin(d1r) * Math.sin(d2r) + Math.cos(d1r) * Math.cos(d2r) * Math.cos(a1 - a2);
  return Math.acos(Math.max(-1, Math.min(1, c))) * R2D;
}

export interface ConeHit {
  source: SkySource;
  sep: number;
  gal: { l: number; b: number };
}

export function coneSearch(ra: number, dec: number, radiusDeg: number): ConeHit[] {
  return SKY_SOURCES.map((source) => ({
    source,
    sep: angSep(ra, dec, source.ra, source.dec),
    gal: eqToGal(source.ra, source.dec),
  }))
    .filter((h) => h.sep <= radiusDeg)
    .sort((a, b) => a.sep - b.sep);
}

export function fmtRa(ra: number): string {
  const h = ra / 15;
  const hh = Math.floor(h);
  const mm = Math.floor((h - hh) * 60);
  const ss = (((h - hh) * 60) - mm) * 60;
  return `${String(hh).padStart(2, "0")}h ${String(mm).padStart(2, "0")}m ${ss.toFixed(1)}s`;
}

export function fmtDec(dec: number): string {
  const sign = dec < 0 ? "−" : "+";
  const a = Math.abs(dec);
  const dd = Math.floor(a);
  const mm = Math.floor((a - dd) * 60);
  const ss = (((a - dd) * 60) - mm) * 60;
  return `${sign}${String(dd).padStart(2, "0")}° ${String(mm).padStart(2, "0")}′ ${ss.toFixed(0)}″`;
}

export function fmtFlux(f: number): string {
  const e = Math.floor(Math.log10(f));
  const m = f / Math.pow(10, e);
  return `${m.toFixed(1)}×10${sup(e)} ph cm⁻² s⁻¹`;
}

function sup(n: number): string {
  const map: Record<string, string> = { "-": "⁻", "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹" };
  return String(n).split("").map((c) => map[c] ?? c).join("");
}

// --- Overlay geometrileri (galaktik koordinatlarda, yaklaşık) ---

export const FERMI_BUBBLES_N: [number, number][] = [
  [0, 9], [14, 14], [24, 26], [27, 38], [22, 49], [12, 56], [0, 58],
  [-12, 56], [-22, 49], [-27, 38], [-24, 26], [-14, 14], [0, 9],
];

export const FERMI_BUBBLES_S: [number, number][] = FERMI_BUBBLES_N.map(([l, b]) => [l, -b]);

export const MAGELLANIC_STREAM: [number, number][] = [
  [280, -34], [292, -44], [305, -54], [325, -63], [348, -68], [14, -69],
  [42, -63], [70, -54], [95, -44], [112, -33],
];

export const LEADING_ARM: [number, number][] = [
  [112, -33], [125, -28], [140, -24], [155, -22],
];

export const LOOP_I: [number, number][] = [
  [205, 8], [195, 25], [178, 42], [160, 56], [145, 66], [135, 74],
];

// English display names for catalogue entries whose canonical name is Turkish.
export const SOURCE_NAME_EN: Record<string, string> = {
  "gc-nonthermal": "Galactic Center Non-Thermal Filaments",
  "ic443": "IC 443 (Jellyfish)",
  "crab": "Crab Nebula (Crab)",
  "vela-psr": "Vela Pulsar (PSR B0833-45)",
  "b1509": "PSR B1509-58 (Hand Nebula)",
  "coma": "Coma Cluster (Abell 1656)",
  "bullet": "1E 0657-56 (Bullet Cluster)",
  "fornax": "Fornax Cluster",
  "perseus-icm": "Perseus Cluster Gas",
  "m33": "M33 (Triangulum)",
  "lmc": "Large Magellanic Cloud",
  "smc": "Small Magellanic Cloud",
  "loop1": "Loop I (Local Bubble Shell)",
};

export function sourceName(s: SkySource, lang: "tr" | "en"): string {
  return lang === "en" ? (SOURCE_NAME_EN[s.id] ?? s.name) : s.name;
}

export const CATEGORY_EN: Record<SkyCategory, { label: string; desc: string }> = {
  gc: { label: "Galactic Center", desc: "Sagittarius A* and the hot gas surrounding it" },
  snr: { label: "Supernova Remnant", desc: "Remnant shells of stellar explosions; Fe, Si, O line emission" },
  pwn: { label: "Pulsar Wind Nebula", desc: "Synchrotron nebula powered by a rapidly rotating neutron star" },
  psr: { label: "Isolated Pulsar", desc: "Magnetospheric thermal + non-thermal emission" },
  hmxb: { label: "High-Mass X-ray Binary", desc: "Accretion from an O/B star; mostly variable X-ray sources" },
  lmxb: { label: "Low-Mass X-ray Binary", desc: "Accretion disk + corona; type I thermonuclear bursts" },
  bh: { label: "Black Hole Candidate", desc: "X-ray transients and microquasars" },
  mag: { label: "Magnetar / ACR", desc: "Neutron stars powered by magnetic field energy" },
  agn: { label: "Active Galactic Nucleus", desc: "Supermassive black-hole jets and tori" },
  cluster: { label: "Galaxy Cluster", desc: "Hot intracluster medium (ICM); bremsstrahlung" },
  galaxy: { label: "Normal / Star-Forming Galaxy", desc: "Stellar sources, supernova remnants, LMXB population" },
  grb: { label: "Gamma-Ray Burst", desc: "Afterglows of cosmological transient explosions" },
  ulx: { label: "Ultraluminous X-ray Source", desc: "Above 10³⁹ erg/s; intermediate-mass black-hole candidate" },
  tap: { label: "TAP VOTable source", desc: "Ad-hoc coordinates from a live TAP query" },
};

export function categoryLabel(c: Category, lang: "tr" | "en"): string {
  return lang === "en" ? (CATEGORY_EN[c.key]?.label ?? c.label) : c.label;
}

export function categoryDesc(c: Category, lang: "tr" | "en"): string {
  return lang === "en" ? (CATEGORY_EN[c.key]?.desc ?? c.desc) : c.desc;
}

export const SOURCE_NOTE_EN: Record<string, string> = {
  crab: "Historical SN 1054 remnant + PSR B0531+21. X-ray rings and jet; observed repeatedly by every mission.",
  "cas-a": "Young Fe-shell SNR. One of Chandra's most iconic images; Si, Fe and O shells resolved separately.",
  "sgr-a-star": "The 4.1 million solar-mass supermassive black hole at the center of our Galaxy. X-ray luminosity can vary by a factor of 100 within seconds.",
  m87: "Host of the EHT's first black-hole image, with a 1.5 kpc X-ray jet and ring system.",
  "cygx1": "First accepted black-hole candidate (Bolton 1972); mass measured as 21 solar masses in 2021.",
  "sco-x1": "First extrasolar X-ray source (Giacconi 1962); constrains the neutron-star equation of state via nuclear burst timing.",
  "sn1987a": "The brightest supernova of modern times in the LMC; shock-breakout interaction lit up in X-rays in the 2000s.",
  "vela-psr": "Brightest young pulsar; glitches and jet revealed by IXPE polarimetry.",
};
