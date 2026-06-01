import { ColorMode } from '@/core/enums/color-mode'
import type ChromeDataMapper from '@/features/color-picker/data/datasources/local/chrome/chrome-data-mapper'
import type ChromeStorage from '@/features/color-picker/data/datasources/local/chrome/chrome-storage'
import type Color from '@/features/color-picker/domain/entities/color'
import type Folder from '@/features/color-picker/domain/entities/folder'
import type ColorRepository from '@/features/color-picker/domain/repositories/color-repository'

export default class ColorRepositoryImpl implements ColorRepository {
  constructor(
    private readonly storage: ChromeStorage,
    private readonly mapper: ChromeDataMapper
  ) {}

  async getColorMode(): Promise<ColorMode> {
    const mode = await this.storage.getColorMode()

    if (mode === '') {
      this.setColorMode(ColorMode.hex).catch(console.error)
      return ColorMode.hex
    }

    return this.mapper.toColorMode(mode)
  }

  async setColorMode(mode: ColorMode): Promise<void> {
    await this.storage.setColorMode(mode)
  }

  async getAllColors(): Promise<Color[]> {
    const folders = await this.storage.getFolders()
    const allColors = folders.flatMap(f => f.colors)
    return this.mapper.toColors(allColors)
  }

  async removeAllColors(): Promise<void> {
    const folders = await this.storage.getFolders()
    const cleared = folders.map(f => ({ ...f, colors: [] }))
    await this.storage.saveFolders(cleared)
  }

  async addColor(color: Color): Promise<void> {
    const folders = await this.storage.getFolders()
    const activeFolderId = await this.storage.getActiveFolderId()
    const folder = folders.find(f => f.id === activeFolderId)
    if (folder !== undefined) {
      folder.colors.push(color.hex)
      await this.storage.saveFolders(folders)
    }
  }

  async removeColor(color: Color): Promise<void> {
    const folders = await this.storage.getFolders()
    for (const folder of folders) {
      folder.colors = folder.colors.filter(c => c !== color.hex)
    }
    await this.storage.saveFolders(folders)
  }

  async getFolders(): Promise<Folder[]> {
    const data = await this.storage.getFolders()
    return this.mapper.toFolders(data)
  }

  async saveFolders(folders: Folder[]): Promise<void> {
    const data = this.mapper.toFoldersData(folders)
    await this.storage.saveFolders(data)
  }

  async getActiveFolderId(): Promise<string> {
    return await this.storage.getActiveFolderId()
  }

  async setActiveFolderId(id: string): Promise<void> {
    await this.storage.setActiveFolderId(id)
  }
}
