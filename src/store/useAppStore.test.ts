import { beforeEach, describe, expect, it } from 'vitest'
import { useAppStore } from './useAppStore'

describe('reader page navigation boundaries', () => {
  beforeEach(() => {
    useAppStore.getState().clearDocument()
    useAppStore.getState().setPDFDocument({
      numPages: 10,
      metadata: {},
      outline: [],
      fileName: 'test.pdf',
    })
    useAppStore.getState().setViewMode('double')
  })

  it('clamps direct navigation to the valid page range', () => {
    useAppStore.getState().goToPage(99)
    expect(useAppStore.getState().flipBook.currentPage).toBe(10)
    useAppStore.getState().goToPage(-1)
    expect(useAppStore.getState().flipBook.currentPage).toBe(1)
  })

  it('does not advance beyond the first or last page', () => {
    useAppStore.getState().prevPage()
    expect(useAppStore.getState().flipBook.currentPage).toBe(1)
    useAppStore.getState().lastPage()
    useAppStore.getState().nextPage()
    expect(useAppStore.getState().flipBook.currentPage).toBe(10)
  })

  it('advances by a spread in double mode and by one page in single mode', () => {
    useAppStore.getState().nextPage()
    expect(useAppStore.getState().flipBook.currentPage).toBe(3)
    useAppStore.getState().setViewMode('single')
    useAppStore.getState().nextPage()
    expect(useAppStore.getState().flipBook.currentPage).toBe(4)
    useAppStore.getState().prevPage()
    expect(useAppStore.getState().flipBook.currentPage).toBe(3)
  })
})
