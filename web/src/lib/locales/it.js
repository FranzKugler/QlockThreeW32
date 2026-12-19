/**
 * it
 * Italian texts of the configuration UI. Keys follow locales/de.js.
 *
 * @author   Franz Kugler / franz _AT_ franz _MINUS_ kugler _DOT_ de
 * @version  2.0
 * @created  15.8.2026
 * @updated  15.8.2026
 */
export default {
  // --- shell ---
  tabs: ['Visualizzazione', 'Colore', 'Fuso orario', 'WiFi', 'Aggiornamento', 'Luminosità', 'Debug', 'Memoria'],
  loading: 'Caricamento delle impostazioni …',
  loadingShort: 'caricamento …',
  clockUnreachable: 'Orologio non raggiungibile',
  retry: 'Riprova',
  writeFailed: 'Trasmissione non riuscita',
  themeLabel: 'Aspetto',
  themeLight: 'Chiaro',
  themeDark: 'Scuro',
  themeAuto: 'Come il sistema',
  more: 'Altro',
  navSections: 'Sezioni',

  // --- display tab ---
  displayTitle: 'Visualizzazione',
  modes: [
    'Ora',
    'Ora con stato WiFi',
    'Spento (buio)',
    'Secondi',
    'Test'
  ],
  appearance: 'Aspetto',
  language: 'Lingua',
  corners: 'Angoli',
  clockwise: 'in senso orario',
  counterClockwise: 'in senso antiorario',
  minutes: 'Minuti',
  monochrome: 'monocromatico',
  colored: 'a colori',

  // --- colour tab ---
  colorTitle: 'Colore',
  livePreview: 'Anteprima dal vivo',
  quickPick: 'Scelta rapida',
  swatchNames: ['Ambra', 'Rosso', 'Verde', 'Turchese', 'Blu', 'Viola', 'Rosa', 'Bianco'],
  hue: 'Tonalità',
  saturation: 'Saturazione',
  brightness: 'Luminosità',
  decreaseBy: (label, step) => `Riduci ${label} di ${step}`,
  increaseBy: (label, step) => `Aumenta ${label} di ${step}`,
  automatic: 'Automatico',
  autoBrightness: 'Luminosità automatica',
  measured: 'Misurato',
  calibration: 'Calibrazione',
  calTaught: (n) => `${n} punti appresi`,
  calReset: 'Ripristina',
  calHint:
    'In automatico il cursore della luminosità significa «con questa luce ' +
    'la voglio così». Dieci secondi dopo l’ultima modifica l’orologio ' +
    'memorizza la coppia e ricalcola la retta su tutto ciò che ha appreso. ' +
    'Non c’è nulla da premere.',
  ldrHint:
    'Il display segue la luce ambientale in modo logaritmico — come fa ' +
    'l’occhio. Regolato fra 20 e 100 %. Il valore fra parentesi non è ' +
    'filtrato e aiuta a posizionare il sensore.',
  lumTitle: 'Curva di luminosità',
  lumHint:
    'Cosa ha imparato l’automatismo e cosa ne deduce. Sola lettura — il ' +
    'ripristino è nella scheda colore.',
  lumApplied: 'Sul quadrante',
  lumLine: 'Retta',
  lumSlope: 'Pendenza',
  lumSlopeFitted: 'calcolata dai punti',
  lumSlopeKept: 'mantenuta, punti troppo vicini',
  lumAnchor: 'Pendenza e livello vengono da tutti i punti (minimi quadrati), con lo stesso peso: la retta quindi in genere non passa per nessuno di essi. È voluto: più misure servono a mediare il proprio errore di valutazione.',
  lumNewest: 'punto più recente: il più vecchio esce non appena ne arriva un undicesimo',
  lumCensored: 'al limite superiore: non conta per la retta',
  lumCensoredHint: 'I punti al limite superiore sono disegnati vuoti ed esclusi dalla retta: sopra il massimo non si poteva chiedere nulla, quindi un punto così significa «almeno tanto» — letto come uguaglianza appiattirebbe la retta.',
  lumTaughtIn: (hue, sat) => `appreso con tonalità ${hue}°, saturazione ${sat} %`,
  lumAdjusting: (want, secs) => `${want} % impostato — appreso entro ${secs} s`,
  lumPoints: 'Punti appresi',
  lumWanted: 'voluto',
  lumCurve: 'retta',
  lumWhen: 'attività',
  lumEmpty: 'Ancora nulla di appreso — vale la retta predefinita.',
  lumRange: 'Intervallo di regolazione',
  lumRangeHint: 'Fin dove l’automatismo può scendere e salire. Oltre i due estremi la curva resta piatta: sono le due linee punteggiate nel grafico. Solo la modalità di visualizzazione spegne il quadrante, mai il sensore.',
  lumRangeMin: 'più scuro',
  lumRangeMax: 'più chiaro',
  lumReadOnly: 'Sola lettura. Sbloccare l’orologio in modalità esperto per modificare.',
  lumCoupling: 'Luce propria',
  lumCoupledCells: (n) => `${n} celle misurate`,
  lumCoupledNone: 'Non misurata — l’orologio non sottrae la propria luce.',
  lumDisplayShare: (lx, raw) => `${lx} lx su ${raw} lx grezzi sono il display stesso`,
  lumForget: 'Dimentica',
  lumForgetTitle: 'Dimentica questo punto',
  lumResetPoints: 'Dimentica tutti i punti',
  lumResetCoupling: 'Elimina la misura della luce propria',
  lumResetCouplingHint: 'L’orologio regolerà di nuovo sul valore grezzo — con la retroazione del proprio display.',
  lumCalibrate: 'Misura la luce propria',
  lumCalibrateHint: (max) => `L’orologio esamina ogni cella una alla volta, circa 90 s. Deve essere buio: coprire l’orologio o oscurare la stanza; oltre ${max} lx rinuncia.`,
  lumCalibrateAbort: 'Annulla',
  lumCalibratePhases: ['pronto', 'controllo della luce ambientale', 'scelta della sensibilità', 'scansione delle celle', 'misura dei canali', 'curva di pilotaggio', 'salvataggio', 'fatto', 'non riuscito'],
  lumCalibrateResult: (cells, rung) => `${cells} celle misurate, gradino ${rung}`,
  lumCalibrateAmbient: (lx) => `ambiente ${lx} lx`,

  // --- the colour-aware factory model ---
  lumSurfaceTitle: 'Curva di fabbrica secondo il colore',
  lumSurfaceHint:
    'Cosa vuole impostare l’orologio a ogni livello di luce e per ogni ' +
    'colore. La percentuale non è luce: la stessa impostazione emette circa ' +
    'un decimo nel blu profondo rispetto al verde di quest’orologio. ' +
    'La tinta gira tutt’intorno, perché non ha né un primo né un ultimo ' +
    'valore e un asse dritto dovrebbe tagliarla da qualche parte. L’anello ' +
    'segna il punto attuale.',
  lumSurfaceNone:
    'Nessun profilo di fabbrica caricato — l’automatico segue la curva ' +
    'bianca appresa, come prima di questa misura.',
  lumSurfaceSummary: (lowLux, highLux, low, high) =>
    `Una superficie da ${lowLux} a ${highLux} lx su tutte le tinte; la ` +
    `curva chiede tra ${low} e ${high} %.`,
  lumSurfaceHere: 'punto attuale',
  lumSurfaceTaught: 'insegnato a mano',
  lumSurfaceLimited: 'colore a fine corsa — non può salire',
  lumSurfaceBound: 'la misura diceva «almeno tanto»',
  lumSurfaceRadius:
    'Angolo = tinta, raggio = luce ambiente (scala logaritmica, più chiaro ' +
    'verso l’esterno), altezza = la luminosità impostata, in percentuale.',
  lumSurfaceRotate:
    'Trascina per ruotare. I tasti freccia ruotano e inclinano la vista, ' +
    'Home la riporta com’era.',
  lumSurfaceControls: 'Ruota la vista',
  lumSurfaceLeft: 'Ruota a sinistra',
  lumSurfaceRight: 'Ruota a destra',
  lumSurfaceReset: 'Reimposta la vista',
  lumSurfaceView: (azimuth, tilt) => `Rotazione ${azimuth}°, inclinazione ${tilt}°`,
  lumFactory: 'Profilo di fabbrica',
  lumFactoryNone: 'Nessuno caricato',
  lumFactoryStack: (stack) => `Ottica: ${stack}`,
  lumFactorySource: {
    legacy: 'curva bianca appresa',
    factory: 'profilo di fabbrica',
    'factory+user': 'profilo di fabbrica più le tue correzioni'
  },
  lumFactoryTarget: (percent, factory) =>
    `${percent} % voluti, il solo profilo di fabbrica dice ${factory} %`,
  lumFactoryAccuracy: (max, hue) =>
    `Errore peggiore in validazione incrociata: ${max} punti percentuali, ` +
    `alla tinta ${hue}°. L’obiettivo di 10 non è raggiunto — lo scarto sta ` +
    `nelle misure di quella tinta, non nella forma del modello.`,
  lumFactoryAccuracyMet: 'Validazione incrociata superata.',
  lumFactoryObservations:
    'Le misure alla base si contraddicono in alcuni punti; la curva ' +
    'adattata sale comunque ovunque con la luce.',
  lumFactoryMismatch:
    'Le correzioni memorizzate sono state apprese su un altro profilo e non ' +
    'vengono applicate. «Ripristina fabbrica» le rimuove.',
  lumGeekTitle: 'Parametri del fit (per i curiosi)',
  lumGeekCone: 'Cono (pendenza / intercetta)',
  lumGeekNose: 'Naso del colore (a0 / a1 / b1)',
  lumGeekBlue: 'Retta propria del blu (pendenza / intercetta)',
  lumGeekFactory: 'fabbrica',
  lumGeekLearned: 'appreso',
  lumGeekWhite: 'curva bianca pura (senza colore, per confronto)',
  lumGeekAccuracy: 'Convalida incrociata',
  lumGeekHint:
    'Tutto in decadi di luce. Il naso del colore è un’unica onda su tutte ' +
    'le tinte tranne il blu — a0 + a1·cos(tinta) + b1·sin(tinta) —, e il ' +
    'blu ha una retta tutta sua. «Appreso» compare non appena almeno una ' +
    'correzione di colore vi è confluita. La curva bianca non guida più ' +
    'l’orologio una volta caricato un profilo di fabbrica — qui è mostrata ' +
    'solo per confronto.',
  lumResiduals: 'Le tue correzioni',
  lumResidualsHint:
    'Cosa ha appreso l’automatico dalle tue regolazioni — come scarto dal ' +
    'profilo di fabbrica, in decadi di luce, tenute distinte per colore. Due ' +
    'correzioni alla stessa luce in colori diversi non si sostituiscono. ' +
    'Volutamente meno posti che per i punti bianchi qui sopra: il profilo ' +
    'di fabbrica porta già la forma della curva, resta da imparare solo un ' +
    'livello e un po’ di gusto per il colore — e una correzione da sola ' +
    'spesso sposta la curva di poco, a meno che non cada abbastanza vicino ' +
    'a una misura di fabbrica da sostituirla.',
  lumResidualsEmpty: 'Ancora nessuna correzione.',
  lumResidualDecades: 'Scarto',
  lumFactoryRestore: 'Ripristina fabbrica',
  lumFactoryRestoreHint:
    'Cancella le tue correzioni e la curva bianca appresa. La misura della ' +
    'luce propria resta: appartiene all’ottica di quest’orologio, non a un ' +
    'gusto.',

  // --- timezone tab ---
  timeServer: 'Server orario',
  ntpServer: 'Server NTP',
  tzPickerTitle: 'Località',
  tzRegion: 'Regione',
  tzPlace: 'Luogo',
  tzChoose: 'da scegliere',
  tzCustom: 'impostazione manuale',
  tzPickerHint:
    'La scelta compila le regole qui sotto; restano modificabili.',
  tzDataVersion: (version) => `Dati dei fusi ${version}.`,
  tzListUnavailable:
    'Non è stato possibile caricare l’elenco dei fusi. Le regole qui sotto ' +
    'restano impostabili a mano.',
  timezoneTitle: 'Fuso orario',
  dst: 'Ora legale',
  standardTime: 'Ora solare',
  noDstHint:
    "Senza ora legale vale tutto l'anno lo scarto dell'ora solare; i momenti " +
    'di cambio non vengono considerati.',
  abbreviation: 'Sigla',
  week: 'Settimana',
  weeks: ['Ultima', '1ª', '2ª', '3ª', '4ª'],
  day: 'Giorno',
  days: ['dom', 'lun', 'mar', 'mer', 'gio', 'ven', 'sab'],
  month: 'Mese',
  months: [
    'gen', 'feb', 'mar', 'apr', 'mag', 'giu',
    'lug', 'ago', 'set', 'ott', 'nov', 'dic'
  ],
  hour: 'Ora',
  offsetMin: 'Scarto (min)',

  // --- wifi tab ---
  connection: 'Connessione',
  network: 'Rete',
  address: 'Indirizzo',
  signal: 'Segnale',
  hostname: 'Nome host',
  mac: 'MAC',
  quality: ['debole', 'medio', 'buono', 'ottimo'],
  statusUnavailable: 'Stato non disponibile',
  clockName: 'Nome dell’orologio',
  name: 'Nome',
  saveAndRestart: 'Salva e riavvia',
  restarting: 'L’orologio si sta riavviando …',
  hostnameSaved: (host) => `Riavviato. L’orologio ora risponde a ${host}.local.`,
  hostnameHint: () =>
    'Solo lettere, cifre e trattini. Il nome vale per mDNS, il router, espota ' +
    'e il punto di accesso di configurazione — l’orologio lo adotta quindi ' +
    'con un riavvio.',
  availableNetworks: 'Reti disponibili',
  scanning: 'Ricerca in corso …',
  noNetworks: 'Nessuna rete trovata.',
  rescan: 'Cerca di nuovo',
  encrypted: 'protetta',
  switchNetwork: 'Cambia rete',
  password: 'Password',
  passwordPlaceholder: 'lasciare vuoto per reti aperte',
  connect: 'Connetti',
  connecting: 'Connessione …',
  connectedTo: (ssid) => `Connesso a ${ssid}.`,
  noResponse:
    "Nessuna risposta. Se l'orologio è passato a un'altra rete, non è più " +
    'raggiungibile a questo indirizzo.',
  wifiHint: (host) =>
    "L'orologio lascia brevemente la rete. Se la connessione non riesce, " +
    "torna da solo alla rete precedente. Dopo un cambio l'indirizzo può " +
    `cambiare — allora è raggiungibile su ${host}.local.`,

  // --- portale di configurazione ---
  portalTitle: 'Configura la rete',
  portalIntro: (apName) =>
    `Questo orologio non è ancora su una rete e ha aperto il proprio ` +
    `punto di accesso, «${apName}». Scegli il tuo WiFi qui sotto e ` +
    `inserisci la password.`,
  portalConnected: (ssid, ip) => `Connesso a ${ssid} come ${ip}.`,
  portalConnecting: (ssid) => `Connessione a ${ssid} …`,
  portalDone:
    "L'orologio si sta riavviando e sarà presto raggiungibile con il " +
    'proprio nome sulla rete.',

  // --- update tab ---
  installed: 'Installato',
  firmware: 'Firmware',
  webUi: 'Interfaccia web',
  used: 'Occupato',
  roomForUpdate: 'Spazio per aggiornamento',
  unknown: 'sconosciuto',
  uploadImage: 'Carica immagine',
  file: 'File',
  noFile: 'nessun file selezionato',
  chooseFile: 'Scegli un file',
  detectedAs: 'Riconosciuto come',
  firmwareImage: 'Immagine del firmware',
  filesystemImage: 'Immagine del file system (interfaccia web)',
  filesystemHint:
    "L'immagine del file system sovrascrive l'intera partizione. Le " +
    'impostazioni restano — si trovano nella NVS, una partizione a sé che un ' +
    'aggiornamento non tocca.',
  writing: (percent) => `Scrittura … ${percent} %`,
  rebooting: "L'orologio si riavvia — attendere.",
  updateDone: (firmware, webUi) =>
    `Aggiornamento installato. Firmware ${firmware}, interfaccia web ${webUi}.`,
  upload: 'Carica e riavvia',
  running: 'In corso …',
  noResponseAfterReboot:
    "L'orologio non si è più fatto sentire dopo il riavvio. Con un'immagine " +
    'difettosa riparte con la versione precedente.',
  buildHint:
    "L'orologio verifica la somma di controllo prima di passare alla nuova " +
    'immagine: un caricamento interrotto non fa danni, riparte semplicemente ' +
    'con la versione precedente.',

  // --- update channel ---
  updateSource: 'Aggiornamenti',
  channel: 'Canale',
  channelStable: 'Stabile (versioni testate)',
  channelEdge: 'Sviluppo (ogni build)',
  autoUpdate: 'Installa automaticamente',
  autoUpdateHint:
    "Installa di notte tra le 2 e le 5, così l'orologio non resta spento di " +
    "sera. Disattivato per impostazione predefinita: un'immagine difettosa si " +
    'recupera solo via USB.',
  checkInterval: 'Controlla ogni',
  checkNever: 'mai',
  hours: (count) => `${count} h`,
  checkNow: 'Controlla ora',
  checking: 'Controllo in corso …',
  available: 'Disponibile',
  upToDate: "L'orologio è aggiornato.",
  neverChecked: 'non ancora controllato',
  lastChecked: (text) => `Ultimo controllo: ${text}`,
  justNow: 'proprio ora',
  minutesAgo: (count) => `${count} min fa`,
  hoursAgo: (count) => `${count} h fa`,
  installNow: 'Aggiorna ora',
  downloading: (percent) => `Download … ${percent} %`,
  runningFrom: 'Slot attivo',

  // --- debug tab ---
  clockState: 'Stato',
  uptime: 'Tempo di funzionamento',
  lastReset: 'Ultimo riavvio',
  resetReasons: {
    'power-on': 'Accensione',
    external: 'Linea di reset',
    software: 'Software (riavvio richiesto)',
    panic: 'Crash (panic)',
    'watchdog-int': 'Watchdog (interrupt)',
    'watchdog-task': 'Watchdog (task)',
    watchdog: 'Watchdog',
    brownout: 'Calo di tensione',
    sdio: 'SDIO',
    usb: 'Riavvio da USB',
    jtag: 'Riavvio da JTAG',
    efuse: 'Errore eFuse',
    'power-glitch': 'Picco di tensione',
    'cpu-lockup': 'Blocco della CPU (doppia eccezione)',
    'deep-sleep': 'Sonno profondo',
    unknown: 'sconosciuto'
  },
  heapFree: 'Memoria libera',
  heapMin: "Minimo dall'avvio",
  heapBlock: 'Blocco libero più grande',
  heapHint:
    'Se un aggiornamento viene rifiutato con «impossibile attivare il ' +
    'firmware», questo minimo è il primo numero da guardare.',
  logTitle: 'Registro',
  logPause: 'Pausa',
  logResume: 'Riprendi',
  logClear: 'Svuota la finestra',
  logMissed: (count) =>
    `${count} righe sono uscite dalla memoria dell'orologio prima di arrivare qui.`,
  logEmpty: 'Ancora nulla nel registro.',
  logHint:
    "L'orologio tiene in memoria le ultime 200 righe, comprese quelle " +
    "dell'avvio. Quello che il bootloader stampa prima del firmware si vede " +
    'solo sul cavo USB.',

  // --- storage tab: the filesystem and NVS, one explorer for both ---
  storageTitle: 'Memoria',
  storageFs: 'LittleFS',
  storageNvs: 'NVS',
  storageFsHint:
    'Il file system dell\'orologio — la stessa partizione da cui arriva ' +
    'questa pagina. Un aggiornamento dell\'interfaccia la riscrive tutta.',
  storageFsWarn:
    'Cancellando index.html l\'orologio resta raggiungibile solo tramite ' +
    'l\'API, e per tornare indietro serve il cavo USB.',
  storageNvsHint:
    'Non un file system ma chiavi e valori: i namespace come cartelle, ' +
    'le chiavi come file. L\'estensione è una lettura del contenuto, non ' +
    'un nome memorizzato. Un aggiornamento non tocca NVS: per questo ci ' +
    'stanno impostazioni, password e curva di luminosità.',
  storageNvsWarn:
    'L\'orologio tiene le impostazioni in RAM e le riscrive alla prossima ' +
    'modifica. Una modifica fatta qui sopravvive solo a un riavvio ' +
    'immediato.',
  fsUsageEntries: (used, total) => `${used} voci su ${total} occupate`,
  fsKeys: (n) => `${n} chiavi`,
  fsRestart: 'Riavvia ora',
  fsRestarting: 'Riavvio …',
  fsConfirmRestart: 'Riavviare l’orologio adesso? Sarà irraggiungibile per qualche secondo.',
  fsRestarted: 'Riavvio richiesto: ricarica la pagina fra qualche secondo.',
  fsGesture: 'Tasto destro, o pressione prolungata, per il menu.',
  fsNewFolderHere: 'Nuova cartella dentro',
  fsProtected: 'Non leggibile (hash della password)',
  fsCompact: 'salva compatto',
  fsNotJson: 'JSON non valido',

  // --- the explorer itself ---
  fsUsage: (used, total) => `${used} di ${total} occupati`,
  fsRoot: 'Radice',
  fsEmpty: 'Questa cartella è vuota.',
  fsTruncated: 'Solo le prime voci — la cartella ne contiene altre.',
  fsDownload: 'Scarica',
  fsEdit: 'Modifica',
  fsDelete: 'Elimina',
  fsUpload: 'Carica',
  fsNewFolder: 'Nuova cartella',
  fsFolderName: 'Nome della cartella',
  fsSave: 'Salva',
  fsCancel: 'Annulla',
  fsSaved: 'Salvato.',
  fsConfirmDelete: (name) => `Eliminare «${name}» definitivamente?`,
  fsUploading: (percent) => `Trasferimento … ${percent} %`,
  fsTooLarge: 'Troppo grande per l\'editor — scaricalo.',
  fsBinary: 'Non è testo — solo download.',

  // --- expert mode ---
  expertTitle: 'Modalità esperto',
  expertUnlocked:
    'La modalità esperto è attiva. Le schede aggiornamento e debug sono ' +
    'raggiungibili — da chiunque sia sulla stessa rete.',
  expertLock: 'Blocca di nuovo',
  expertEnterHint:
    'Inserisci la password per aprire le schede aggiornamento e debug. Lo ' +
    'sblocco resta anche dopo un riavvio.',
  expertSetHint:
    'Su questo orologio non è ancora impostata alcuna password. Vale la ' +
    'prima inserita qui; fino ad allora aggiornamento e debug restano ' +
    'bloccati.',
  expertPassword: 'Password',
  expertUnlock: 'Sblocca',
  expertSet: 'Imposta la password',
  expertMinLength: (count) => `Almeno ${count} caratteri.`,
  expertLockedOut:
    "Troppi tentativi errati. L'orologio non accetta password per qualche " +
    'minuto.',
  expertForgotten: 'Password dimenticata?',
  expertResetHint: (time) =>
    `Poco dopo l'accensione la password può essere cancellata. Restano ${time}. Dopo serve togliere la corrente — o il cavo USB.`,
  expertReset: 'Cancella la password',

  // --- error codes reported by the clock (see lib/errors.js) ---
  err_otaBegin: 'Aggiornamento rifiutato',
  err_otaWrite: 'Errore di scrittura durante il flash',
  err_otaIncomplete: 'Immagine incompleta',
  err_otaAborted: 'Caricamento interrotto',
  err_otaNoImage: 'Nessuna immagine ricevuta',
  err_otaNoUpdate: 'Nessun aggiornamento disponibile',
  err_otaBusy: 'Un aggiornamento è già in corso',
  err_otaServer: 'Server di aggiornamento non raggiungibile',
  err_otaManifestHttp: 'Manifest non recuperabile',
  err_otaManifestParse: 'Manifest illeggibile',
  err_otaDownload: 'Download non riuscito',
  err_otaConnectionLost: 'Connessione persa durante il download',
  err_otaSize: 'Download incompleto',
  err_otaChecksum: 'Somma di controllo errata — immagine scartata',
  err_calibrationTooClose: 'I due punti sono troppo vicini',
  err_calibrationRange: 'Luminosità fuori dall’intervallo valido',
  err_lumNoSuchPoint: 'Questo punto non esiste più: probabilmente già eliminato altrove',
  err_lumRange: 'Intervallo non valido: da 1 a 100 %, con almeno 5 % di distanza',
  err_calibTooBright: 'Troppa luce per misurare: coprire l’orologio o oscurare la stanza',
  err_calibBusy: 'È già in corso una misura',
  err_calibLabActive: 'Il laboratorio sta occupando i LED',
  err_calibNoSensor: 'Questo orologio non ha un sensore di luce',
  err_calibSaturated: 'Il sensore satura a ogni gradino di sensibilità',
  err_calibNoCoupling: 'Nessuna cella raggiunge il sensore',
  err_calibStore: 'Non è stato possibile salvare la misura',
  err_calibCancelled: 'Annullato',
  err_calibNoTask: 'Memoria insufficiente per la misura',
  err_labCalibrating: 'L’orologio sta misurando la propria luce',
  err_couplingInvalid: 'La misura della luce propria è illeggibile',
  err_hostnameInvalid: 'Questo nome non contiene caratteri utilizzabili',
  err_wifiConnect: (ssid) => `Impossibile connettersi a «${ssid}»`,
  err_wifiFallback: (ssid) => `Anche il ritorno a «${ssid}» non è riuscito`,
  err_wifiNoSsid: 'Nessun nome di rete indicato',
  err_portalBusy: 'È già in corso un tentativo di connessione',

  err_languageNotOnPanel: 'Questa lingua non corrisponde al pannello di lettere dell’orologio — modificabile in modalità esperto',
  err_expertLocked: 'La modalità esperto è bloccata',
  err_expertLockedOut: 'Troppi tentativi — riprova più tardi',
  err_expertWrongPassword: 'Password errata',
  err_expertPasswordShort: 'La password è troppo corta',
  err_expertNoGrace: 'La finestra per cancellare la password è chiusa',

  err_fsPath: 'Percorso non valido',
  err_fsBody: 'Richiesta illeggibile',
  err_fsNotFound: 'Non trovato',
  err_fsNotDir: 'Non è una cartella',
  err_fsIsDir: 'È una cartella',
  err_fsOpen: 'Impossibile creare il file',
  err_fsWrite: 'Errore di scrittura: il file system è probabilmente pieno',
  err_fsRename: 'Impossibile mettere il file al suo posto',
  err_fsAborted: 'Trasferimento interrotto',
  err_fsTooBig: 'Troppo grande per l\'editor',
  err_fsNotEmpty: 'La cartella non è vuota',
  err_fsExists: 'Esiste già',
  err_fsDelete: 'Eliminazione non riuscita',
  err_fsMkdir: 'Impossibile creare la cartella',

  err_nvsPath: 'Namespace o chiave mancante',
  err_nvsBody: 'Richiesta illeggibile',
  err_nvsNamespace: 'Namespace non trovato',
  err_nvsNotFound: 'Chiave non trovata',
  err_nvsProtected: 'Questo valore non viene fornito',
  err_nvsBinary: 'Valore binario: solo download',
  err_nvsTooBig: 'Troppo grande per l\'editor',
  err_nvsNotANumber: 'Questa chiave contiene un numero',
  err_nvsRead: 'Impossibile leggere il valore',
  err_nvsWrite: 'Impossibile scrivere il valore',
  err_nvsDelete: 'Eliminazione non riuscita',
  err_nvsMemory: 'Memoria insufficiente',
  err_nvsNamespaceDelete: 'Un namespace sparisce con la sua ultima chiave',
  err_factoryMissing: 'Nessun profilo di fabbrica nel file system',
  err_factoryLayout: 'Il profilo di fabbrica non ha la struttura attesa',
  err_factoryChecksum: 'Il profilo di fabbrica non corrisponde al suo checksum',
  err_factorySchema: 'Schema del profilo di fabbrica sconosciuto',
  err_factoryModel: 'Il profilo di fabbrica descrive un altro modello',
  err_factoryShape: 'Profilo di fabbrica incompleto o errato',
  err_factoryNotMonotone: 'La griglia di fabbrica cala al crescere della luce',
  err_factoryTooBig: 'Il profilo di fabbrica non ha la dimensione di un profilo',
  err_factoryUnreadable: 'Profilo di fabbrica illeggibile',
  err_factoryUnavailable: 'Nessun profilo di fabbrica valido da ripristinare',

  // --- api errors ---
  connectionLost: "Collegamento con l'orologio interrotto",
  uploadAborted: 'Caricamento interrotto'
};
