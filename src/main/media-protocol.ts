import { app, protocol } from 'electron'
import { createReadStream, promises as fs } from 'fs'
import { extname, isAbsolute, join, relative, resolve } from 'path'
import { Readable } from 'stream'
import { mediaUrlToFilePath } from '../shared/media-url'
import { getConfig } from './storage'

const MIME_TYPES: Record<string, string> = {
  '.mp4': 'video/mp4',
  '.m4v': 'video/mp4',
  '.mkv': 'video/x-matroska',
  '.webm': 'video/webm',
  '.mov': 'video/quicktime',
  '.avi': 'video/x-msvideo',
  '.ts': 'video/mp2t',
  '.flv': 'video/x-flv',
  '.rmvb': 'application/vnd.rn-realmedia-vbr',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg'
}

function mimeTypeOf(filePath: string): string {
  return MIME_TYPES[extname(filePath).toLowerCase()] ?? 'application/octet-stream'
}

function toWebStream(filePath: string, options?: { start: number; end: number }): ReadableStream {
  return Readable.toWeb(createReadStream(filePath, options)) as unknown as ReadableStream
}

function isInside(parent: string, child: string): boolean {
  const rel = relative(resolve(parent), resolve(child))
  return rel !== '' && !rel.startsWith('..') && !isAbsolute(rel)
}

/**
 * 只允许读取「已配置的视频目录」与「应用自带 resources 目录」下的文件，
 * 防止渲染进程通过 media:// 读取任意系统文件。
 */
function isAllowedPath(filePath: string): boolean {
  const roots = [...getConfig().videoDirectories]
  roots.push(app.isPackaged ? process.resourcesPath : join(__dirname, '../../resources'))
  return roots.some((root) => isInside(root, filePath))
}

/**
 * 必须在 app ready 之前调用（Electron 要求 registerSchemesAsPrivileged 提前注册）。
 */
export function registerMediaScheme(): void {
  protocol.registerSchemesAsPrivileged([
    {
      scheme: 'media',
      privileges: {
        standard: true,
        secure: true,
        supportFetchAPI: true,
        stream: true
      }
    }
  ])
}

/**
 * app ready 之后调用：处理 media:// 请求，把本地文件按字节区间流式返回。
 * 支持 Range 请求（206 Partial Content），进度条拖动 seek 时无需把整个视频读进内存。
 */
export function registerMediaProtocol(): void {
  protocol.handle('media', async (request) => {
    const filePath = mediaUrlToFilePath(request.url)
    if (!filePath) {
      return new Response('Bad request', { status: 400 })
    }
    if (!isAllowedPath(filePath)) {
      return new Response('Forbidden', { status: 403 })
    }

    let size: number
    try {
      const info = await fs.stat(filePath)
      if (!info.isFile()) return new Response('Not found', { status: 404 })
      size = info.size
    } catch {
      return new Response('Not found', { status: 404 })
    }

    const mime = mimeTypeOf(filePath)
    const rangeHeader = request.headers.get('range')

    // 无 Range：一次性流式返回整个文件
    if (!rangeHeader) {
      return new Response(toWebStream(filePath), {
        status: 200,
        headers: {
          'Content-Type': mime,
          'Content-Length': String(size),
          'Accept-Ranges': 'bytes'
        }
      })
    }

    // 有 Range：解析 bytes=start-end / bytes=start- / bytes=-suffix
    const match = /^bytes=(\d*)-(\d*)$/.exec(rangeHeader.trim())
    if (!match || (match[1] === '' && match[2] === '')) {
      return new Response(null, {
        status: 416,
        headers: { 'Content-Range': `bytes */${size}` }
      })
    }

    let start: number
    let end: number
    if (match[1] === '') {
      const suffixLength = parseInt(match[2], 10)
      start = Math.max(0, size - suffixLength)
      end = size - 1
    } else {
      start = parseInt(match[1], 10)
      end = match[2] === '' ? size - 1 : Math.min(parseInt(match[2], 10), size - 1)
    }

    if (Number.isNaN(start) || Number.isNaN(end) || start > end || start >= size) {
      return new Response(null, {
        status: 416,
        headers: { 'Content-Range': `bytes */${size}` }
      })
    }

    return new Response(toWebStream(filePath, { start, end }), {
      status: 206,
      headers: {
        'Content-Type': mime,
        'Content-Length': String(end - start + 1),
        'Content-Range': `bytes ${start}-${end}/${size}`,
        'Accept-Ranges': 'bytes'
      }
    })
  })
}
