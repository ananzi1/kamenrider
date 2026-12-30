import { ipcMain, dialog, app } from 'electron'
import { join } from 'path'
import { existsSync } from 'fs'
import { scanVideos } from './scanner'
import { getConfig, setConfig, getHistory, getAllHistory, saveProgress } from './storage'
import { getCoverFile } from '../shared/series-covers'
import { toMediaUrl } from '../shared/media-url'
import type { AppConfig } from '../shared/types'

export function registerIpcHandlers(): void {
  // --- Scanner ---

  ipcMain.handle('scan-videos', async (_event, directory?: string, force?: boolean) => {
    const config = getConfig()
    const dirs = directory ? [directory, ...config.videoDirectories] : config.videoDirectories

    if (dirs.length === 0) return { files: [], series: [] }

    const uniqueDirs = [...new Set(dirs.filter(Boolean))]
    const result = await scanVideos(uniqueDirs, { force: force === true })
    return result
  })

  // --- Config ---

  ipcMain.handle('get-config', async () => {
    return getConfig()
  })

  ipcMain.handle('set-config', async (_event, key: string, value: unknown) => {
    setConfig(key as keyof AppConfig, value)
    return getConfig()
  })

  // --- Watch History ---

  ipcMain.handle('get-watch-history', async (_event, filePath: string) => {
    return getHistory(filePath)
  })

  ipcMain.handle('get-all-watch-history', async () => {
    return getAllHistory()
  })

  ipcMain.handle('save-watch-progress', async (_event, data) => {
    saveProgress(data)
  })

  // --- Directory Picker ---

  ipcMain.handle('select-directory', async () => {
    const result = await dialog.showOpenDialog({
      properties: ['openDirectory']
    })
    if (result.canceled || result.filePaths.length === 0) return null
    return result.filePaths[0]
  })

  // --- Cover Image ---

  ipcMain.handle('get-cover-url', async (_event, seriesName: string) => {
    const coverFile = getCoverFile(seriesName)
    if (!coverFile) return null

    // 打包后 resources/ 位于 app.asar 内，用 app.getAppPath() 才能定位到
    const coverPath = app.isPackaged
      ? join(app.getAppPath(), 'resources', coverFile)
      : join(__dirname, '../../resources', coverFile)

    if (!existsSync(coverPath)) return null

    // 渲染进程通过自定义 media:// 协议加载本地封面（不再需要关闭 webSecurity）
    return toMediaUrl(coverPath)
  })
}
