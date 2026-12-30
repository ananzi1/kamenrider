import { useEffect, useState, useMemo, useCallback } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import type { WatchHistory } from '../../../shared/types'
import { lookupTitle } from '../../../shared/episode-titles'
import { useAppStore } from '../stores/useAppStore'
import { Tv, Film } from '../components/Icons'

function formatDate(iso: string): string {
  const d = new Date(iso)
  const now = new Date()
  const diff = now.getTime() - d.getTime()
  const minutes = Math.floor(diff / 60000)
  const hours = Math.floor(diff / 3600000)
  const days = Math.floor(diff / 86400000)

  if (minutes < 1) return '刚刚'
  if (minutes < 60) return `${minutes} 分钟前`
  if (hours < 24) return `${hours} 小时前`
  if (days < 7) return `${days} 天前`

  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

function formatProgress(progress: number, duration: number): string {
  if (!duration || duration <= 0) return '0%'
  const pct = Math.round((progress / duration) * 100)
  return `${pct}%`
}

function formatTime(seconds: number): string {
  if (!isFinite(seconds) || seconds < 0) return '0:00'
  const m = Math.floor(seconds / 60)
  const s = Math.floor(seconds % 60)
  return `${m}:${s.toString().padStart(2, '0')}`
}

/**
 * 历史记录只保存系列名与集数，这里解析出纯剧集标题：
 * 优先用扫描结果里的 episodeTitle（已去掉「第N话」前缀），
 * 其次按系列名+集数查内置标题库，都没有时返回空字符串。
 */
function resolveEpisodeTitle(
  scannedTitle: string | undefined,
  seriesName: string,
  episodeNumber: number
): string {
  if (scannedTitle) {
    const stripped = scannedTitle.replace(/^第\d+[话集]\s*/, '').trim()
    if (stripped && stripped !== `第${episodeNumber}集`) return stripped
  }
  if (episodeNumber > 0) {
    const canonical = lookupTitle(seriesName, episodeNumber)
    if (canonical) return canonical
  }
  return ''
}

export default function HistoryPage(): JSX.Element {
  const navigate = useNavigate()
  const { videoFiles } = useAppStore()
  const [history, setHistory] = useState<WatchHistory[]>([])
  const [loading, setLoading] = useState(true)

  // Build filePath → video lookup map for navigation and episode titles
  const videoByPath = useMemo(() => {
    const map = new Map<string, { id: string; episodeTitle: string; episodeNumber: number }>()
    for (const f of videoFiles) {
      map.set(f.filePath, { id: f.id, episodeTitle: f.episodeTitle, episodeNumber: f.episodeNumber })
    }
    return map
  }, [videoFiles])

  // Navigate to player by history item, looking up the correct video ID
  const handleHistoryClick = useCallback(
    (item: WatchHistory): void => {
      const video = videoByPath.get(item.filePath)
      if (video) {
        navigate(`/player/${video.id}`)
      }
    },
    [navigate, videoByPath]
  )

  useEffect(() => {
    ;(async () => {
      const data = await window.electronAPI.getAllWatchHistory()
      // Sort by last watched descending
      data.sort((a, b) => {
        const da = a.lastWatchedAt ? new Date(a.lastWatchedAt).getTime() : 0
        const db = b.lastWatchedAt ? new Date(b.lastWatchedAt).getTime() : 0
        return db - da
      })
      setHistory(data)
      setLoading(false)
    })()
  }, [])

  // Loading
  if (loading) {
    return (
      <div className="flex-1 flex flex-col">
        <header className="flex items-center px-8 py-5 border-b border-white/[0.05] bg-gray-950/80 backdrop-blur-md shrink-0">
          <Link to="/" className="text-gray-400 hover:text-white transition-colors">
            ← 返回首页
          </Link>
          <h1 className="text-xl font-bold ml-4">观看历史</h1>
        </header>
        <main className="flex-1 flex items-center justify-center">
          <div className="w-10 h-10 border-[3px] border-primary-500/20 border-t-primary-500 rounded-full animate-spin-slow" />
        </main>
      </div>
    )
  }

  // Empty
  if (history.length === 0) {
    return (
      <div className="flex-1 flex flex-col">
        <header className="flex items-center px-8 py-5 border-b border-white/[0.05] bg-gray-950/80 backdrop-blur-md shrink-0">
          <Link to="/" className="text-gray-400 hover:text-white transition-colors">
            ← 返回首页
          </Link>
          <h1 className="text-xl font-bold ml-4">观看历史</h1>
        </header>
        <main className="flex-1 flex items-center justify-center">
          <div className="text-center flex flex-col items-center gap-5">
            <Film className="text-gray-700 opacity-40" />
            <div className="text-center">
              <h2 className="text-xl font-bold mb-2">暂无观看记录</h2>
              <p className="text-gray-400 leading-relaxed">
                开始播放视频后，观看进度将自动记录在这里
              </p>
            </div>
            <Link
              to="/"
              className="px-5 py-2 bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.06] rounded-lg text-sm transition-colors"
            >
              返回首页浏览
            </Link>
          </div>
        </main>
      </div>
    )
  }

  return (
    <div className="flex-1 flex flex-col">
      {/* Header */}
      <header className="flex items-center px-8 py-5 border-b border-white/[0.05] bg-gray-950/80 backdrop-blur-md shrink-0">
        <Link to="/" className="text-gray-400 hover:text-white transition-colors">
          ← 返回首页
        </Link>
        <h1 className="text-xl font-bold ml-4">观看历史</h1>
        <span className="ml-3 text-sm text-gray-500">{history.length} 条记录</span>
      </header>

      {/* History list */}
      <main className="flex-1 overflow-y-auto p-6">
        <div className="space-y-2 max-w-4xl mx-auto">
          {history.map((item) => {
            const video = videoByPath.get(item.filePath)
            const available = video !== undefined
            // 优先用当前扫描结果里的集数/标题（历史上保存的集数可能来自旧解析规则）
            const episodeNumber = video?.episodeNumber ?? item.episodeNumber
            const episodeTitle = resolveEpisodeTitle(video?.episodeTitle, item.seriesName, episodeNumber)
            return (
            <button
              key={item.filePath}
              onClick={() => handleHistoryClick(item)}
              disabled={!available}
              className={`w-full flex items-center gap-4 px-5 py-4 rounded-xl text-left transition-all duration-200 group ${
                available
                  ? 'bg-white/[0.02] border border-white/[0.04] hover:bg-white/[0.05] hover:border-white/[0.08] cursor-pointer'
                  : 'bg-white/[0.01] border border-white/[0.02] opacity-40 cursor-not-allowed'
              }`}
            >
              {/* Episode info */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1.5 min-w-0">
                  <span className="text-sm text-gray-300 font-medium shrink-0">{item.seriesName}</span>
                  {episodeNumber > 0 && (
                    <span className="text-xs text-gray-500 shrink-0">第{episodeNumber}集</span>
                  )}
                  {episodeTitle && (
                    <span className="text-sm text-gray-100 truncate" title={episodeTitle}>
                      {episodeTitle}
                    </span>
                  )}
                  {item.completed && (
                    <span className="text-[11px] px-2 py-0.5 rounded-full bg-green-400/10 border border-green-400/20 text-green-400 shrink-0">
                      已看完
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-3">
                  {/* Progress bar */}
                  <div className="flex-1 h-1.5 bg-white/[0.06] rounded-full overflow-hidden max-w-[200px]">
                    <div
                      className={`h-full rounded-full transition-[width] duration-500 ${
                        item.completed
                          ? 'bg-green-500/50'
                          : 'bg-gradient-to-r from-primary-500 to-primary-400'
                      }`}
                      style={{
                        width: item.duration > 0
                          ? `${Math.min(100, (item.progress / item.duration) * 100)}%`
                          : '0%'
                      }}
                    />
                  </div>
                  <span className="text-xs text-gray-500 tabular-nums min-w-[80px]">
                    {item.completed
                      ? formatTime(item.duration)
                      : `${formatTime(item.progress)} / ${formatTime(item.duration)}`}
                  </span>
                </div>
              </div>

              {/* Time */}
              <div className="text-right shrink-0">
                <p className="text-xs text-gray-500">
                  {item.lastWatchedAt ? formatDate(item.lastWatchedAt) : ''}
                </p>
              </div>
            </button>
            )
          })}
        </div>
      </main>
    </div>
  )
}
