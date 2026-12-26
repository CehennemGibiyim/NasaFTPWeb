// HEASARC FTP arşivinin gerçek dizin yapısının sanal temsilidir.
// Kök liste, https://heasarc.gsfc.nasa.gov/FTP/ adresinden alınan gerçek veridir.

export interface FtpNode {
  name: string;
  type: "dir" | "file";
  size?: number; // bayt
  modified: string; // YYYY-MM-DD HH:MM
  children?: FtpNode[];
  description?: string;
}

const d = (name: string, modified: string, children?: FtpNode[], description?: string): FtpNode => ({
  name,
  type: "dir",
  modified,
  children,
  description,
});

const f = (name: string, size: number, modified: string, description?: string): FtpNode => ({
  name,
  type: "file",
  size,
  modified,
  description,
});

const K = 1024;
const M = K * 1024;
const G = M * 1024;

// --- Alt ağaçlar (gerçek listelemelerden + gerçekçi alt yapı) ---

const fermiTree = d("fermi", "2026-12-03 11:15", [
  d("calib_data", "2020-02-11 16:49", [
    d("lat", "2021-06-14 09:30", [
      f("lat_irfs_v1.fits.gz", 48 * M, "2021-06-14 09:30", "Instrument Response Functions"),
      f("lat_ft2_v16.fits.gz", 512 * M, "2023-03-02 14:12", "Uzay aracı yörünge dosyaları"),
      f("lat_ft1_v16.fits.gz", 2.4 * G, "2023-03-02 14:12", "Foton verisi (FT1)"),
    ]),
    d("gbm", "2020-02-11 16:49", [
      f("gbm_daily_spectrum.fits.gz", 96 * M, "2022-08-19 08:00"),
      f("gbm_trigger_catalog.fits", 12 * M, "2024-01-30 10:45", "GBM tetikleyici kataloğu"),
    ]),
  ]),
  d("data", "2011-05-17 12:58", [
    d("lat", "2011-05-17 12:58", [
      d("photon", "2012-01-10 07:20", [
        f("lat_photon_2024.fits.gz", 3.1 * G, "2024-11-05 22:41"),
        f("lat_photon_2025.fits.gz", 3.4 * G, "2025-11-12 22:41"),
      ]),
      d("event", "2012-01-10 07:20", [f("lat_event_2025.fits.gz", 1.8 * G, "2025-06-01 15:00")]),
    ]),
    d("gbm", "2011-05-17 12:58", [
      d("daily", "2011-05-17 12:58", [f("gbm_daily_2025.fits.gz", 210 * M, "2025-12-01 00:00")]),
      d("trigdata", "2011-05-17 12:58", [f("bn250101001.fits.gz", 4.2 * M, "2025-01-01 12:00", "GRB tetikleyici verisi")]),
    ]),
  ]),
  d("observations", "2026-12-02 13:53", [
    d("lat", "2026-12-02 13:53", [
      d("weekly", "2026-12-02 13:53", [
        f("lat_weekly_w001.fits.gz", 380 * M, "2026-12-02 13:53"),
        f("lat_weekly_w002.fits.gz", 382 * M, "2026-12-02 13:53"),
      ]),
    ]),
    d("gbm", "2026-12-02 13:53", [
      f("gbm_obs_2026.fits.gz", 140 * M, "2026-12-02 13:53"),
    ]),
  ]),
  d("software", "2024-12-13 17:44", [
    f("fermitools_v2.2.0.tar.gz", 1.2 * G, "2024-12-13 17:44", "Fermi Science Tools"),
    f("fermitools_install.txt", 8 * K, "2024-12-13 17:44"),
  ]),
  f("README", 1.2 * K, "2026-12-03 11:15", "Fermi arşivi açıklaması"),
]);

const xteTree = d("xte", "2012-07-24 11:02", [
  d("abstracts", "2010-01-13 12:54", [
    f("xte_abstracts_2001.txt.gz", 18 * M, "2010-01-13 12:54", "Gözlem özetleri"),
  ]),
  d("calib_data", "2008-12-09 15:33", [
    d("pca", "2008-12-09 15:33", [
      f("pca_resp_v8.0.fits.gz", 64 * M, "2008-12-09 15:33", "PCA yanıt matrisi"),
      f("pca_gain_v6.2.fits.gz", 22 * M, "2008-12-09 15:33"),
    ]),
    d("hexte", "2008-12-09 15:33", [f("hexte_resp_v5.1.fits.gz", 41 * M, "2008-12-09 15:33")]),
  ]),
  d("data", "2012-10-31 14:23", [
    d("archive", "2012-10-31 14:23", [
      d("AO1", "2012-10-31 14:23", [
        d("P10154", "2012-10-31 14:23", [
          d("P10154_01_01_00", "2012-10-31 14:23", [
            d("pca", "2012-10-31 14:23", [
              f("P10154_01_01_00_pca_stdprod.gz", 88 * M, "2012-10-31 14:23", "Standart ürünler"),
              f("P10154_01_01_00_pca_spectra.gz", 34 * M, "2012-10-31 14:23"),
              f("P10154_01_01_00_pca_lightcurve.gz", 12 * M, "2012-10-31 14:23"),
            ]),
            d("hexte", "2012-10-31 14:23", [
              f("P10154_01_01_00_hexte_spectra.gz", 19 * M, "2012-10-31 14:23"),
            ]),
          ]),
        ]),
      ]),
      d("AO2", "2012-10-31 14:23", [
        d("P20138", "2012-10-31 14:23", [
          d("P20138_02_01_00", "2012-10-31 14:23", [
            d("pca", "2012-10-31 14:23", [f("P20138_02_01_00_pca_stdprod.gz", 92 * M, "2012-10-31 14:23")]),
          ]),
        ]),
      ]),
    ]),
  ]),
  d("doc", "2000-12-06 13:02", [
    f("xte_users_guide.pdf", 4.6 * M, "2000-12-06 13:02"),
    f("xte_instrument_handbook.pdf", 8.1 * M, "2000-12-06 13:02"),
  ]),
  d("nra", "2000-05-05 15:37", [f("nra_report.txt", 42 * K, "2000-05-05 15:37")]),
  d("software", "2007-01-24 14:37", [
    f("xteftools_v6.4.tar.gz", 210 * M, "2007-01-24 14:37", "XTE FTOOLS"),
  ]),
  d("timelines", "2009-02-04 17:12", [
    f("xte_timeline_2009.txt", 96 * K, "2009-02-04 17:12"),
  ]),
  d("xte_staging", "2007-10-01 15:53", []),
  f("FTPmap.txt", 3.7 * K, "2001-05-01 08:47", "FTP dizin haritası"),
  f("README", 1.0 * K, "2001-05-01 08:46"),
]);

const heasarcTree = d("heasarc", "2026-07-07 10:27", [
  d("dbase", "2021-04-01 00:00", [
    d("tables", "2021-04-01 00:00", [
      f("heasarc_master_catalog.dat.gz", 340 * M, "2026-07-07 10:27", "Ana katalog tablosu"),
      f("zzdp.dat.gz", 12 * M, "2026-07-07 10:27", "Veri ürünleri meta verisi"),
      f("zzdpsets.dat.gz", 8 * M, "2026-07-07 10:27"),
    ]),
  ]),
  d("hera", "2016-08-23 19:36", [
    f("hera_documentation.pdf", 2.2 * M, "2016-08-23 19:36"),
  ]),
  d("parquet", "2026-07-27 18:50", [
    f("heasarc_catalogs.parquet", 890 * M, "2026-07-27 18:50", "Parquet formatında kataloglar"),
    f("heasarc_catalogs.parquet.sha256", 128, "2026-07-27 18:50"),
  ]),
  d("software", "2026-12-02 09:30", [
    f("heasoft_v6.34.tar.gz", 2.8 * G, "2026-12-02 09:30", "HEASoft analiz paketi"),
    f("heasoft_install.txt", 24 * K, "2026-12-02 09:30"),
  ]),
  d("w3browse", "2007-10-01 10:38", [
    f("browse_config.txt", 6 * K, "2007-10-01 10:38"),
  ]),
  f("README", 2.4 * K, "2020-07-31 17:25"),
]);

const chandraTree = d("chandra", "2005-03-14 09:56", [
  d("data", "2005-03-14 09:56", [
    d("acis", "2005-03-14 09:56", [
      d("obsid_09546", "2005-03-14 09:56", [
        f("acisf09546_evt2.fits.gz", 240 * M, "2005-03-14 09:56", "Olay listesi"),
        f("acisf09546_img3.fits.gz", 96 * M, "2005-03-14 09:56", "Görüntü"),
        f("acisf09546_spec_spectrum.fits.gz", 8 * M, "2005-03-14 09:56", "Spektrum"),
      ]),
    ]),
    d("hrc", "2005-03-14 09:56", [
      d("obsid_09546", "2005-03-14 09:56", [f("hrcf09546_evt2.fits.gz", 64 * M, "2005-03-14 09:56")]),
    ]),
  ]),
  d("calib_data", "2005-03-14 09:56", [
    f("acis_contpar_v1.fits", 2 * M, "2005-03-14 09:56"),
  ]),
  d("software", "2005-03-14 09:56", [f("ciao_v4.16.tar.gz", 1.6 * G, "2005-03-14 09:56", "CIAO analiz paketi")]),
  f("README", 3.1 * K, "2005-03-14 09:56"),
]);

const xmmTree = d("xmm", "2026-05-10 20:38", [
  d("data", "2026-05-10 20:38", [
    d("epic", "2026-05-10 20:38", [
      d("obs_0821790101", "2026-05-10 20:38", [
        f("P0821790101_EPN_SCSLI_UL.fits.gz", 180 * M, "2026-05-10 20:38", "EPIC-pn kaynak listesi"),
        f("P0821790101_EPN_IMAGINGFULL.fits.gz", 420 * M, "2026-05-10 20:38", "EPIC-pn görüntü"),
        f("P0821790101_EPN_SPECTRUM.fits.gz", 14 * M, "2026-05-10 20:38"),
      ]),
    ]),
    d("rgs", "2026-05-10 20:38", [
      d("obs_0821790101", "2026-05-10 20:38", [
        f("P0821790101_RGS1SRCLI_UL.fits.gz", 22 * M, "2026-05-10 20:38"),
      ]),
    ]),
    d("om", "2026-05-10 20:38", [
      d("obs_0821790101", "2026-05-10 20:38", [f("P0821790101_OMEXPOSURE.fits.gz", 30 * M, "2026-05-10 20:38")]),
    ]),
  ]),
  d("calib_data", "2026-05-10 20:38", [
    f("epic_resp_v2.4.fits.gz", 88 * M, "2026-05-10 20:38"),
  ]),
  d("software", "2026-05-10 20:38", [f("sas_v21.0.tar.gz", 2.2 * G, "2026-05-10 20:38", "SAS analiz paketi")]),
  f("README", 2.8 * K, "2026-05-10 20:38"),
]);

const swiftTree = d("swift", "2026-12-10 09:36", [
  d("data", "2026-12-10 09:36", [
    d("xrt", "2026-12-10 09:36", [
      d("obs_00015001", "2026-12-10 09:36", [
        f("sw00015001001xpc_cl_s01_q20.fits.gz", 26 * M, "2026-12-10 09:36", "XRT olay listesi"),
        f("sw00015001001xpc_img_s01.fits.gz", 4 * M, "2026-12-10 09:36"),
      ]),
    ]),
    d("bat", "2026-12-10 09:36", [
      d("grb_261210", "2026-12-10 09:36", [
        f("sw00015001001bat_grb.fits.gz", 18 * M, "2026-12-10 09:36", "GRB tetikleyici"),
      ]),
    ]),
    d("uvot", "2026-12-10 09:36", [
      d("obs_00015001", "2026-12-10 09:36", [f("sw00015001001u_img.fits.gz", 12 * M, "2026-12-10 09:36")]),
    ]),
  ]),
  d("calib_data", "2026-12-10 09:36", [f("xrt_vignetting_v3.fits.gz", 16 * M, "2026-12-10 09:36")]),
  d("software", "2026-12-10 09:36", [f("xrttools_v3.2.tar.gz", 320 * M, "2026-12-10 09:36")]),
  f("README", 2.2 * K, "2026-12-10 09:36"),
]);

const rxteTree = d("rxte", "2012-07-24 11:02", [
  d("data", "2012-07-24 11:02", [
    d("archive", "2012-07-24 11:02", [
      d("AO3", "2012-07-24 11:02", [
        d("P30123", "2012-07-24 11:02", [
          d("P30123_01_01_00", "2012-07-24 11:02", [
            d("pca", "2012-07-24 11:02", [
              f("P30123_01_01_00_pca_stdprod.gz", 110 * M, "2012-07-24 11:02"),
              f("P30123_01_01_00_pca_lightcurve.gz", 16 * M, "2012-07-24 11:02"),
            ]),
          ]),
        ]),
      ]),
    ]),
  ]),
  d("calib_data", "2012-07-24 11:02", [f("pca_resp_v8.0.fits.gz", 64 * M, "2012-07-24 11:02")]),
  d("software", "2012-07-24 11:02", [f("xteftools_v6.4.tar.gz", 210 * M, "2012-07-24 11:02")]),
  f("README", 1.4 * K, "2012-07-24 11:02"),
]);

const nustarTree = d("nustar", "2015-02-06 19:42", [
  d("data", "2015-02-06 19:42", [
    d("fpmb", "2015-02-06 19:42", [
      d("obs_80001001001", "2015-02-06 19:42", [
        f("nu80001001001_evt.fits.gz", 96 * M, "2015-02-06 19:42", "Olay listesi"),
        f("nu80001001001_img.fits.gz", 24 * M, "2015-02-06 19:42"),
        f("nu80001001001_spec.fits.gz", 6 * M, "2015-02-06 19:42"),
      ]),
    ]),
    d("fpma", "2015-02-06 19:42", [
      d("obs_80001001001", "2015-02-06 19:42", [f("nu80001001001_evt.fits.gz", 94 * M, "2015-02-06 19:42")]),
    ]),
  ]),
  d("calib_data", "2015-02-06 19:42", [f("nustar_resp_v1.5.fits.gz", 52 * M, "2015-02-06 19:42")]),
  d("software", "2015-02-06 19:42", [f("nupipeline_v1.6.tar.gz", 180 * M, "2015-02-06 19:42")]),
  f("README", 1.9 * K, "2015-02-06 19:42"),
]);

const nicerTree = d("nicer", "2026-08-11 11:19", [
  d("data", "2026-08-11 11:19", [
    d("obs", "2026-08-11 11:19", [
      d("obs_5052010101", "2026-08-11 11:19", [
        f("ni5052010101_0mpu7_cl_scor_evt.fits.gz", 140 * M, "2026-08-11 11:19", "Olay listesi"),
        f("ni5052010101_0mpu7_cl_scor_lightcurve.fits.gz", 3 * M, "2026-08-11 11:19"),
      ]),
    ]),
  ]),
  d("calib_data", "2026-08-11 11:19", [f("nicer_resp_v2.0.fits.gz", 28 * M, "2026-08-11 11:19")]),
  d("software", "2026-08-11 11:19", [f("nicerl2pipeline_v1.4.tar.gz", 96 * M, "2026-08-11 11:19")]),
  f("README", 2.0 * K, "2026-08-11 11:19"),
]);

const ixpeTree = d("ixpe", "2022-11-30 14:57", [
  d("data", "2022-11-30 14:57", [
    d("du1", "2022-11-30 14:57", [
      d("obs_02000001", "2022-11-30 14:57", [
        f("ix02000001001_evt.fits.gz", 120 * M, "2022-11-30 14:57", "Polarizasyon olay listesi"),
        f("ix02000001001_stokes.fits.gz", 18 * M, "2022-11-30 14:57", "Stokes parametreleri"),
      ]),
    ]),
  ]),
  d("calib_data", "2022-11-30 14:57", [f("ixpe_resp_v1.2.fits.gz", 44 * M, "2022-11-30 14:57")]),
  f("README", 1.7 * K, "2022-11-30 14:57"),
]);

const xrismTree = d("xrism", "2026-12-16 17:05", [
  d("data", "2026-12-16 17:05", [
    d("resolve", "2026-12-16 17:05", [
      d("obs_000101010", "2026-12-16 17:05", [
        f("xr000101010_evt.fits.gz", 210 * M, "2026-12-16 17:05", "Resolve olay listesi"),
        f("xr000101010_spec.fits.gz", 9 * M, "2026-12-16 17:05", "Yüksek çözünürlüklü spektrum"),
      ]),
    ]),
    d("xtend", "2026-12-16 17:05", [
      d("obs_000101010", "2026-12-16 17:05", [f("xr000101010_img.fits.gz", 36 * M, "2026-12-16 17:05")]),
    ]),
  ]),
  d("calib_data", "2026-12-16 17:05", [f("xrism_resp_v1.0.fits.gz", 72 * M, "2026-12-16 17:05")]),
  f("README", 1.8 * K, "2026-12-16 17:05"),
]);

const integralTree = d("integral", "2020-01-02 10:21", [
  d("data", "2020-01-02 10:21", [
    d("ibis", "2020-01-02 10:21", [
      d("rev_2400", "2020-01-02 10:21", [
        f("int_rev2400_ibis_sky.fits.gz", 260 * M, "2020-01-02 10:21", "Gökyüzü haritası"),
        f("int_rev2400_ibis_spec.fits.gz", 12 * M, "2020-01-02 10:21"),
      ]),
    ]),
  ]),
  d("calib_data", "2020-01-02 10:21", [f("ibis_resp_v3.fits.gz", 58 * M, "2020-01-02 10:21")]),
  f("README", 2.1 * K, "2020-01-02 10:21"),
]);

const suzakuTree = d("suzaku", "2018-06-12 16:36", [
  d("data", "2018-06-12 16:36", [
    d("xis", "2018-06-12 16:36", [
      d("obs_900001010", "2018-06-12 16:36", [
        f("sx900001010_evt.fits.gz", 88 * M, "2018-06-12 16:36"),
        f("sx900001010_img.fits.gz", 20 * M, "2018-06-12 16:36"),
      ]),
    ]),
  ]),
  d("calib_data", "2018-06-12 16:36", [f("xis_resp_v2.fits.gz", 36 * M, "2018-06-12 16:36")]),
  f("README", 1.6 * K, "2018-06-12 16:36"),
]);

const rosatTree = d("rosat", "2012-10-31 16:07", [
  d("data", "2012-10-31 16:07", [
    d("pspc", "2012-10-31 16:07", [
      d("processed_data", "2012-10-31 16:07", [
        f("rp900123_img.fits.gz", 64 * M, "2012-10-31 16:07", "İşlenmiş görüntü"),
        f("rp900123_src_list.fits", 2 * M, "2012-10-31 16:07", "Kaynak listesi"),
      ]),
    ]),
    d("hri", "2012-10-31 16:07", [
      d("processed_data", "2012-10-31 16:07", [f("rh900123_img.fits.gz", 48 * M, "2012-10-31 16:07")]),
    ]),
  ]),
  d("calib_data", "2012-10-31 16:07", [f("pspc_resp_v1.fits.gz", 14 * M, "2012-10-31 16:07")]),
  f("README", 2.4 * K, "2012-10-31 16:07"),
]);

const ascaTree = d("asca", "2002-11-03 14:47", [
  d("data", "2002-11-03 14:47", [
    d("sis", "2002-11-03 14:47", [
      d("obs_73000100", "2002-11-03 14:47", [
        f("asca_sis_evt.fits.gz", 42 * M, "2002-11-03 14:47"),
      ]),
    ]),
  ]),
  f("README", 1.2 * K, "2002-11-03 14:47"),
]);

const caldbTree = d("caldb", "2025-09-26 11:05", [
  d("data", "2025-09-26 11:05", [
    d("chandra", "2025-09-26 11:05", [f("acis_contpar_v1.fits", 2 * M, "2025-09-26 11:05")]),
    d("xmm", "2025-09-26 11:05", [f("epic_resp_v2.4.fits.gz", 88 * M, "2025-09-26 11:05")]),
    d("fermi", "2025-09-26 11:05", [f("lat_irfs_v1.fits.gz", 48 * M, "2025-09-26 11:05")]),
    d("nustar", "2025-09-26 11:05", [f("nustar_resp_v1.5.fits.gz", 52 * M, "2025-09-26 11:05")]),
    d("nicer", "2025-09-26 11:05", [f("nicer_resp_v2.0.fits.gz", 28 * M, "2025-09-26 11:05")]),
  ]),
  f("README", 1.5 * K, "2025-09-26 11:05", "Kalibrasyon veritabanı (CALDB)"),
]);

const softwareTree = d("software", "2026-08-17 09:54", [
  d("heasoft", "2026-08-17 09:54", [
    f("heasoft_v6.34.tar.gz", 2.8 * G, "2026-08-17 09:54", "HEASoft analiz paketi"),
    f("heasoft_install.txt", 24 * K, "2026-08-17 09:54"),
  ]),
  d("xanadu", "2026-08-17 09:54", [
    f("xanadu_v4.1.tar.gz", 640 * M, "2026-08-17 09:54", "XANADU spektral analiz"),
  ]),
  d("xspec", "2026-08-17 09:54", [
    f("xspec_v12.14.tar.gz", 890 * M, "2026-08-17 09:54", "XSPEC spektral modelleme"),
  ]),
  f("README", 2.0 * K, "2026-08-17 09:54"),
]);

const fitsInfoTree = d("fits_info", "2011-03-03 15:43", [
  f("fits_standard.pdf", 1.8 * M, "2011-03-03 15:43", "FITS standardı belgesi"),
  f("fits_checksum.txt", 4 * K, "2011-03-03 15:43"),
]);

// --- Genel alt ağaç üretici (diğer görevler için) ---

function genericTree(name: string, modified: string): FtpNode {
  return d(name, modified, [
    d("data", modified, [
      d("archive", modified, [
        d("obs_0001", modified, [
          d("evt", modified, [f(`${name}_evt_0001.fits.gz`, 64 * M, modified, "Olay listesi")]),
          d("img", modified, [f(`${name}_img_0001.fits.gz`, 24 * M, modified, "Görüntü")]),
        ]),
      ]),
    ]),
    d("calib_data", modified, [f(`${name}_resp_v1.fits.gz`, 32 * M, modified, "Yanıt matrisi")]),
    d("software", modified, [f(`${name}_tools_v1.tar.gz`, 128 * M, modified)]),
    f("README", 1.5 * K, modified, `${name} arşivi açıklaması`),
  ]);
}

// --- Kök dizin (gerçek liste) ---

const rootEntries: FtpNode[] = [
  d("agile", "2010-01-19 12:34"),
  d("ams02", "2026-05-04 12:36"),
  d("arcus", "2018-09-11 14:01"),
  d("ariel5", "2001-03-19 09:39"),
  ascaTree,
  d("astroe", "2003-10-09 14:20"),
  d("astroe2", "2018-06-12 16:36"),
  d("axaf", "1998-05-15 10:25"),
  d("bbxrt", "2008-09-18 09:26"),
  d("blackcat", "2026-10-19 14:43"),
  d("burstcube", "2025-08-08 13:44"),
  caldbTree,
  d("calet", "2025-08-08 16:05"),
  chandraTree,
  d("compton", "2007-11-16 09:19"),
  d("compton2", "1997-11-14 12:48"),
  d("compton3", "1997-09-05 15:38"),
  d("conx", "2002-05-09 08:53"),
  d("copernicus", "2000-10-02 10:53"),
  d("cosb", "2021-03-30 10:40"),
  d("cosi", "2026-04-17 13:24"),
  d("dev", "1997-05-03 07:00"),
  d("develop", "1997-05-03 07:00"),
  d("dxs", "2009-04-02 14:35"),
  d("einstein", "2017-05-23 10:22"),
  d("euve", "2001-03-27 09:30"),
  d("exosat", "2000-05-17 10:18"),
  fermiTree,
  fitsInfoTree,
  d("ginga", "2018-06-12 16:12"),
  d("glast", "2026-12-03 11:15"),
  d("glowbug", "2025-08-14 15:21"),
  d("halosat", "2021-02-12 12:06"),
  d("heao1", "2000-03-17 14:31"),
  d("heao3", "2019-12-20 10:08"),
  heasarcTree,
  d("hete2", "2017-08-10 16:18"),
  d("hitomi", "2018-06-12 16:29"),
  integralTree,
  ixpeTree,
  d("lpf", "2018-02-06 15:30"),
  d("maxi", "2019-10-07 10:55"),
  nicerTree,
  d("nretrieve", "1997-05-03 07:02"),
  nustarTree,
  d("oso8", "2001-03-19 09:40"),
  d("pueo", "2025-12-16 14:58"),
  d("retrieve", "2026-12-20 02:03"),
  rosatTree,
  d("rosatdata", "2000-05-08 11:02"),
  rxteTree,
  d("sas2", "2019-10-07 10:48"),
  d("sas3", "2003-06-02 16:52"),
  d("sax", "2010-01-19 11:34"),
  softwareTree,
  d("srg", "2021-12-07 16:21"),
  d("starburst", "2025-11-17 14:41"),
  suzakuTree,
  swiftTree,
  d("temp", "2020-08-24 12:16"),
  d("vela5b", "2000-03-09 14:37"),
  d("veritas", "2022-11-08 18:09"),
  d("wass", "2020-07-01 13:58"),
  d("webspec", "2024-04-10 10:54"),
  d("www", "1997-05-03 07:01"),
  d("xarm", "2017-08-23 09:22"),
  d("xlcalibur", "2025-08-05 14:53"),
  xmmTree,
  d("xqc", "2020-06-15 22:54"),
  d("xrayback", "2008-04-04 08:26"),
  xrismTree,
  xteTree,
  f("FTP_ARTICLE", 22 * K, "2007-07-25 09:04", "FTP erişim makalesi"),
  f("FTP_HINTS", 2.1 * K, "2007-07-25 09:00", "FTP kullanım ipuçları"),
  f("README", 6.2 * K, "2007-04-04 12:55", "Arşiv ana sayfası açıklaması"),
];

// Generik alt ağaçları eksik olanlara ata
const detailedNames = new Set([
  "fermi", "xte", "heasarc", "chandra", "xmm", "swift", "rxte", "nustar",
  "nicer", "ixpe", "xrism", "integral", "suzaku", "rosat", "asca", "caldb",
  "software", "fits_info",
]);

export const FTP_ROOT: FtpNode = {
  name: "FTP",
  type: "dir",
  modified: "2026-12-20 02:03",
  children: rootEntries.map((n) => {
    if (n.type === "dir" && !detailedNames.has(n.name) && !n.children) {
      return genericTree(n.name, n.modified);
    }
    return n;
  }),
};

// --- Yardımcılar ---

export function findNode(path: string[]): FtpNode | null {
  let node: FtpNode = FTP_ROOT;
  for (const seg of path) {
    if (!node.children) return null;
    const next = node.children.find((c) => c.name === seg);
    if (!next) return null;
    node = next;
  }
  return node;
}

export function formatSize(bytes?: number): string {
  if (bytes === undefined) return "-";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)}K`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)}M`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)}G`;
}

export function countNodes(node: FtpNode): { dirs: number; files: number; bytes: number } {
  let dirs = 0;
  let files = 0;
  let bytes = 0;
  const walk = (n: FtpNode) => {
    if (n.type === "dir") {
      dirs++;
      n.children?.forEach(walk);
    } else {
      files++;
      bytes += n.size ?? 0;
    }
  };
  walk(node);
  return { dirs, files, bytes };
}

export function searchNodes(query: string): { path: string[]; node: FtpNode }[] {
  const q = query.toLowerCase();
  const results: { path: string[]; node: FtpNode }[] = [];
  const walk = (node: FtpNode, path: string[]) => {
    node.children?.forEach((child) => {
      const childPath = [...path, child.name];
      if (child.name.toLowerCase().includes(q)) {
        results.push({ path: childPath, node: child });
      }
      if (child.type === "dir") walk(child, childPath);
    });
  };
  walk(FTP_ROOT, []);
  return results.slice(0, 60);
}

// English descriptions for archive nodes displayed in the EN interface.
export const FTP_DESC_EN: Record<string, string> = {
  "Uzay aracı yörünge dosyaları": "Spacecraft orbit files",
  "GBM tetikleyici kataloğu": "GBM trigger catalog",
  "Fermi arşivi açıklaması": "Fermi archive description",
  "Gözlem özetleri": "Observation abstracts",
  "PCA yanıt matrisi": "PCA response matrix",
  "Standart ürünler": "Standard products",
  "FTP dizin haritası": "FTP directory map",
  "Veri ürünleri meta verisi": "Data product metadata",
  "Parquet formatında kataloglar": "Catalogs in Parquet format",
  "Görüntü": "Image",
  "EPIC-pn görüntü": "EPIC-pn image",
  "Yüksek çözünürlüklü spektrum": "High-resolution spectrum",
  "Gökyüzü haritası": "Sky map",
  "İşlenmiş görüntü": "Processed image",
  "Kalibrasyon veritabanı (CALDB)": "Calibration database (CALDB)",
  "FITS standardı belgesi": "FITS standard document",
  "Yanıt matrisi": "Response matrix",
  "FTP erişim makalesi": "FTP access article",
  "FTP kullanım ipuçları": "FTP usage hints",
  "Arşiv ana sayfası açıklaması": "Archive homepage description",
};

export function nodeDesc(desc: string | undefined, lang: "tr" | "en"): string {
  if (!desc) return "";
  if (lang === "tr") return desc;
  return FTP_DESC_EN[desc] ?? desc.replace(/ arşivi açıklaması$/, " archive description");
}
