type DialogOptions = {
  title: string
  message?: string
  inputLabel?: string
  inputValue?: string
  inputPlaceholder?: string
  confirmText?: string
  cancelText?: string
  danger?: boolean
}

type InputDialogOptions = {
  inputLabel: string
} & DialogOptions

export async function showInputDialog(
  options: InputDialogOptions
): Promise<string | null> {
  return await new Promise(resolve => {
    const { overlay, cleanup } = createOverlay()

    const card = el('div', 'dialog-card')

    const title = el('h3', 'dialog-title')
    title.textContent = options.title

    const label = el('label', 'dialog-label')
    label.textContent = options.inputLabel

    const input = document.createElement('input')
    input.type = 'text'
    input.className = 'dialog-input'
    input.value = options.inputValue ?? ''
    input.placeholder = options.inputPlaceholder ?? ''

    const actions = el('div', 'dialog-actions')

    const cancelBtn = el('button', 'dialog-btn dialog-btn-cancel')
    cancelBtn.textContent = options.cancelText ?? 'Cancel'

    const confirmBtn = el('button', 'dialog-btn dialog-btn-confirm')
    confirmBtn.textContent = options.confirmText ?? 'Create'

    actions.appendChild(cancelBtn)
    actions.appendChild(confirmBtn)

    card.appendChild(title)
    card.appendChild(label)
    card.appendChild(input)
    card.appendChild(actions)
    overlay.appendChild(card)

    const finish = (value: string | null): void => {
      cleanup()
      resolve(value)
    }

    cancelBtn.addEventListener('click', () => {
      finish(null)
    })
    overlay.addEventListener('click', e => {
      if (e.target === overlay) finish(null)
    })

    confirmBtn.addEventListener('click', () => {
      const val = input.value.trim()
      finish(val !== '' ? val : null)
    })

    input.addEventListener('keydown', e => {
      if (e.key === 'Enter') {
        e.preventDefault()
        const val = input.value.trim()
        finish(val !== '' ? val : null)
      }
      if (e.key === 'Escape') {
        finish(null)
      }
    })

    requestAnimationFrame(() => {
      overlay.classList.add('dialog-visible')
      input.focus()
      input.select()
    })
  })
}

export async function showConfirmDialog(
  options: DialogOptions
): Promise<boolean> {
  return await new Promise(resolve => {
    const { overlay, cleanup } = createOverlay()

    const card = el('div', 'dialog-card')

    const title = el('h3', 'dialog-title')
    title.textContent = options.title

    if (options.message !== undefined) {
      const msg = el('p', 'dialog-message')
      msg.textContent = options.message
      card.appendChild(title)
      card.appendChild(msg)
    } else {
      card.appendChild(title)
    }

    const actions = el('div', 'dialog-actions')

    const cancelBtn = el('button', 'dialog-btn dialog-btn-cancel')
    cancelBtn.textContent = options.cancelText ?? 'Cancel'

    const confirmCls =
      options.danger === true
        ? 'dialog-btn dialog-btn-danger'
        : 'dialog-btn dialog-btn-confirm'
    const confirmBtn = el('button', confirmCls)
    confirmBtn.textContent = options.confirmText ?? 'Confirm'

    actions.appendChild(cancelBtn)
    actions.appendChild(confirmBtn)
    card.appendChild(actions)
    overlay.appendChild(card)

    const finish = (value: boolean): void => {
      cleanup()
      resolve(value)
    }

    cancelBtn.addEventListener('click', () => {
      finish(false)
    })
    overlay.addEventListener('click', e => {
      if (e.target === overlay) finish(false)
    })
    confirmBtn.addEventListener('click', () => {
      finish(true)
    })

    document.addEventListener('keydown', function handler(e) {
      if (e.key === 'Escape') {
        document.removeEventListener('keydown', handler)
        finish(false)
      }
    })

    requestAnimationFrame(() => {
      overlay.classList.add('dialog-visible')
      confirmBtn.focus()
    })
  })
}

function createOverlay(): { overlay: HTMLElement; cleanup: () => void } {
  const overlay = el('div', 'dialog-overlay')

  document.body.appendChild(overlay)

  const cleanup = (): void => {
    overlay.classList.remove('dialog-visible')
    overlay.addEventListener(
      'transitionend',
      () => {
        overlay.remove()
      },
      { once: true }
    )
    // Fallback if transition doesn't fire
    setTimeout(() => {
      overlay.remove()
    }, 300)
  }

  return { overlay, cleanup }
}

function el(tag: string, className: string): HTMLElement {
  const element = document.createElement(tag)
  element.className = className
  return element
}
