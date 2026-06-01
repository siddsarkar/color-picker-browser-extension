import { ColorMode } from '@/core/enums/color-mode'
import analytics from '@/core/library/analytics'
import type Color from '@/features/color-picker/domain/entities/color'
import type PickerModel from '@/features/color-picker/presentation/models/picker-model'
import {
  showConfirmDialog,
  showInputDialog
} from '@/features/color-picker/presentation/views/sidepanel/dialog'
import EventEmitter from 'siddsarkar-tiny-event-emitter'

type _VIEW_EVENTS = {
  onColorPickerClick: () => void
  onUpdateColorMode: (mode: ColorMode) => void
  onFolderSelect: (folderId: string) => void
  onFolderCreate: (name: string) => void
  onFolderRename: (folderId: string, name: string) => void
  onFolderDelete: (folderId: string) => void
  onClearFolderColors: () => void
  onColorDelete: (colorHex: string) => void
  onColorMove: (toFolderId: string, colorHex: string) => void
  onColorsReorder: (orderedHexes: string[]) => void
}

type ViewElements = {
  colorsContainer: HTMLElement
  pickerBtn: HTMLButtonElement
  pickerBtnIcon: HTMLElement
  openOptionsBtn: HTMLButtonElement
  optionsPanel: HTMLDivElement
  colorModeSelect: HTMLSelectElement
  folderTabs: HTMLElement
  addFolderBtn: HTMLButtonElement
  folderName: HTMLElement
  folderHeader: HTMLElement
  renameFolderBtn: HTMLButtonElement
  deleteFolderBtn: HTMLButtonElement
  clearColorsBtn: HTMLButtonElement
  contextMenu: HTMLElement
  ctxCopy: HTMLButtonElement
  ctxMove: HTMLButtonElement
  ctxFolderList: HTMLElement
  ctxDelete: HTMLButtonElement
}

export default class PickerView extends EventEmitter<_VIEW_EVENTS> {
  private dragSourceIndex: number = -1
  private contextColorHex: string = ''

  constructor(
    private readonly model: PickerModel,
    private readonly el: ViewElements
  ) {
    super()
    this.init()
  }

  private init(): void {
    this.populateColorModeSelect()
    this.bindEvents()
    this.bindModelEvents()
  }

  private populateColorModeSelect(): void {
    this.el.colorModeSelect.innerHTML = ''
    Object.values(ColorMode).forEach(mode => {
      const option = document.createElement('option')
      option.value = mode
      option.textContent = mode.toUpperCase()
      this.el.colorModeSelect.appendChild(option)
    })
  }

  private bindEvents(): void {
    this.el.pickerBtn.addEventListener('click', () => {
      this.trigger('onColorPickerClick')
    })

    this.el.openOptionsBtn.addEventListener('click', () => {
      this.el.optionsPanel.classList.toggle('hidden')
      this.el.openOptionsBtn.classList.toggle('selected')
    })

    this.el.colorModeSelect.addEventListener('change', () => {
      this.trigger(
        'onUpdateColorMode',
        this.el.colorModeSelect.value as ColorMode
      )
    })

    this.el.addFolderBtn.addEventListener('click', () => {
      this.promptCreateFolder()
    })

    this.el.renameFolderBtn.addEventListener('click', () => {
      this.promptRenameFolder()
    })

    this.el.deleteFolderBtn.addEventListener('click', () => {
      this.promptDeleteFolder()
    })

    this.el.clearColorsBtn.addEventListener('click', () => {
      this.trigger('onClearFolderColors')
    })

    // Context menu actions
    this.el.ctxCopy.addEventListener('click', () => {
      this.copyColorToClipboard(this.contextColorHex)
      this.hideContextMenu()
    })

    this.el.ctxMove.addEventListener('click', () => {
      this.el.ctxFolderList.classList.toggle('hidden')
    })

    this.el.ctxDelete.addEventListener('click', () => {
      this.trigger('onColorDelete', this.contextColorHex)
      this.hideContextMenu()
    })

    document.addEventListener('click', e => {
      if (!this.el.contextMenu.contains(e.target as Node)) {
        this.hideContextMenu()
      }
    })

    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') {
        this.hideContextMenu()
      }
    })
  }

  private bindModelEvents(): void {
    this.model.on('foldersChange', () => {
      this.renderFolderTabs()
      this.renderColors()
      this.renderFolderHeader()
    })

    this.model.on('activeFolderChange', () => {
      this.renderFolderTabs()
      this.renderColors()
      this.renderFolderHeader()
    })

    this.model.on('colorModeChange', () => {
      this.el.colorModeSelect.value = this.model.colorMode
      this.renderColors()
    })

    this.model.on('pickerStatusChange', (isLoading: boolean) => {
      this.togglePickerLoading(isLoading)
    })
  }

  // -- Rendering --

  renderFolderTabs(): void {
    this.el.folderTabs.innerHTML = ''

    this.model.folders.forEach(folder => {
      const tab = document.createElement('button')
      tab.className = 'folder-tab'
      if (folder.id === this.model.activeFolderId) {
        tab.classList.add('active')
      }

      const nameSpan = document.createElement('span')
      nameSpan.textContent = folder.name

      const countBadge = document.createElement('span')
      countBadge.className = 'folder-tab-count'
      countBadge.textContent = String(folder.colors.length)

      tab.appendChild(nameSpan)
      tab.appendChild(countBadge)

      tab.addEventListener('click', () => {
        this.trigger('onFolderSelect', folder.id)
      })

      // Drop target for moving colors between folders
      tab.addEventListener('dragover', e => {
        e.preventDefault()
        if (folder.id !== this.model.activeFolderId) {
          tab.classList.add('drag-over')
        }
      })

      tab.addEventListener('dragleave', () => {
        tab.classList.remove('drag-over')
      })

      tab.addEventListener('drop', e => {
        e.preventDefault()
        tab.classList.remove('drag-over')
        const colorHex = e.dataTransfer?.getData('text/plain')
        if (
          colorHex !== undefined &&
          colorHex !== '' &&
          folder.id !== this.model.activeFolderId
        ) {
          this.trigger('onColorMove', folder.id, colorHex)
        }
      })

      this.el.folderTabs.appendChild(tab)
    })
  }

  renderFolderHeader(): void {
    const folder = this.model.activeFolder
    if (folder === undefined) return

    this.el.folderName.textContent = folder.name

    const isDefault = folder.id === 'default'
    this.el.deleteFolderBtn.style.display = isDefault ? 'none' : ''
  }

  renderColors(): void {
    this.el.colorsContainer.innerHTML = ''

    const colors = this.model.activeColors

    if (colors.length === 0) {
      this.el.colorsContainer.appendChild(this.createEmptyState())
      return
    }

    const grid = document.createElement('div')
    grid.className = 'colors-grid'

    colors.forEach((color, index) => {
      grid.appendChild(this.createColorCard(color, index))
    })

    this.el.colorsContainer.appendChild(grid)
  }

  private createEmptyState(): HTMLElement {
    const wrapper = document.createElement('div')
    wrapper.className = 'empty-state'

    const icon = document.createElement('div')
    icon.className = 'empty-state-icon'
    icon.innerHTML = '<i class="fa-solid fa-palette"></i>'

    const text = document.createElement('p')
    text.className = 'empty-state-text'
    text.textContent = 'No colors yet.\nPick one to get started!'

    wrapper.appendChild(icon)
    wrapper.appendChild(text)
    return wrapper
  }

  private createColorCard(color: Color, index: number): HTMLElement {
    const colorCode = this.getColorString(color, this.model.colorMode)

    const card = document.createElement('div')
    card.className = 'color-card'
    card.style.backgroundColor = color.hex
    card.draggable = true
    card.dataset.index = String(index)
    card.dataset.hex = color.hex

    // Actions overlay
    const actions = document.createElement('div')
    actions.className = 'color-card-actions'

    const copyBtn = document.createElement('button')
    copyBtn.className = 'color-card-action'
    copyBtn.style.color = color.isDark
      ? 'rgba(255,255,255,0.8)'
      : 'rgba(0,0,0,0.5)'
    copyBtn.style.backgroundColor = color.isDark
      ? 'rgba(255,255,255,0.15)'
      : 'rgba(0,0,0,0.08)'
    copyBtn.innerHTML = '<i class="fa-solid fa-copy"></i>'
    copyBtn.title = 'Copy'
    copyBtn.addEventListener('click', e => {
      e.stopPropagation()
      this.copyColorToClipboard(colorCode)
      this.showCopyFeedback(copyBtn, color.isDark)
    })

    const moreBtn = document.createElement('button')
    moreBtn.className = 'color-card-action'
    moreBtn.style.color = color.isDark
      ? 'rgba(255,255,255,0.8)'
      : 'rgba(0,0,0,0.5)'
    moreBtn.style.backgroundColor = color.isDark
      ? 'rgba(255,255,255,0.15)'
      : 'rgba(0,0,0,0.08)'
    moreBtn.innerHTML = '<i class="fa-solid fa-ellipsis-vertical"></i>'
    moreBtn.title = 'More'
    moreBtn.addEventListener('click', e => {
      e.stopPropagation()
      this.showContextMenu(e.clientX, e.clientY, color.hex)
    })

    actions.appendChild(copyBtn)
    actions.appendChild(moreBtn)

    // Label
    const label = document.createElement('div')
    label.className = 'color-card-label'
    label.style.color = color.isDark ? '#ffffff' : '#1e293b'
    label.style.backgroundColor = color.isDark
      ? 'rgba(0,0,0,0.25)'
      : 'rgba(255,255,255,0.4)'
    label.textContent = colorCode

    card.appendChild(actions)
    card.appendChild(label)

    // Click to copy
    card.addEventListener('click', () => {
      this.copyColorToClipboard(colorCode)
      this.showCopyFeedback(copyBtn, color.isDark)
    })

    // Right-click context menu
    card.addEventListener('contextmenu', e => {
      e.preventDefault()
      this.showContextMenu(e.clientX, e.clientY, color.hex)
    })

    // Drag and drop for reordering
    card.addEventListener('dragstart', e => {
      this.dragSourceIndex = index
      card.classList.add('dragging')
      e.dataTransfer?.setData('text/plain', color.hex)
      if (e.dataTransfer !== null) {
        e.dataTransfer.effectAllowed = 'move'
      }
    })

    card.addEventListener('dragover', e => {
      e.preventDefault()
      const draggingEl = this.el.colorsContainer.querySelector('.dragging')
      if (draggingEl !== null && draggingEl !== card) {
        card.classList.add('drag-target')
      }
    })

    card.addEventListener('dragleave', () => {
      card.classList.remove('drag-target')
    })

    card.addEventListener('drop', e => {
      e.preventDefault()
      card.classList.remove('drag-target')
      const targetIndex = index

      if (this.dragSourceIndex !== -1 && this.dragSourceIndex !== targetIndex) {
        const folder = this.model.activeFolder
        if (folder === undefined) return

        const colors = [...folder.colors]
        const [moved] = colors.splice(this.dragSourceIndex, 1)
        colors.splice(targetIndex, 0, moved)
        this.trigger('onColorsReorder', colors)
      }
    })

    card.addEventListener('dragend', () => {
      card.classList.remove('dragging')
      this.dragSourceIndex = -1
      this.el.colorsContainer.querySelectorAll('.drag-target').forEach(el => {
        el.classList.remove('drag-target')
      })
    })

    return card
  }

  // -- Context Menu --

  private showContextMenu(x: number, y: number, colorHex: string): void {
    this.contextColorHex = colorHex
    this.el.contextMenu.classList.remove('hidden')
    this.el.ctxFolderList.classList.add('hidden')

    // Build folder list for "Move to"
    this.el.ctxFolderList.innerHTML = ''
    const otherFolders = this.model.folders.filter(
      f => f.id !== this.model.activeFolderId
    )

    if (otherFolders.length === 0) {
      this.el.ctxMove.style.display = 'none'
    } else {
      this.el.ctxMove.style.display = ''
      otherFolders.forEach(folder => {
        const item = document.createElement('button')
        item.className = 'ctx-folder-item'
        item.innerHTML = `<i class="fa-solid fa-folder text-xs text-gray-400"></i> ${folder.name}`
        item.addEventListener('click', () => {
          this.trigger('onColorMove', folder.id, colorHex)
          this.hideContextMenu()
        })
        this.el.ctxFolderList.appendChild(item)
      })
    }

    // Position menu, prevent overflow
    const menuWidth = 180
    const menuHeight = 200
    const finalX = x + menuWidth > window.innerWidth ? x - menuWidth : x
    const finalY = y + menuHeight > window.innerHeight ? y - menuHeight : y

    this.el.contextMenu.style.left = `${Math.max(0, finalX)}px`
    this.el.contextMenu.style.top = `${Math.max(0, finalY)}px`
  }

  private hideContextMenu(): void {
    this.el.contextMenu.classList.add('hidden')
    this.el.ctxFolderList.classList.add('hidden')
  }

  // -- Dialogs --

  private promptCreateFolder(): void {
    showInputDialog({
      title: 'New folder',
      inputLabel: 'Folder name',
      inputPlaceholder: 'e.g. Brand Colors',
      confirmText: 'Create'
    })
      .then(name => {
        if (name !== null) {
          this.trigger('onFolderCreate', name)
        }
      })
      .catch(console.error)
  }

  private promptRenameFolder(): void {
    const folder = this.model.activeFolder
    if (folder === undefined) return

    showInputDialog({
      title: 'Rename folder',
      inputLabel: 'Folder name',
      inputValue: folder.name,
      confirmText: 'Rename'
    })
      .then(name => {
        if (name !== null) {
          this.trigger('onFolderRename', folder.id, name)
        }
      })
      .catch(console.error)
  }

  private promptDeleteFolder(): void {
    const folder = this.model.activeFolder
    if (folder === undefined || folder.id === 'default') return

    showConfirmDialog({
      title: 'Delete folder',
      message: `"${folder.name}" and all its ${folder.colors.length} color${folder.colors.length !== 1 ? 's' : ''} will be permanently removed.`,
      confirmText: 'Delete',
      danger: true
    })
      .then(confirmed => {
        if (confirmed) {
          this.trigger('onFolderDelete', folder.id)
        }
      })
      .catch(console.error)
  }

  // -- Helpers --

  private copyColorToClipboard(colorStr: string): void {
    navigator.clipboard.writeText(colorStr).catch(err => {
      console.error('Could not copy text: ', err)
    })

    analytics
      .fireEvent('color_copied', {
        color_mode: this.model.colorMode,
        color_code: colorStr
      })
      .catch(console.error)
  }

  private showCopyFeedback(btn: HTMLElement, isDark: boolean): void {
    const icon = btn.querySelector('i')
    if (icon === null) return

    icon.classList.remove('fa-copy')
    icon.classList.add('fa-check')
    btn.style.backgroundColor = isDark
      ? 'rgba(74,222,128,0.3)'
      : 'rgba(34,197,94,0.2)'

    setTimeout(() => {
      icon.classList.add('fa-copy')
      icon.classList.remove('fa-check')
      btn.style.backgroundColor = isDark
        ? 'rgba(255,255,255,0.15)'
        : 'rgba(0,0,0,0.08)'
    }, 800)
  }

  private togglePickerLoading(isLoading: boolean): void {
    if (isLoading) {
      this.el.pickerBtnIcon.classList.remove('fa-eye-dropper')
      this.el.pickerBtnIcon.classList.add('fa-spinner', 'fa-spin')
    } else {
      this.el.pickerBtnIcon.classList.remove('fa-spinner', 'fa-spin')
      this.el.pickerBtnIcon.classList.add('fa-eye-dropper')
    }
  }

  private getColorString(color: Color, mode: ColorMode): string {
    switch (mode) {
      case ColorMode.hex:
        return color.hex
      case ColorMode.rgb:
        return color.rgb
      case ColorMode.hsl:
        return color.hsl
      case ColorMode.flutter:
        return color.flutterColor
      case ColorMode.hsb:
        return color.hsb
    }
  }
}
