// HEASARC arşivindeki başlıca görevlerin meta verisi

export interface Mission {
  id: string;
  name: string;
  dir: string; // FTP dizin adı
  agency: string;
  launch: number;
  end: number | null; // null = aktif
  energyMin: number; // keV
  energyMax: number; // keV
  instruments: string[];
  status: "active" | "archived" | "legacy";
  description: string;
  dataVolumeTB: number;
  observations: number;
  color: string; // hex
}

export const MISSIONS: Mission[] = [
  {
    id: "fermi",
    name: "Fermi Gamma-ray Space Telescope",
    dir: "fermi",
    agency: "NASA",
    launch: 2008,
    end: null,
    energyMin: 10,
    energyMax: 300000,
    instruments: ["LAT", "GBM"],
    status: "active",
    description:
      "Gama ışını astronomisinin amiral gemisi. LAT, 20 MeV–300 GeV aralığında gökyüzünü tarar; GBM, gama ışını patlamalarını (GRB) anında yakalar. 15 yılı aşkın süredir her 3 saatte bir tüm gökyüzünü tarıyor.",
    dataVolumeTB: 12.4,
    observations: 284000,
    color: "#f59e0b",
  },
  {
    id: "chandra",
    name: "Chandra X-ray Observatory",
    dir: "chandra",
    agency: "NASA",
    launch: 1999,
    end: null,
    energyMin: 0.1,
    energyMax: 10,
    instruments: ["ACIS", "HRC", "LETG", "HETG"],
    status: "active",
    description:
      "NASA'nın Büyük Gözlemevleri'nden biri. 0.5 arcsec'lik olağanüstü açısal çözünürlüğüyle X-ışını gökyüzünün en keskin görüntülerini verir. ACIS ve HRC dedektörleri 25 yılı aşkın süredir çalışıyor.",
    dataVolumeTB: 8.2,
    observations: 9200,
    color: "#22d3ee",
  },
  {
    id: "xmm",
    name: "XMM-Newton",
    dir: "xmm",
    agency: "ESA",
    launch: 1999,
    end: null,
    energyMin: 0.1,
    energyMax: 12,
    instruments: ["EPIC-pn", "EPIC-MOS", "RGS", "OM"],
    status: "active",
    description:
      "ESA'nın X-ışını gözlemevi. EPIC kameraları geniş görüş alanı ve yüksek duyarlılık sunar; RGS, yüksek çözünürlüklü spektrumlar sağlar. 40 saatlik eliptik yörüngesiyle derin gözlemler yapar.",
    dataVolumeTB: 9.6,
    observations: 7800,
    color: "#34d399",
  },
  {
    id: "swift",
    name: "Neil Gehrels Swift Observatory",
    dir: "swift",
    agency: "NASA",
    launch: 2004,
    end: null,
    energyMin: 0.3,
    energyMax: 150,
    instruments: ["BAT", "XRT", "UVOT"],
    status: "active",
    description:
      "GRB avcısı. BAT, patlamayı yakaladığı anda 60 saniye içinde uzay aracını hedefe döndürür; XRT ve UVOT anında takip gözlemi yapar. Çoklu dalga boyu hızlı tepki sisteminin öncüsü.",
    dataVolumeTB: 4.1,
    observations: 1650,
    color: "#f472b6",
  },
  {
    id: "nustar",
    name: "NuSTAR",
    dir: "nustar",
    agency: "NASA",
    launch: 2012,
    end: null,
    energyMin: 3,
    energyMax: 79,
    instruments: ["FPMA", "FPMB"],
    status: "active",
    description:
      "Odak düzlemi 10 metre uzakta olan ilk sert X-ışını teleskobu. 3–79 keV aralığında, daha önce hiç görüntülenememiş evreni açığa çıkardı: süper kütleli kara delikler, süpernova kalıntıları ve Compton kalın kaynaklar.",
    dataVolumeTB: 1.8,
    observations: 1400,
    color: "#fb923c",
  },
  {
    id: "nicer",
    name: "NICER (ISS)",
    dir: "nicer",
    agency: "NASA",
    launch: 2017,
    end: null,
    energyMin: 0.2,
    energyMax: 12,
    instruments: ["XTI (56 SDD)"],
    status: "active",
    description:
      "Uluslararası Uzay İstasyonu'na kurulu, 56 silikon drift dedektörüyle nötron yıldızlarının nabız profillerini ölçer. Zamanlama hassasiyeti mikro saniye mertebesindedir; yerçekimi dalgası kaynağı GW170817'yi de gözlemledi.",
    dataVolumeTB: 2.3,
    observations: 3200,
    color: "#a3e635",
  },
  {
    id: "ixpe",
    name: "IXPE",
    dir: "ixpe",
    agency: "NASA / ASI",
    launch: 2021,
    end: null,
    energyMin: 2,
    energyMax: 8,
    instruments: ["DU1", "DU2", "DU3"],
    status: "active",
    description:
      "X-ışını polarimetrisi çağını başlatan ilk uydu. Üç dedektör ünitesi, kara deliklerin etrafındaki madde akışının ve pulsarların manyetik alanlarının geometrisini polarizasyon ölçümleriyle haritalıyor.",
    dataVolumeTB: 0.9,
    observations: 480,
    color: "#e879f9",
  },
  {
    id: "xrism",
    name: "XRISM",
    dir: "xrism",
    agency: "JAXA / NASA",
    launch: 2023,
    end: null,
    energyMin: 0.3,
    energyMax: 12,
    instruments: ["Resolve", "Xtend"],
    status: "active",
    description:
      "Hitomi'nin halefi olan mikrokalorimetre teknolojisini hayata geçirdi. Resolve, ~5 eV enerji çözünürlüğüyle galaksi kümelerinin gaz akışlarını ve süpernova kalıntılarının Doppler haritalarını çıkarıyor.",
    dataVolumeTB: 0.6,
    observations: 210,
    color: "#60a5fa",
  },
  {
    id: "integral",
    name: "INTEGRAL",
    dir: "integral",
    agency: "ESA",
    launch: 2002,
    end: null,
    energyMin: 15,
    energyMax: 10000,
    instruments: ["IBIS", "SPI", "JEM-X", "OMC"],
    status: "active",
    description:
      "ESA'nın gama ışını gözlemevi. IBIS, kodlanmış maske görüntüleme ile 15 keV–10 MeV aralığında gökyüzünü haritalar; SPI, gama ışını çizgileriyle nükleosentez izlerini sürer.",
    dataVolumeTB: 5.4,
    observations: 2600,
    color: "#facc15",
  },
  {
    id: "rxte",
    name: "RXTE",
    dir: "rxte",
    agency: "NASA",
    launch: 1995,
    end: 2012,
    energyMin: 2,
    energyMax: 250,
    instruments: ["PCA", "HEXTE", "ASM"],
    status: "archived",
    description:
      "1995–2012 arasında X-ışını zamanlama astronomisinin bel kemiği. PCA, 2–60 keV'de muazzam toplama alanı sundu; ASM, 1996'dan 2012'ye kesintisiz X-ışını gökyüzü izlemesi yaptı. 17 yıllık arşivi hâlâ aktif araştırmalarda kullanılıyor.",
    dataVolumeTB: 3.2,
    observations: 7200,
    color: "#94a3b8",
  },
  {
    id: "suzaku",
    name: "Suzaku",
    dir: "suzaku",
    agency: "JAXA",
    launch: 2005,
    end: 2015,
    energyMin: 0.2,
    energyMax: 600,
    instruments: ["XIS", "HXD", "XRS"],
    status: "archived",
    description:
      "Japonya'nın X-ışını gözlemevi. XIS, geniş görüş alanlı CCD kameraları; HXD, 10–600 keV sert X-ışını/gama ışını dedektörü. Galaksi kümelerinin kimyasal evrimini ve kara delik çevrelerini inceledi.",
    dataVolumeTB: 2.7,
    observations: 1900,
    color: "#2dd4bf",
  },
  {
    id: "rosat",
    name: "ROSAT",
    dir: "rosat",
    agency: "MPE / NASA",
    launch: 1990,
    end: 1999,
    energyMin: 0.1,
    energyMax: 2.4,
    instruments: ["PSPC", "HRI"],
    status: "legacy",
    description:
      "İlk kapsamlı X-ışını gökyüzü taraması (RASS). 135.000'den fazla kaynak içeren kataloğu, yumuşak X-ışını astronomisinin temel referansıdır. PSPC ve HRI arşivleri hâlâ çapraz eşleştirme çalışmalarında kullanılır.",
    dataVolumeTB: 1.1,
    observations: 135000,
    color: "#64748b",
  },
  {
    id: "asca",
    name: "ASCA",
    dir: "asca",
    agency: "JAXA / NASA",
    launch: 1993,
    end: 2000,
    energyMin: 0.4,
    energyMax: 10,
    instruments: ["SIS", "GIS", "PSPC"],
    status: "legacy",
    description:
      "İlk X-ışını görüntüleme spektroskopisi uydusu. SIS CCD'leri, demir Kα çizgisi gibi spektral özellikleri ilk kez ayrıntılı gösterdi. 1990'ların X-ışını astronomisinin dönüm noktası.",
    dataVolumeTB: 0.4,
    observations: 2100,
    color: "#78716c",
  },
  {
    id: "ams02",
    name: "AMS-02 (ISS)",
    dir: "ams02",
    agency: "NASA / CERN",
    launch: 2011,
    end: null,
    energyMin: 0.5,
    energyMax: 1000000,
    instruments: ["TRD", "TOF", "RICH", "ECAL"],
    status: "active",
    description:
      "Uluslararası Uzay İstasyonu'nda kozmik ışınları ve antimaddeyi arayan manyetik spektrometre. Proton, helyum ve pozitron akılarını hassas ölçer; karanlık madde izlerini sürer.",
    dataVolumeTB: 6.8,
    observations: 0,
    color: "#38bdf8",
  },
  {
    id: "maxi",
    name: "MAXI (ISS)",
    dir: "maxi",
    agency: "JAXA",
    launch: 2009,
    end: null,
    energyMin: 2,
    energyMax: 30,
    instruments: ["GSC", "SSC"],
    status: "active",
    description:
      "ISS'e kurulu tüm gökyüzü izleme kamerası. 90 dakikada bir tüm gökyüzünü tarar; değişken X-ışını kaynaklarını, GRB'leri ve nova patlamalarını yakalar.",
    dataVolumeTB: 1.4,
    observations: 0,
    color: "#fbbf24",
  },
  {
    id: "srg",
    name: "SRG / eROSITA",
    dir: "srg",
    agency: "MPE / IKI",
    launch: 2019,
    end: null,
    energyMin: 0.2,
    energyMax: 10,
    instruments: ["eROSITA", "ART-XC"],
    status: "active",
    description:
      "Alman-Rus Spectrum-Roentgen-Gamma gözlemevi. eROSITA, 8 yıllık taramada ~3 milyon galaksi kümesi ve 1 milyon aktif galaktik çekirdek haritalayacak; ART-XC, sert X-ışınında gökyüzünü tarıyor.",
    dataVolumeTB: 3.9,
    observations: 0,
    color: "#4ade80",
  },
];

export const STATUS_LABEL: Record<Mission["status"], string> = {
  active: "Aktif Görev",
  archived: "Arşivlendi",
  legacy: "Tarihsel Arşiv",
};

export const TOTAL_STATS = {
  directories: 72,
  catalogs: 900,
  missions: 100,
  dataVolumeTB: 62,
  observations: 420000,
};

// English summaries of mission descriptions for the EN interface.
export const MISSION_DESCRIPTION_EN: Record<string, string> = {
  fermi: "Flagship of gamma-ray astronomy. LAT surveys the sky from 20 MeV to 300 GeV; GBM catches gamma-ray bursts in real time. For over 15 years it has scanned the whole sky every 3 hours.",
  chandra: "One of NASA's Great Observatories. With 0.5 arcsec angular resolution it delivers the sharpest X-ray images; ACIS and HRC have operated for over 25 years.",
  xmm: "ESA's X-ray observatory. EPIC cameras provide a wide field of view and high sensitivity; RGS delivers high-resolution spectra over a 40-hour elliptical orbit.",
  swift: "GRB hunter. BAT slews the spacecraft onto a burst within 60 seconds, while XRT and UVOT follow up immediately — a pioneer of multi-wavelength rapid response.",
  nustar: "First focusing hard X-ray telescope with a 10 m focal length. In 3–79 keV it revealed previously unseen regions: supermassive black holes, supernova remnants and bright transients.",
  nicer: "Installed on the ISS with 56 silicon drift detectors measuring neutron-star pulse profiles. Timing precision reaches microseconds; also maps accretion geometries.",
  ixpe: "The first X-ray polarimetry mission. Three detector units probe the geometry of matter flow around black holes and magnetic fields of pulsars.",
  xrism: "Implements microcalorimeter technology following Hitomi. Resolve reaches ~5 eV energy resolution to study gas flows in galaxy clusters and Doppler shifts in supernova remnants.",
  integral: "ESA's gamma-ray observatory. IBIS maps the sky from 15 keV to 10 MeV with coded-mask imaging; SPI traces nucleosynthesis through gamma-ray lines.",
  rxte: "Backbone of X-ray timing astronomy from 1995 to 2012. PCA offered enormous collecting area in 2–60 keV; ASM monitored the X-ray sky continuously from 1996 to 2012.",
  suzaku: "Japan's X-ray observatory. XIS wide-field CCD cameras and the HXD hard X-ray / gamma-ray detector studied chemical evolution of clusters and black-hole accretion.",
  rosat: "First comprehensive all-sky X-ray survey (RASS). Its catalog of over 135,000 sources is a foundational reference for soft X-ray astronomy; PSPC and HRI archives remain widely used.",
  asca: "First X-ray imaging spectroscopy mission. SIS CCDs revealed spectral features such as the iron Kα line in detail, marking a turning point in 1990s X-ray astronomy.",
  ams: "Magnetic spectrometer on the ISS searching for cosmic rays and antimatter. It precisely measures proton, helium and positron fluxes and looks for dark-matter signatures.",
  maxi: "All-sky monitor camera on the ISS. Scans the entire sky every 90 minutes, catching variable X-ray sources, GRBs and nova outbursts.",
  erosita: "German-Russian Spectrum-Roentgen-Gamma observatory. eROSITA will map ~3 million galaxy clusters and 1 million active galactic nuclei in an 8-year survey; ART-XC surveys the hard X-ray sky.",
};

export const STATUS_LABEL_EN: Record<Mission["status"], string> = {
  active: "Active Mission",
  archived: "Archived",
  legacy: "Historical Archive",
};

export function missionDesc(m: Mission, lang: "tr" | "en"): string {
  return lang === "en" ? (MISSION_DESCRIPTION_EN[m.id] ?? m.description) : m.description;
}
