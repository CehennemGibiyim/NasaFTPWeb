// Documented mission-specific HEASoft processing pipelines. Commands are illustrative templates,
// never claimed to have been executed or verified against a specific ObsID.
export interface PipelineStep {
  title: [string, string];
  command: string;
  note: [string, string];
}
export interface PipelineTemplate {
  mission: string;
  instrument: string;
  docs: string;
  products: string[];
  steps: PipelineStep[];
}

export const HEASOFT_TEMPLATES: PipelineTemplate[] = [
  {
    mission: "NICER", instrument: "XTI", docs: "https://heasarc.gsfc.nasa.gov/docs/nicer/tools/nicer_data_analysis_guide.html",
    products: ["evt", "gti", "rmf", "arf", "hk"],
    steps: [
      { title: ["Ham veriyi indir", "Download raw data"], command: "wget -c --passive-ftp -r -np -nH \"ftps://heasarc.gsfc.nasa.gov/FTP/nicer/data/obs/<YEAR_MM>/<OBSID>/\"", note: ["Temsilî yol — ObsID'yi W3Browse ile doğrulayın.", "Illustrative path — verify ObsID via W3Browse."] },
      { title: ["Kalibrasyon & filtreleme", "Calibration & screening"], command: "nicercal indir.evt climv=<CALDB> outfile=cal.evt && nicerclean cal.evt filtered.evt", note: ["Temsilî komut — yerel HEASoft kurulumu gerekir.", "Illustrative command — requires local HEASoft."] },
      { title: ["RMF / ARF üret", "Generate RMF / ARF"], command: "nicerrmf filtered.evt outrmf=obs.rmf && nicerarf filtered.evt outarf=obs.arf", note: ["Temsilî komut — yanıt dosyaları analiz için zorunludur.", "Illustrative command — response files are required."] },
    ],
  },
  {
    mission: "NuSTAR", instrument: "FPMA / FPMB", docs: "https://heasarc.gsfc.nasa.gov/docs/nustar/analysis/nustar_swguide.html",
    products: ["evt", "gti", "rmf", "arf", "screen", "hk"],
    steps: [
      { title: ["Veri hazırlığı", "Data preparation"], command: "nupipeline indir=raw/ outdir=proc/ stem=<OBSID>", note: ["Temsilî komut — CALDB ve NUMETTOOLS gerekir.", "Illustrative command — requires CALDB and NUMETTOOLS."] },
      { title: ["Spektrum & ışık eğrisi", "Spectrum & light curve"], command: "nuproducts indir=proc/ instrument=FPMA stem=<OBSID> outdir=spec/ srcra=<RA> srcdec=<DEC> radius=60", note: ["Temsilî komut — kaynak koordinatlarını doğrulayın.", "Illustrative command — verify source coordinates."] },
    ],
  },
  {
    mission: "Chandra", instrument: "ACIS", docs: "https://cxc.cfa.harvard.edu/ciao/",
    products: ["evt", "gti", "rmf", "arf", "screen", "hk"],
    steps: [
      { title: ["Reprocess (CIAO)", "Reprocess (CIAO)"], command: "chandra_repro indir=<OBSID>/ outdir=repro/", note: ["Temsilî komut — CIAO ile çalışır, HEASoft değil.", "Illustrative command — runs with CIAO, not HEASoft."] },
      { title: ["Spektrum çıkar", "Extract spectrum"], command: "specextract infile=repro/acis_repro_evt2.fits outroot=src srcx=<X> srcy=<Y>", note: ["Temsilî komut —RMF/ARF otomatik üretilir.", "Illustrative command — generates RMF/ARF."] },
    ],
  },
  {
    mission: "XMM-Newton", instrument: "EPIC-pn / MOS", docs: "https://www.cosmos.esa.int/web/xmm-newton/sas-wiki",
    products: ["evt", "gti", "rmf", "arf", "screen", "hk"],
    steps: [
      { title: ["SAS işleme", "SAS processing"], command: "emproc & epproc ; evselect table=pn_evts.fits filteringexpression='FLAG==0 && PATTERN<=4' filteredset=pn_clean.fits", note: ["Temsilî komut — SAS ve CCF gerekir.", "Illustrative command — requires SAS and CCF."] },
      { title: ["RMF / ARF", "RMF / ARF"], command: "rmfgen evtset=pn_clean.fits rmfset=pn.rmf ; arfgen evtset=pn_clean.fits rmfset=pn.rmf arfset=pn.arf", note: ["Temsilî komut — kaynak ve arka plan bölgeleri dikkatle seçilmelidir.", "Illustrative command — source/background regions must be chosen carefully."] },
    ],
  },
];
