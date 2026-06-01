import { type FolderData } from '@/features/color-picker/domain/entities/folder'

export default class ChromeStorage {
  constructor(private readonly storage: chrome.storage.StorageArea) {}

  private readonly foldersStorageKey = 'folders'
  private readonly activeFolderIdKey = 'activeFolderId'
  private readonly colorModeStorageKey = 'colorMode'
  private readonly legacyColorsKey = 'colors'

  async getFolders(): Promise<FolderData[]> {
    try {
      const result = await this.storage.get({
        [this.foldersStorageKey]: null,
        [this.legacyColorsKey]: null
      })

      if (result[this.foldersStorageKey] !== null) {
        return result[this.foldersStorageKey] as FolderData[]
      }

      // Migrate from legacy flat color array
      if (result[this.legacyColorsKey] !== null) {
        const legacyColors = result[this.legacyColorsKey] as string[]
        const defaultFolder: FolderData = {
          id: 'default',
          name: 'My Colors',
          colors: legacyColors
        }
        await this.saveFolders([defaultFolder])
        await this.storage.remove(this.legacyColorsKey)
        return [defaultFolder]
      }

      const defaultFolder: FolderData = {
        id: 'default',
        name: 'My Colors',
        colors: []
      }
      await this.saveFolders([defaultFolder])
      return [defaultFolder]
    } catch (error) {
      console.error('Error getting folders from storage', error)
      return [{ id: 'default', name: 'My Colors', colors: [] }]
    }
  }

  async saveFolders(folders: FolderData[]): Promise<void> {
    try {
      await this.storage.set({ [this.foldersStorageKey]: folders })
    } catch (error) {
      console.error('Error saving folders to storage', error)
    }
  }

  async getActiveFolderId(): Promise<string> {
    try {
      const result = await this.storage.get({
        [this.activeFolderIdKey]: 'default'
      })
      return result[this.activeFolderIdKey] as string
    } catch (error) {
      console.error('Error getting active folder id', error)
      return 'default'
    }
  }

  async setActiveFolderId(id: string): Promise<void> {
    try {
      await this.storage.set({ [this.activeFolderIdKey]: id })
    } catch (error) {
      console.error('Error setting active folder id', error)
    }
  }

  async getColorMode(): Promise<string> {
    let mode: string = ''

    try {
      const result = await this.storage.get({
        [this.colorModeStorageKey]: ''
      })

      mode = result[this.colorModeStorageKey]
    } catch (error) {
      console.error('Error getting color mode from storage', error)
    }

    return mode
  }

  async setColorMode(mode: string): Promise<void> {
    try {
      await this.storage.set({ [this.colorModeStorageKey]: mode })
    } catch (error) {
      console.error('Error setting color mode to storage', error)
    }
  }
}
