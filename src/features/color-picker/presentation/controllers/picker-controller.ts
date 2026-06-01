import { type ColorMode } from '@/core/enums/color-mode'
import analytics from '@/core/library/analytics'
import Folder from '@/features/color-picker/domain/entities/folder'
import type GetActiveFolderIdUseCase from '@/features/color-picker/domain/usecases/get-active-folder-id-usecase'
import type GetAllFoldersUseCase from '@/features/color-picker/domain/usecases/get-all-folders-usecase'
import type GetColorModeUseCase from '@/features/color-picker/domain/usecases/get-color-mode-usecase'
import type SaveFoldersUseCase from '@/features/color-picker/domain/usecases/save-folders-usecase'
import type SetActiveFolderIdUseCase from '@/features/color-picker/domain/usecases/set-active-folder-id-usecase'
import type SetColorModeUseCase from '@/features/color-picker/domain/usecases/set-color-mode-usecase'
import type PickerModel from '@/features/color-picker/presentation/models/picker-model'
import type PickerView from '@/features/color-picker/presentation/views/sidepanel/picker-view'

export default class PickerController {
  constructor(
    private readonly model: PickerModel,
    private readonly view: PickerView,
    private readonly getAllFoldersUseCase: GetAllFoldersUseCase,
    private readonly saveFoldersUseCase: SaveFoldersUseCase,
    private readonly getColorModeUseCase: GetColorModeUseCase,
    private readonly setColorModeUseCase: SetColorModeUseCase,
    private readonly getActiveFolderIdUseCase: GetActiveFolderIdUseCase,
    private readonly setActiveFolderIdUseCase: SetActiveFolderIdUseCase
  ) {
    this.bindViewEvents()
  }

  private bindViewEvents(): void {
    this.view.on('onColorPickerClick', () => {
      this.pickColor().catch(console.error)
      analytics
        .fireEvent('color_picker_clicked', {
          color_mode: this.model.colorMode,
          folder: this.model.activeFolder?.name ?? ''
        })
        .catch(console.error)
    })

    this.view.on('onUpdateColorMode', (mode: ColorMode) => {
      this.updateColorMode(mode).catch(console.error)
      analytics
        .fireEvent('color_mode_clicked', { color_mode: mode })
        .catch(console.error)
    })

    this.view.on('onFolderSelect', (folderId: string) => {
      this.model.activeFolderId = folderId
      this.setActiveFolderIdUseCase.execute(folderId).catch(console.error)
    })

    this.view.on('onFolderCreate', (name: string) => {
      const folder = Folder.create(name)
      this.model.addFolder(folder)
      this.model.activeFolderId = folder.id
      this.persistFolders().catch(console.error)
      this.setActiveFolderIdUseCase.execute(folder.id).catch(console.error)
      analytics
        .fireEvent('folder_created', { folder_name: name })
        .catch(console.error)
    })

    this.view.on('onFolderRename', (folderId: string, name: string) => {
      this.model.renameFolder(folderId, name)
      this.persistFolders().catch(console.error)
      analytics
        .fireEvent('folder_renamed', { folder_name: name })
        .catch(console.error)
    })

    this.view.on('onFolderDelete', (folderId: string) => {
      this.model.deleteFolder(folderId)
      this.persistFolders().catch(console.error)
      this.setActiveFolderIdUseCase
        .execute(this.model.activeFolderId)
        .catch(console.error)
      analytics.fireEvent('folder_deleted', {}).catch(console.error)
    })

    this.view.on('onClearFolderColors', () => {
      this.model.clearActiveFolder()
      this.persistFolders().catch(console.error)
      analytics
        .fireEvent('clear_colors_clicked', {
          folder: this.model.activeFolder?.name ?? ''
        })
        .catch(console.error)
    })

    this.view.on('onColorDelete', (colorHex: string) => {
      this.model.removeColorFromActiveFolder(colorHex)
      this.persistFolders().catch(console.error)
    })

    this.view.on('onColorMove', (toFolderId: string, colorHex: string) => {
      this.model.moveColor(colorHex, toFolderId)
      this.persistFolders().catch(console.error)
      analytics
        .fireEvent('color_moved', {
          to_folder:
            this.model.folders.find(f => f.id === toFolderId)?.name ?? ''
        })
        .catch(console.error)
    })

    this.view.on('onColorsReorder', (orderedHexes: string[]) => {
      this.model.reorderColors(orderedHexes)
      this.persistFolders().catch(console.error)
    })
  }

  async init(): Promise<void> {
    const [folders, activeFolderId, colorMode] = await Promise.all([
      this.getAllFoldersUseCase.execute(),
      this.getActiveFolderIdUseCase.execute(),
      this.getColorModeUseCase.execute()
    ])

    const resolvedFolderId =
      folders.find(f => f.id === activeFolderId) !== undefined
        ? activeFolderId
        : (folders[0]?.id ?? 'default')

    this.model.initState(folders, resolvedFolderId, colorMode)

    analytics
      .fireEvent('picker_initialized', {
        color_mode: this.model.colorMode,
        folders_count: folders.length
      })
      .catch(console.error)
  }

  private async pickColor(): Promise<void> {
    this.model.setPickerStatus(true)
    try {
      // @ts-expect-error - EyeDropper is not yet available in the types
      // eslint-disable-next-line no-undef
      const picker = new EyeDropper()

      const pickedColor = await picker.open()
      const pickedColorCode = pickedColor.sRGBHex as string

      this.model.addColorToActiveFolder(pickedColorCode)
      await this.persistFolders()

      analytics
        .fireEvent('color_picked', {
          color: pickedColorCode,
          color_mode: this.model.colorMode,
          folder: this.model.activeFolder?.name ?? ''
        })
        .catch(console.error)
    } catch (error) {
      console.error('EyeDropper failed to open', error)
      analytics
        .fireErrorEvent(error as Error, { fatal: true })
        .catch(console.error)
    } finally {
      this.model.setPickerStatus(false)
    }
  }

  private async updateColorMode(mode: ColorMode): Promise<void> {
    this.model.colorMode = mode
    await this.setColorModeUseCase.execute(mode)
    analytics
      .fireEvent('color_mode_set', { color_mode: mode })
      .catch(console.error)
  }

  private async persistFolders(): Promise<void> {
    await this.saveFoldersUseCase.execute(this.model.folders)
  }
}
