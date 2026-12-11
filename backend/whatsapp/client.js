const { Client, LocalAuth } = require("whatsapp-web.js");
const qrcode = require("qrcode-terminal");
const QRCode = require("qrcode-terminal/vendor/QRCode");
const QRErrorCorrectLevel = require("qrcode-terminal/vendor/QRCode/QRErrorCorrectLevel");
const path = require("path");

const AUTH_DATA_PATH = path.resolve(__dirname, "..", ".wwebjs_auth");
const MAX_AUTO_RECONNECT = 2;
const RECONNECT_DELAY_MS = 5000;

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function generateQrSvg(qrText) {
  if (!qrText) return null;
  const qr = new QRCode(-1, QRErrorCorrectLevel.L);
  qr.addData(qrText);
  qr.make();

  const moduleCount = qr.getModuleCount();
  const quietZone = 4;
  const totalSize = moduleCount + quietZone * 2;
  const rects = [];

  for (let row = 0; row < moduleCount; row++) {
    for (let col = 0; col < moduleCount; col++) {
      if (qr.isDark(row, col)) {
        rects.push(`<rect x="${col + quietZone}" y="${row + quietZone}" width="1" height="1" />`);
      }
    }
  }

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${totalSize} ${totalSize}" shape-rendering="crispEdges" role="img" aria-label="QR Code WhatsApp">`,
    `<rect width="${totalSize}" height="${totalSize}" fill="#ffffff" />`,
    `<g fill="#0f172a">${rects.join("")}</g>`,
    `</svg>`,
  ].join("");
}

function createWhatsAppManager(options = {}) {
  let activeClient = null;
  let initPromise = null;
  let destroyPromise = null;
  let reconnectTimer = null;
  let autoReconnectAttempts = 0;
  let isShuttingDown = false;

  const state = {
    status: "initializing", // initializing | qr | authenticated | ready | disconnected | auth_failure
    message: "Menginisialisasi sesi WhatsApp...",
    qrSvg: null,
    reason: null,
    phoneNumber: null,
    pushname: null,
    updatedAt: new Date().toISOString(),
  };

  function setState(patch) {
    Object.assign(state, patch, { updatedAt: new Date().toISOString() });
  }

  function clearReconnectTimer() {
    if (reconnectTimer) {
      clearTimeout(reconnectTimer);
      reconnectTimer = null;
    }
  }

  class SafeLocalAuth extends LocalAuth {
    async afterBrowserInitialized() {
      if (typeof super.afterBrowserInitialized === "function") {
        await super.afterBrowserInitialized();
      }
      // Tutup tab restore sisa sesi Chromium sebelumnya agar tidak memicu konflik "open in another window"
      const browser = this.client && this.client.pupBrowser;
      const mainPage = this.client && this.client.pupPage;
      if (browser && typeof browser.pages === "function") {
        const pages = await browser.pages().catch(() => []);
        for (const p of pages) {
          if (p !== mainPage) {
            await p.close().catch(() => {});
          }
        }
      }
    }

    async logout() {
      // Pastikan browser Chromium milik client sudah ditutup sebelum LocalAuth menghapus folder sesi
      if (destroyPromise) {
        await destroyPromise.catch(() => {});
      } else if (this.client && this.client.pupBrowser) {
        const browser = this.client.pupBrowser;
        if (browser.isConnected && browser.isConnected()) {
          await browser.close().catch(() => {});
        }
      }

      // Beri jeda singkat agar OS Windows melepas kunci lockfile secara alami
      await delay(400);

      try {
        await super.logout();
      } catch (err) {
        const msg = String(err && err.message ? err.message : err);
        if (msg.includes("EBUSY") || msg.includes("EPERM") || msg.includes("ENOENT")) {
          console.warn("Peringatan pembersihan sesi LocalAuth saat logout:", msg);
          return;
        }
        throw err;
      }
    }
  }

  const defaultClientFactory = () =>
    new Client({
      authStrategy: new SafeLocalAuth({
        dataPath: AUTH_DATA_PATH,
        rmMaxRetries: 8,
      }),
      puppeteer: {
        args: [
          "--no-sandbox",
          "--disable-setuid-sandbox",
          "--disable-dev-shm-usage",
          "--disable-extensions",
          "--disable-gpu",
          "--disable-session-crashed-bubble",
          "--hide-crash-restore-bubble",
        ],
      },
    });

  const clientFactory = options.clientFactory || defaultClientFactory;
  const printTerminalQr =
    options.printTerminalQr !== undefined
      ? options.printTerminalQr
      : (qr) => qrcode.generate(qr, { small: true });

  async function destroyActiveClient() {
    if (destroyPromise) {
      return destroyPromise;
    }

    if (!activeClient) {
      return;
    }

    const clientToDestroy = activeClient;
    destroyPromise = (async () => {
      try {
        if (typeof clientToDestroy.removeAllListeners === "function") {
          clientToDestroy.removeAllListeners();
        }

        const browser = clientToDestroy.pupBrowser;
        const proc =
          browser && typeof browser.process === "function" ? browser.process() : null;

        if (typeof clientToDestroy.destroy === "function") {
          await clientToDestroy.destroy().catch((err) => {
            console.warn("Peringatan saat destroy client WhatsApp:", err.message);
          });
        } else if (browser && typeof browser.close === "function") {
          await browser.close().catch((err) => {
            console.warn("Peringatan saat menutup browser WhatsApp:", err.message);
          });
        }

        // Tunggu proses Chromium instance ini benar-benar keluar agar userDataDir tidak terkunci
        if (proc && proc.exitCode === null && !proc.killed) {
          await Promise.race([
            new Promise((resolve) => proc.once("exit", resolve)),
            delay(2500),
          ]);
        }

        await delay(300);
      } finally {
        if (activeClient === clientToDestroy) {
          activeClient = null;
        }
        destroyPromise = null;
      }
    })();

    return destroyPromise;
  }

  function attachListeners(clientInstance) {
    clientInstance.on("qr", (qr) => {
      if (clientInstance !== activeClient || isShuttingDown) return;
      if (state.status === "authenticated" || state.status === "ready") return;

      let qrSvg = null;
      try {
        qrSvg = generateQrSvg(qr);
      } catch (err) {
        console.error("Gagal membuat SVG QR WhatsApp:", err.message);
      }

      setState({
        status: "qr",
        message: "Menunggu pemindaian QR WhatsApp",
        qrSvg,
        reason: null,
      });

      console.log("Scan QR berikut dengan WhatsApp di HP Anda:");
      try {
        printTerminalQr(qr);
      } catch (err) {
        console.warn("Gagal menampilkan QR di terminal:", err.message);
      }
    });

    clientInstance.on("authenticated", () => {
      if (clientInstance !== activeClient || isShuttingDown) return;

      setState({
        status: "authenticated",
        message: "Autentikasi berhasil, menyiapkan sesi...",
        qrSvg: null,
        reason: null,
      });
      console.log("Autentikasi WhatsApp berhasil, menyiapkan sesi...");
    });

    clientInstance.on("ready", () => {
      if (clientInstance !== activeClient || isShuttingDown) return;

      autoReconnectAttempts = 0;
      clearReconnectTimer();

      const phoneNumber = clientInstance.info?.wid?.user || null;
      const pushname = clientInstance.info?.pushname || null;

      setState({
        status: "ready",
        message: "WhatsApp berhasil terhubung dan siap digunakan",
        qrSvg: null,
        reason: null,
        phoneNumber,
        pushname,
      });
      console.log("WhatsApp berhasil terhubung dan siap digunakan!");
    });

    clientInstance.on("auth_failure", async (msg) => {
      if (clientInstance !== activeClient || isShuttingDown) return;

      clearReconnectTimer();
      setState({
        status: "auth_failure",
        message: "Autentikasi WhatsApp gagal. Silakan hubungkan ulang.",
        qrSvg: null,
        reason: msg || "auth_failure",
        phoneNumber: null,
        pushname: null,
      });
      console.error("Autentikasi WhatsApp gagal:", msg);

      await destroyActiveClient();
    });

    clientInstance.on("disconnected", async (reason) => {
      if (clientInstance !== activeClient) return;

      clearReconnectTimer();
      const normalizedReason = reason ? String(reason) : "DISCONNECTED";
      const isLogoutOrQrLimit =
        normalizedReason === "LOGOUT" ||
        normalizedReason === "Max qrcode retries reached" ||
        isShuttingDown;

      console.log("WhatsApp terputus:", normalizedReason);

      setState({
        status: "disconnected",
        message: isLogoutOrQrLimit
          ? `WhatsApp terputus (${normalizedReason}). Silakan hubungkan ulang untuk memindai QR baru.`
          : `Koneksi WhatsApp terputus (${normalizedReason}). Mencoba menghubungkan ulang...`,
        qrSvg: null,
        reason: normalizedReason,
        phoneNumber: null,
        pushname: null,
      });

      await destroyActiveClient();

      if (isLogoutOrQrLimit || isShuttingDown) {
        return;
      }

      if (autoReconnectAttempts < MAX_AUTO_RECONNECT) {
        autoReconnectAttempts += 1;
        console.log(
          `Menjadwalkan reconnect otomatis (${autoReconnectAttempts}/${MAX_AUTO_RECONNECT}) dalam ${RECONNECT_DELAY_MS / 1000} detik...`,
        );
        reconnectTimer = setTimeout(() => {
          reconnectTimer = null;
          reconnectWhatsApp({ manual: false }).catch((err) => {
            console.error("Gagal reconnect otomatis WhatsApp:", err.message);
          });
        }, RECONNECT_DELAY_MS);
      } else {
        setState({
          status: "disconnected",
          message: `WhatsApp terputus (${normalizedReason}). Silakan hubungkan ulang secara manual.`,
          qrSvg: null,
          reason: normalizedReason,
        });
      }
    });
  }

  async function initializeWhatsApp() {
    if (isShuttingDown) {
      return getStatus();
    }

    if (initPromise) {
      return initPromise;
    }

    if (destroyPromise) {
      await destroyPromise;
    }

    if (
      activeClient &&
      (state.status === "qr" || state.status === "authenticated" || state.status === "ready")
    ) {
      return getStatus();
    }

    initPromise = (async () => {
      try {
        clearReconnectTimer();
        await destroyActiveClient();

        if (isShuttingDown) {
          return getStatus();
        }

        setState({
          status: "initializing",
          message: "Menginisialisasi sesi WhatsApp...",
          qrSvg: null,
          reason: null,
          phoneNumber: null,
          pushname: null,
        });

        const clientInstance = clientFactory();
        activeClient = clientInstance;
        attachListeners(clientInstance);

        await clientInstance.initialize();
        return getStatus();
      } catch (err) {
        const errMsg = err && err.message ? err.message : String(err);
        console.error("Gagal inisialisasi WhatsApp:", errMsg);

        await destroyActiveClient();

        setState({
          status: "disconnected",
          message: `Gagal menginisialisasi WhatsApp (${errMsg}). Silakan hubungkan ulang.`,
          qrSvg: null,
          reason: errMsg,
          phoneNumber: null,
          pushname: null,
        });

        return getStatus();
      } finally {
        initPromise = null;
      }
    })();

    return initPromise;
  }

  async function reconnectWhatsApp({ manual = true } = {}) {
    if (isShuttingDown) {
      return getStatus();
    }

    if (manual) {
      autoReconnectAttempts = 0;
      clearReconnectTimer();
    }

    if (initPromise) {
      return initPromise;
    }

    if (state.status === "ready" || state.status === "authenticated") {
      return getStatus();
    }

    await destroyActiveClient();
    return initializeWhatsApp();
  }

  async function shutdown() {
    isShuttingDown = true;
    clearReconnectTimer();
    if (initPromise) {
      await initPromise.catch(() => {});
    }
    await destroyActiveClient();
    setState({
      status: "disconnected",
      message: "Layanan WhatsApp dimatikan.",
      qrSvg: null,
      reason: "SHUTDOWN",
      phoneNumber: null,
      pushname: null,
    });
  }

  function getStatus() {
    return { ...state };
  }

  function getClient() {
    return activeClient;
  }

  // Proxy agar pemanggilan client.info / client.pupPage / client.getNumberId / client.sendMessage
  // pada controller tetap kompatibel dan selalu mengarah ke instance tunggal aktif
  const clientProxy = new Proxy(
    {
      getStatus,
      getClient,
      initializeWhatsApp,
      reconnectWhatsApp,
      shutdown,
      destroyActiveClient,
      isReady: () => state.status === "ready" && !!(activeClient && activeClient.info && activeClient.pupPage),
    },
    {
      get(target, prop) {
        if (Object.prototype.hasOwnProperty.call(target, prop)) {
          return target[prop];
        }
        if (prop === "info") {
          return state.status === "ready" && activeClient ? activeClient.info : null;
        }
        if (prop === "pupPage") {
          return state.status === "ready" && activeClient ? activeClient.pupPage : null;
        }
        if (!activeClient) {
          return undefined;
        }
        const value = activeClient[prop];
        return typeof value === "function" ? value.bind(activeClient) : value;
      },
    },
  );

  return {
    clientProxy,
    initializeWhatsApp,
    reconnectWhatsApp,
    shutdown,
    getStatus,
    getClient,
    destroyActiveClient,
  };
}

const defaultManager = createWhatsAppManager();

if (process.env.WA_AUTO_INIT !== "false") {
  defaultManager.initializeWhatsApp().catch((err) => {
    console.error("Error inisialisasi awal WhatsApp:", err.message);
  });
}

defaultManager.clientProxy.createWhatsAppManager = createWhatsAppManager;
defaultManager.clientProxy.generateQrSvg = generateQrSvg;

module.exports = defaultManager.clientProxy;
