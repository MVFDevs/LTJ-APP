// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest'
import { confirmDialog } from './confirm'

// jsdom trae HTMLDialogElement pero sin showModal()/close()/returnValue: se simula el contrato mínimo.
beforeEach(() => {
  Object.defineProperty(HTMLDialogElement.prototype, 'showModal', {
    configurable: true,
    value(this: HTMLDialogElement) {
      this.open = true
    },
  })
  Object.defineProperty(HTMLDialogElement.prototype, 'close', {
    configurable: true,
    value(this: HTMLDialogElement) {
      this.open = false
      this.dispatchEvent(new Event('close'))
    },
  })
  Object.defineProperty(HTMLDialogElement.prototype, 'returnValue', {
    configurable: true,
    writable: true,
    value: '',
  })
  document.body.replaceChildren()
})

describe('confirmDialog', () => {
  it('resuelve true cuando se confirma y limpia el DOM', async () => {
    const result = confirmDialog({ title: '¿Anular el report #7?', confirmLabel: 'Anular' })
    const dialog = document.querySelector('dialog')
    expect(dialog).not.toBeNull()
    expect(dialog?.getAttribute('closedby')).toBe('any')
    expect(dialog?.getAttribute('aria-labelledby')).toBe(
      dialog?.querySelector('h1')?.id,
    )

    const [cancel, accept] = dialog!.querySelectorAll('button')
    expect(cancel.textContent).toBe('Cancelar')
    expect(cancel.autofocus).toBe(true)
    expect(accept.textContent).toBe('Anular')

    dialog!.returnValue = 'confirm'
    dialog!.close()

    await expect(result).resolves.toBe(true)
    expect(document.querySelector('dialog')).toBeNull()
  })

  it('resuelve false si se descarta sin elegir (Esc o clic fuera)', async () => {
    const result = confirmDialog({ title: '¿Descartar?' })
    const dialog = document.querySelector('dialog')!

    dialog.returnValue = ''
    dialog.close()

    await expect(result).resolves.toBe(false)
    expect(document.querySelector('dialog')).toBeNull()
  })
})
