type ConfirmOptions = {
  title: string
  confirmLabel?: string
}

let dialogCount = 0

/**
 * Confirmación con `<dialog>` nativo en vez de `window.confirm()`: no bloquea el hilo,
 * hereda el modo oscuro y el navegador se encarga de foco, Esc y foco de vuelta.
 * Devuelve `false` si se cancela con el botón, Esc o clic fuera.
 */
export function confirmDialog({ title, confirmLabel = 'Confirmar' }: ConfirmOptions) {
  return new Promise<boolean>((resolve) => {
    const id = `confirm-title-${++dialogCount}`
    const dialog = document.createElement('dialog')
    // m-auto: el preflight de Tailwind anula el `margin: auto` con que el navegador centra el modal.
    dialog.className =
      'm-auto w-[min(26rem,calc(100vw-2rem))] rounded-2xl border border-line bg-surface p-5 text-ink shadow-2xl'
    dialog.setAttribute('aria-labelledby', id)
    // closedby es mejora progresiva: sin soporte, Esc y el gesto atrás siguen cerrando.
    dialog.setAttribute('closedby', 'any')

    const heading = document.createElement('h1')
    heading.id = id
    heading.textContent = title
    heading.className = 'text-base font-medium leading-6 tracking-tight'

    const form = document.createElement('form')
    form.method = 'dialog'
    form.className = 'mt-5 flex justify-end gap-2'

    const cancel = document.createElement('button')
    cancel.value = 'cancel'
    cancel.textContent = 'Cancelar'
    cancel.autofocus = true
    cancel.className =
      'h-10 rounded-xl border border-line px-4 text-sm font-medium text-ink-secondary hover:bg-elevated'

    const accept = document.createElement('button')
    accept.value = 'confirm'
    accept.textContent = confirmLabel
    accept.className =
      'h-10 rounded-xl border border-danger/30 bg-danger-container px-4 text-sm font-medium text-danger hover:bg-danger/15'

    form.append(cancel, accept)
    dialog.append(heading, form)
    document.body.append(dialog)

    dialog.addEventListener('close', () => {
      const confirmed = dialog.returnValue === 'confirm'
      dialog.remove()
      resolve(confirmed)
    })

    dialog.showModal()
  })
}
