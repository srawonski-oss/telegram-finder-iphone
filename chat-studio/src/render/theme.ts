import type { Appearance, Participant, Project, Side } from '../types'
import { STR, type Strings } from '../lib/strings'
import { fontVersion } from './text'

export interface BubbleStyle { top: string; bottom: string; flat: boolean; text: string; meta: string; check: string; link: string; icon: string }
export interface Theme {
  dark: boolean; accent: string
  bubble: Record<Side, BubbleStyle>
  glass: string; rim: string; chromeText: string; chromeSub: string; pill: string; red: string
}
export const DEFAULTS = {
  dark: { outTop: '#8a4bf2', outBottom: '#376dfe', incoming: '#23221f', accent: '#5288f1' },
  light: { outTop: '#e1ffc7', outBottom: '#e1ffc7', incoming: '#ffffff', accent: '#0a84ff' },
}
export const luma = (hex: string) => { const n = parseInt(hex.slice(1), 16); return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255 }

function bubbleStyle(top: string, bottom: string, out: boolean, accent: string): BubbleStyle {
  const light = (luma(top) + luma(bottom)) / 2 > 0.66, green = light && out && top === DEFAULTS.light.outTop
  return {
    top, bottom, flat: top === bottom,
    text: light ? '#000000' : '#ffffff',
    meta: green ? 'rgba(0,130,10,.62)' : light ? 'rgba(60,60,67,.5)' : out ? 'rgba(255,255,255,.55)' : 'rgba(255,255,255,.5)',
    check: green ? '#21a81c' : light ? accent : '#ffffff',
    link: light ? '#0a6fe0' : out ? '#ffffff' : '#6ea3ff',
    icon: light || !out ? accent : '#ffffff',
  }
}
export function theme(p: Project): Theme {
  const a = p.appearance, d = DEFAULTS[a.theme], dark = a.theme === 'dark', accent = a.accent ?? d.accent
  const side = (s: Side) => {
    const own = p.participants[s].bubble, out = s === p.owner
    return own ? bubbleStyle(own.top, own.bottom, out, accent)
      : out ? bubbleStyle(a.outTop ?? d.outTop, a.outBottom ?? a.outTop ?? d.outBottom, true, accent)
        : bubbleStyle(a.incoming ?? d.incoming, a.incoming ?? d.incoming, false, accent)
  }
  return {
    dark, accent, bubble: { a: side('a'), b: side('b') },
    glass: dark ? 'rgba(46,46,42,.74)' : 'rgba(255,255,255,.74)', rim: dark ? 'rgba(255,255,255,.2)' : 'rgba(255,255,255,.95)',
    chromeText: dark ? '#ffffff' : '#000000', chromeSub: dark ? 'rgba(255,255,255,.5)' : 'rgba(0,0,0,.5)',
    pill: dark ? 'rgba(14,14,8,.66)' : 'rgba(70,90,70,.42)', red: '#f0534a',
  }
}

/** Everything a message needs to find out its size. */
export interface Env { project: Project; app: Appearance; theme: Theme; str: Strings; W: number; fs: number; weight: number; key: string }
export function makeEnv(project: Project, W: number): Env {
  const app = project.appearance
  const names = (p: Participant) => [p.displayName, p.firstName, p.lastName, p.username, p.avatar, p.avatarColor, p.bubble?.top, p.bubble?.bottom].join('|')
  return {
    project, app, theme: theme(project), str: STR[app.lang], W, fs: app.fontSize, weight: app.weight,
    key: [fontVersion, W, app.fontSize, app.weight, app.theme, app.lang, app.clock, app.outTop, app.outBottom, app.incoming, app.accent, app.messageAvatars, project.owner, names(project.participants.a), names(project.participants.b)].join('~'),
  }
}
