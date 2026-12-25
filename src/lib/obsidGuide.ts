// Documented HEASARC FTP directory examples from the official command-line cookbook.
// These are illustrative paths, NOT live queries or verified ObsID directories.
// Source: https://heasarc.gsfc.nasa.gov/docs/cookbook/command_line_downloads.html

export interface MissionGuide {
  id: string;
  name: string;
  ftpDir: string; // FTPS path WITHOUT /FTP/ prefix
  httpsExample: string; // documented HTTPS mirror example
  products: { name: string; desc: [string, string] }[];
  obsidHint: string;
}

export const MISSION_GUIDES: MissionGuide[] = [
  {
    id: "nicer",
    name: "NICER",
    ftpDir: "/nicer/data/obs/2018_01/1050020180/",
    httpsExample: "https://heasarc.gsfc.nasa.gov/FTP/nicer/data/obs/2018_01/1050020180/",
    obsidHint: "11 haneli ObsID, ör. 1050020180 (cookbook örneği)",
    products: [
      { name: "ni<obsid>_evt.fits", desc: ["Etkinlik (event) listesi", "Event list"] },
      { name: "ni<obsid>.gti", desc: ["İyi zaman aralıkları", "Good time intervals"] },
      { name: "ni<obsid>_rmf.fits", desc: ["RMF yanıt matrisi", "RMF response matrix"] },
      { name: "ni<obsid>_arf.fits", desc: ["ARF etkin alanı", "ARF effective area"] },
    ],
  },
  {
    id: "xte",
    name: "RXTE / PCA",
    ftpDir: "/xte/data/archive/AO8/P80110/80110-01/",
    httpsExample: "https://heasarc.gsfc.nasa.gov/FTP/xte/data/archive/AO8//P80110/80110-01/.",
    obsidHint: "Öneri dönemi + gözlem kimliği, ör. P80110 / 80110-01",
    products: [
      { name: "P80110_..._evt.gz", desc: ["PCA etkinlik verisi", "PCA event data"] },
      { name: "..._gti.fits", desc: ["GTI dosyası", "GTI file"] },
      { name: "P80110_..._rmf", desc: ["PCA RMF yanıtı", "PCA RMF response"] },
    ],
  },
  {
    id: "asca",
    name: "ASCA",
    ftpDir: "/asca/data/rev2/10021000/",
    httpsExample: "https://heasarc.gsfc.nasa.gov/FTP/asca/data/rev2//10021000/",
    obsidHint: "8 haneli rev2 gözlem numarası, ör. 10021000",
    products: [
      { name: "aq10021000_evt.fits", desc: ["GIS/SIS etkinlik listesi", "GIS/SIS event list"] },
      { name: "aq10021000_gti.fits", desc: ["GTI", "GTI"] },
      { name: "aq10021000_rmf.fits", desc: ["RMF", "RMF"] },
      { name: "aq10021000_arf.fits", desc: ["ARF", "ARF"] },
    ],
  },
  {
    id: "chandra",
    name: "Chandra / ACIS",
    ftpDir: "/chandra/data/",
    httpsExample: "https://heasarc.gsfc.nasa.gov/FTP/chandra/data/",
    obsidHint: "5 haneli ObsID (W3Browse veya Chandra arşivinden doğrulayın)",
    products: [
      { name: "acis*_evt2.fits", desc: ["İşlenmiş etkinlik listesi (Level 2)", "Level-2 event list"] },
      { name: "acis*_gti.fits", desc: ["İyi zaman aralıkları", "Good time intervals"] },
      { name: "*_rmf.fits", desc: ["Spektral yanıt matrisi", "Spectral response matrix"] },
      { name: "*_arf.fits", desc: ["Etkin alan eğrisi", "Effective area curve"] },
      { name: "*_bpix1.fits", desc: ["Kötü piksel dosyası", "Bad-pixel file"] },
    ],
  },
  {
    id: "xmm",
    name: "XMM-Newton / EPIC",
    ftpDir: "/xmm/data/",
    httpsExample: "https://heasarc.gsfc.nasa.gov/FTP/xmm/data/",
    obsidHint: "10 haneli ObsID (ODF dizin adı)",
    products: [
      { name: "*_EVLI*.FTS", desc: ["EPIC etkinlik listesi", "EPIC event list"] },
      { name: "*_RMF*.FTS", desc: ["RMF yanıtı", "RMF response"] },
      { name: "*_ARF*.FTS", desc: ["ARF etkin alanı", "ARF effective area"] },
      { name: "ODF/*.FIT", desc: ["Ham ODF veri paketi", "Raw ODF data package"] },
    ],
  },
  {
    id: "nustar",
    name: "NuSTAR / FPM",
    ftpDir: "/nustar/data/obs/",
    httpsExample: "https://heasarc.gsfc.nasa.gov/FTP/nustar/data/obs/",
    obsidHint: "ObsID genellikle 80001001001 gibi 11 hanelidir",
    products: [
      { name: "nu<obsid>_evt.fits.gz", desc: ["FPM A/B etkinlikleri", "FPM A/B events"] },
      { name: "nu<obsid>_gti.fits", desc: ["GTI", "GTI"] },
      { name: "nu<obsid>_rmf.fits.gz", desc: ["RMF", "RMF"] },
      { name: "nu<obsid>_arf.fits.gz", desc: ["ARF", "ARF"] },
    ],
  },
];
