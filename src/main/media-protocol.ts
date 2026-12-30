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

/**
 * 仅本应用的本地渲染进程会加载 media://（且已禁止打开远程页面 / 导航），
 * 放开 ACAO 是为了让 renderer 侧 fetch 也能读到明确的 200/206/403 状态
 * （Chromium 新版对自定义协议的 fetch 会做 CORS 校验）。
 */
const CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*'
}

function errorResponse(status: number, message: string, extra: Record<string, string> = {}): Response {
  return new Response(message, { status, headers: { ...CORS_HEADERS, ...extra } })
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
        corsEnabled: true,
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
      return errorResponse(400, 'Bad request')
    }
    if (!isAllowedPath(filePath)) {
      return errorResponse(403, 'Forbidden')
    }

    let size: number
    try {
      const info = await fs.stat(filePath)
      if (!info.isFile()) return errorResponse(404, 'Not found')
      size = info.size
    } catch {
      return errorResponse(404, 'Not found')
    }

    const mime = mimeTypeOf(filePath)
    const rangeHeader = request.headers.get('range')

    // 无 Range：一次性流式返回整个文件
    if (!rangeHeader) {
      return new Response(toWebStream(filePath), {
        status: 200,
        headers: {
          ...CORS_HEADERS,
          'Content-Type': mime,
          'Content-Length': String(size),
          'Accept-Ranges': 'bytes'
        }
      })
    }

    // 有 Range：解析 bytes=start-end / bytes=start- / bytes=-suffix
    const match = /^bytes=(\d*)-(\d*)$/.exec(rangeHeader.trim())
    if (!match || (match[1] === '' && match[2] === '')) {
      return errorResponse(416, '', { 'Content-Range': `bytes */${size}` })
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
      return errorResponse(416, '', { 'Content-Range': `bytes */${size}` })
    }

    return new Response(toWebStream(filePath, { start, end }), {
      status: 206,
      headers: {
        ...CORS_HEADERS,
        'Content-Type': mime,
        'Content-Length': String(end - start + 1),
        'Content-Range': `bytes ${start}-${end}/${size}`,
        'Accept-Ranges': 'bytes'
      }
    })
  })
}
