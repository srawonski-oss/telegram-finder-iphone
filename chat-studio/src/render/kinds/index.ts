import type { MessageKind } from '../../types'
import type { Kind } from './block'
import { call } from './call'
import { gift } from './gift'
import { media } from './media'
import { date, system } from './service'
import { text } from './text'

export const KINDS: Record<MessageKind, Kind> = { text, photo: media, video: media, gift, call, system, date }
