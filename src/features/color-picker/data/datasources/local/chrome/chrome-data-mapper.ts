import { type ColorMode } from '@/core/enums/color-mode'
import Color from '@/features/color-picker/domain/entities/color'
import Folder, {
  type FolderData
} from '@/features/color-picker/domain/entities/folder'

export default class ChromeDataMapper {
  toColor(color: string): Color {
    return new Color(color)
  }

  toColors(colors: string[]): Color[] {
    return colors.map(c => this.toColor(c))
  }

  toColorMode(mode: string): ColorMode {
    return mode as ColorMode
  }

  toFolder(data: FolderData): Folder {
    return Folder.fromData(data)
  }

  toFolders(data: FolderData[]): Folder[] {
    return data.map(d => this.toFolder(d))
  }

  toFolderData(folder: Folder): FolderData {
    return folder.toData()
  }

  toFoldersData(folders: Folder[]): FolderData[] {
    return folders.map(f => this.toFolderData(f))
  }
}
