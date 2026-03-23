import {
  app,
  BrowserWindow,
  ipcMain,
  session,
  systemPreferences
} from "electron";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function isTrustedAppUrl(rawUrl = "") {
  try {
    const url = new URL(rawUrl);
    return url.hostname === "127.0.0.1" || url.hostname === "localhost";
  } catch {
    return rawUrl.startsWith("file://");
  }
}

function configureSessionPermissions(targetSession) {
  targetSession.setPermissionCheckHandler((_webContents, permission, requestingOrigin, details) => {
    if (permission !== "media") {
      return false;
    }

    if (details?.mediaType && !["video", "audio", "unknown"].includes(details.mediaType)) {
      return false;
    }

    return isTrustedAppUrl(details?.requestingUrl ?? requestingOrigin ?? "");
  });

  targetSession.setPermissionRequestHandler((_webContents, permission, callback, details) => {
    if (permission !== "media") {
      callback(false);
      return;
    }

    callback(isTrustedAppUrl(details?.requestingUrl ?? ""));
  });
}

async function getCameraAccessState() {
  if (process.platform !== "darwin") {
    return {
      status: "unknown",
      canPrompt: false
    };
  }

  const status = systemPreferences.getMediaAccessStatus("camera");
  return {
    status,
    canPrompt: status === "not-determined"
  };
}

async function requestCameraAccess() {
  if (process.platform !== "darwin") {
    return {
      granted: true,
      status: "unknown",
      requiresManualEnable: false
    };
  }

  const before = systemPreferences.getMediaAccessStatus("camera");
  const granted = await systemPreferences.askForMediaAccess("camera");
  const after = systemPreferences.getMediaAccessStatus("camera");

  return {
    granted,
    status: after,
    requiresManualEnable: !granted && before !== "not-determined"
  };
}

function createWindow() {
  const window = new BrowserWindow({
    width: 1600,
    height: 980,
    minWidth: 1200,
    minHeight: 760,
    backgroundColor: "#081218",
    title: "SNSX-IMMERSIVE-X",
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  const devServerUrl = process.env.VITE_DEV_SERVER_URL;

  if (devServerUrl) {
    window.loadURL(devServerUrl);
    window.webContents.openDevTools({ mode: "detach" });
    return;
  }

  window.loadFile(path.resolve(__dirname, "../dist/index.html"));
}

app.whenReady().then(() => {
  configureSessionPermissions(session.defaultSession);
  ipcMain.handle("snsx:get-camera-access-state", () => getCameraAccessState());
  ipcMain.handle("snsx:request-camera-access", () => requestCameraAccess());
  createWindow();

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});
