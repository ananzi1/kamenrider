/**
 * 本地文件 ↔ 自定义 media:// 协议 URL 的互转。
 *
 * 应用不再关闭 webSecurity 直接加载 file://，而是由主进程注册 media:// 协议
 * （见 src/main/media-protocol.ts）按需读取本地视频/封面文件。
 *
 * Windows：D:\videos\01.mp4 → media://local/D%3A/videos/01.mp4
 * POSIX：  /home/user/a.mp4 → media://local/home/user/a.mp4
 */

const MEDIA_HOST = 'local'

export function toMediaUrl(filePath: string): string {
  const normalized = filePath.replace(/\\/g, '/')
  // 去掉 POSIX 根路径开头的 /（URL pathname 会自带一个），Windows 盘符路径没有开头斜杠
  const trimmed = normalized.startsWith('/') ? normalized.slice(1) : normalized
  const encoded = trimmed
    .split('/')
    .map((part) => encodeURIComponent(part))
    .join('/')
  return `media://${MEDIA_HOST}/${encoded}`
}

export function mediaUrlToFilePath(url: string): string | null {
  try {
    const parsed = new URL(url)
    if (parsed.protocol !== 'media:' || parsed.hostname !== MEDIA_HOST) return null
    let filePath = decodeURIComponent(parsed.pathname)
    // Windows：/F:/videos/01.mp4 → F:/videos/01.mp4；POSIX 的 /home/... 保持原样
    if (/^\/[A-Za-z]:/.test(filePath)) {
      filePath = filePath.slice(1)
    }
    return filePath || null
  } catch {
    return null
  }
}
