import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { getRouter } from '#/router'
import { PageError } from './PageError'

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

it('a page that fails says so plainly, and Try again reloads (T-0292)', () => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
  const reload = vi.fn()
  render(<PageError error={new Error('Failed to fetch dynamically imported module')} reload={reload} />)
  const card = screen.getByRole('alert')
  expect(card.textContent).toContain('This page didn’t open')
  expect(card.textContent).not.toContain('dynamically')
  fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
  expect(reload).toHaveBeenCalledOnce()
  // and a way out when it keeps failing, before the main button (review of T-0292)
  expect(screen.getByRole('link', { name: 'To the dashboard' }).getAttribute('href')).toBe('/?view=dashboard')
})

it('the app shows it for every route, not the framework’s own screen', () => {
  expect(getRouter().options.defaultErrorComponent).toBe(PageError)
})
