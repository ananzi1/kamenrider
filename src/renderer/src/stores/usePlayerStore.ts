import { create } from 'zustand'

interface PlayerState {
  // Playback state
  isPlaying: boolean
  setIsPlaying: (v: boolean) => void

  currentTime: number
  duration: number
  setTime: (current: number, dur: number) => void

  volume: number
  setVolume: (v: number) => void

  playbackRate: number
  setPlaybackRate: (rate: number) => void
}

export const usePlayerStore = create<PlayerState>((set) => ({
  isPlaying: false,
  setIsPlaying: (v) => set({ isPlaying: v }),

  currentTime: 0,
  duration: 0,
  setTime: (current, duration) => set({ currentTime: current, duration }),

  volume: 1,
  setVolume: (v) => set({ volume: v }),

  playbackRate: 1,
  setPlaybackRate: (rate) => set({ playbackRate: rate })
}))
