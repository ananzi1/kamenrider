import { contextBridge, ipcRenderer } from 'electron'
import type { AppConfig, ScanResult, WatchHistory } from '../shared/types'

// Expose protected methods that allow the renderer process to use
// the ipcRenderer without exposing the entire object
const api = {
  // Scanner
  scanVideos: (directory?: string, force?: boolean): Promise<ScanResult> =>
    ipcRenderer.invoke('scan-videos', directory, force),
  getConfig: (): Promise<AppConfig> => ipcRenderer.invoke('get-config'),
  setConfig: (key: keyof AppConfig, value: unknown): Promise<AppConfig> =>
    ipcRenderer.invoke('set-config', key, value),

  // Watch history
  getWatchHistory: (filePath: string): Promise<WatchHistory | null> =>
    ipcRenderer.invoke('get-watch-history', filePath),
  saveWatchProgress: (data: WatchHistory): Promise<void> =>
    ipcRenderer.invoke('save-watch-progress', data),
  getAllWatchHistory: (): Promise<WatchHistory[]> => ipcRenderer.invoke('get-all-watch-history'),

  // Cover image
  getCoverUrl: (seriesName: string): Promise<string | null> =>
    ipcRenderer.invoke('get-cover-url', seriesName),

  // Directory picker
  selectDirectory: (): Promise<string | null> => ipcRenderer.invoke('select-directory')
}

contextBridge.exposeInMainWorld('electronAPI', api)

export type ElectronAPI = typeof api
