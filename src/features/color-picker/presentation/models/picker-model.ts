import { ColorMode } from '@/core/enums/color-mode'
import Color from '@/features/color-picker/domain/entities/color'
import type Folder from '@/features/color-picker/domain/entities/folder'
import EventEmitter from 'siddsarkar-tiny-event-emitter'

type _MODEL_EVENTS = {
  foldersChange: () => void
  activeFolderChange: () => void
  colorModeChange: () => void
  pickerStatusChange: (isLoading: boolean) => void
}

export default class PickerModel extends EventEmitter<_MODEL_EVENTS> {
  private _folders: Folder[] = []
  private _activeFolderId: string = 'default'
  private _colorMode: ColorMode = ColorMode.hex

  initState(
    folders: Folder[],
    activeFolderId: string,
    colorMode: ColorMode
  ): void {
    this._folders = folders
    this._activeFolderId = activeFolderId
    this._colorMode = colorMode
    this.trigger('colorModeChange')
    this.trigger('foldersChange')
    this.trigger('activeFolderChange')
  }

  get folders(): Folder[] {
    return this._folders
  }

  set folders(folders: Folder[]) {
    this._folders = folders
    this.trigger('foldersChange')
  }

  get activeFolderId(): string {
    return this._activeFolderId
  }

  set activeFolderId(id: string) {
    this._activeFolderId = id
    this.trigger('activeFolderChange')
  }

  get activeFolder(): Folder | undefined {
    return this._folders.find(f => f.id === this._activeFolderId)
  }

  get activeColors(): Color[] {
    const folder = this.activeFolder
    if (folder === undefined) return []
    return folder.colors.map(hex => new Color(hex))
  }

  get colorMode(): ColorMode {
    return this._colorMode
  }

  set colorMode(mode: ColorMode) {
    this._colorMode = mode
    this.trigger('colorModeChange')
  }

  addColorToActiveFolder(hex: string): void {
    const folder = this.activeFolder
    if (folder === undefined) return
    folder.colors.push(hex)
    this.trigger('foldersChange')
  }

  removeColorFromActiveFolder(hex: string): void {
    const folder = this.activeFolder
    if (folder === undefined) return
    const index = folder.colors.indexOf(hex)
    if (index !== -1) {
      folder.colors.splice(index, 1)
      this.trigger('foldersChange')
    }
  }

  moveColor(colorHex: string, toFolderId: string): void {
    const fromFolder = this.activeFolder
    const toFolder = this._folders.find(f => f.id === toFolderId)
    if (fromFolder === undefined || toFolder === undefined) return

    const index = fromFolder.colors.indexOf(colorHex)
    if (index !== -1) {
      fromFolder.colors.splice(index, 1)
      toFolder.colors.push(colorHex)
      this.trigger('foldersChange')
    }
  }

  reorderColors(orderedHexes: string[]): void {
    const folder = this.activeFolder
    if (folder === undefined) return
    folder.colors = orderedHexes
    this.trigger('foldersChange')
  }

  clearActiveFolder(): void {
    const folder = this.activeFolder
    if (folder === undefined) return
    folder.colors = []
    this.trigger('foldersChange')
  }

  addFolder(folder: Folder): void {
    this._folders.push(folder)
    this.trigger('foldersChange')
  }

  renameFolder(folderId: string, name: string): void {
    const folder = this._folders.find(f => f.id === folderId)
    if (folder === undefined) return
    folder.name = name
    this.trigger('foldersChange')
  }

  deleteFolder(folderId: string): void {
    this._folders = this._folders.filter(f => f.id !== folderId)
    if (this._activeFolderId === folderId && this._folders.length > 0) {
      this._activeFolderId = this._folders[0].id
      this.trigger('activeFolderChange')
    }
    this.trigger('foldersChange')
  }

  setPickerStatus(isLoading: boolean): void {
    this.trigger('pickerStatusChange', isLoading)
  }
}
