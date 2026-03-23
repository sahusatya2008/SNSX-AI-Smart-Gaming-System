import { contextBridge, ipcRenderer } from "electron";
import process from "node:process";

contextBridge.exposeInMainWorld("electronAPI", {
  platform: process.platform,
  versions: process.versions,
  getCameraAccessState: () => ipcRenderer.invoke("snsx:get-camera-access-state"),
  requestCameraAccess: () => ipcRenderer.invoke("snsx:request-camera-access")
});
