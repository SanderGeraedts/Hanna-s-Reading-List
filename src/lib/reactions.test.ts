import { describe, expect, it } from 'vitest'
import { reactionsOf, toggleReaction, topReaction } from './reactions'

describe('reaction stickers (Hanna, 29 November)', () => {
  it('adds and removes stickers, several per book, and leaves the field out when none are left', () => {
    let b: { reactions?: string[] } = {}
    b = { ...b, ...toggleReaction(b, 'cosy') }
    b = { ...b, ...toggleReaction(b, 'cried') }
    expect(b.reactions).toEqual(['cried', 'cosy'])
    b = { ...b, ...toggleReaction(b, 'cosy') }
    expect(b.reactions).toEqual(['cried'])
    expect(toggleReaction(b, 'cried')).toEqual({ reactions: undefined })
  })
  it('ignores stickers it does not know', () => {
    expect(reactionsOf({ reactions: ['nope', 'twist'] })).toEqual(['twist'])
  })
  it('finds the year’s most-used sticker, ties to the set’s order', () => {
    expect(topReaction([{}, { reactions: [] }])).toBeUndefined()
    const top = topReaction([{ reactions: ['cosy', 'cried'] }, { reactions: ['cosy'] }, { reactions: ['cried'] }, { reactions: ['twist'] }])
    expect(top).toMatchObject({ count: 2, reaction: { id: 'cried', emoji: '😭' } })
  })
})
