export type Side = 'a' | 'b'
export type Lang = 'ru' | 'uk' | 'en'
export type ReadState = 'none' | 'sending' | 'sent' | 'read'
export type MessageKind = 'text' | 'photo' | 'video' | 'gift' | 'call' | 'system' | 'date'
export type StatusMode = 'online' | 'recently' | 'lastSeen' | 'typing' | 'custom'

export interface Participant {
  id: Side
  firstName: string
  lastName: string
  /** Name in the chat header; empty means first + last name. */
  displayName: string
  username: string
  avatar: string | null
  avatarColor: string
  status: StatusMode
  /** Time of the last visit or custom status text. */
  statusText: string
  /** Own bubble colours; null means the colours of the theme. */
  bubble: { top: string; bottom: string } | null
}

/** Part of the source picture that is shown, 0..1. */
export interface Crop { x: number; y: number; w: number; h: number }

export interface MediaItem {
  id: string
  asset: string
  w: number
  h: number
  crop: Crop
  video?: { asset: string; duration: number; at: number }
}

export interface Gift {
  slug: string
  number: string
  title: string
  model: string
  backdrop: string
  symbol: string
  image: string | null
  /** The picture has a transparent background and is drawn right on the backdrop. */
  cutout: boolean
  center: string
  edge: string
  pattern: string
  /** SVG path of the symbol in a 512×512 box. */
  symbolPath: string
  extra: { id: string; label: string; value: string }[]
  /** Replaces the line above the card; empty means the standard one. */
  caption: string
}

export interface Call { video: boolean; missed: boolean; duration: string }
export interface Reaction { emoji: string; by: Side[] }

export interface Message {
  id: string
  kind: MessageKind
  from: Side
  /** YYYY-MM-DD */
  date: string
  /** HH:MM, always 24h; the format is chosen when drawing. */
  time: string
  showTime: boolean
  read: ReadState
  text: string
  media: MediaItem[]
  /** Percent of the largest size a picture may take. */
  mediaSize: number
  gift: Gift | null
  call: Call
  reactions: Reaction[]
}

export type Wallpaper =
  | { type: 'preset'; id: string; pattern: boolean }
  | { type: 'asset'; asset: string; dim: number; blur: number }

export interface Appearance {
  theme: 'dark' | 'light'
  lang: Lang
  clock: '24' | '12'
  outTop: string | null
  outBottom: string | null
  incoming: string | null
  accent: string | null
  wallpaper: Wallpaper
  /** Percent. */
  zoom: number
  fontSize: number
  weight: 400 | 500 | 600
  showDates: boolean
  /** The day that is shown as “Today”. */
  today: string
  messageAvatars: boolean
  header: {
    show: boolean
    avatar: boolean
    status: boolean
    unread: string
    statusBar: boolean
    time: string
    network: string
    signal: number
    battery: number
  }
  composer: { show: boolean; placeholder: string }
  device: { w: number; h: number }
}

export interface Project {
  version: 1
  id: string
  name: string
  createdAt: number
  updatedAt: number
  /** Whose phone it is: messages of this side are on the right. */
  owner: Side
  participants: Record<Side, Participant>
  messages: Message[]
  appearance: Appearance
}

export interface Asset { id: string; blob: Blob; name: string }
