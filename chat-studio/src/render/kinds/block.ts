import type { Message } from '../../types'
import type { Env } from '../theme'
import type { Place } from '../shapes'

/** What is known only when drawing. H is the height of the screen the gradient is spread over. */
export interface Paint { ctx: CanvasRenderingContext2D; H: number }
export interface Block { w: number; h: number; center?: boolean; draw(p: Paint, x: number, y: number): void }
/** A new type of message is one function of this shape plus a line in kinds/index.ts. */
export type Kind = (m: Message, e: Env, place: Place) => Block
