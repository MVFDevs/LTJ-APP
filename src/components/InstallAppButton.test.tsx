// @vitest-environment jsdom
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { InstallAppButton } from './InstallAppButton'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

type InstallPromptEvent = Event & {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

const installSpy = vi.fn(async () => {})

function installPromptEvent(outcome: 'accepted' | 'dismissed') {
  const event = new Event('beforeinstallprompt') as InstallPromptEvent
  event.prompt = vi.fn(async () => {})
  event.userChoice = Promise.resolve({ outcome })
  return event
}

let container: HTMLDivElement
let root: Root

beforeEach(() => {
  container = document.createElement('div')
  document.body.append(container)
  root = createRoot(container)
})

afterEach(async () => {
  await act(async () => root.unmount())
  container.remove()
  Reflect.deleteProperty(Navigator.prototype, 'install')
  installSpy.mockClear()
})

function enableWebInstall() {
  Object.defineProperty(Navigator.prototype, 'install', {
    configurable: true,
    value: installSpy,
  })
}

describe('InstallAppButton', () => {
  it('no renderiza nada si el navegador no puede instalar', async () => {
    await act(async () => root.render(<InstallAppButton />))

    expect(container.querySelector('button')).toBeNull()
  })

  it('aparece con beforeinstallprompt y reporta la cancelación', async () => {
    await act(async () => root.render(<InstallAppButton />))
    expect(container.querySelector('button')).toBeNull()

    await act(async () => {
      window.dispatchEvent(installPromptEvent('dismissed'))
    })

    const button = container.querySelector('button')
    expect(button?.textContent).toContain('Instalar app')

    await act(async () => button!.click())

    expect(container.textContent).toContain('Instalación cancelada.')
    expect(container.querySelector('button')).not.toBeNull()
  })

  it('usa navigator.install() y oculta el botón al instalar', async () => {
    enableWebInstall()
    await act(async () => root.render(<InstallAppButton />))

    const button = container.querySelector('button')
    expect(button).not.toBeNull()

    await act(async () => button!.click())

    expect(installSpy).toHaveBeenCalledOnce()
    expect(container.querySelector('button')).toBeNull()
    expect(container.querySelector('[role="status"]')?.textContent).toBe('App instalada.')
  })
})
