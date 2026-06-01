import { type ColorMode } from '@/core/enums/color-mode'
import type Color from '@/features/color-picker/domain/entities/color'
import type Folder from '@/features/color-picker/domain/entities/folder'

export default abstract class ColorRepository {
  getAllColors(): Promise<Color[]>
  removeAllColors(): Promise<void>
  addColor(color: Color): Promise<void>
  removeColor(color: Color): Promise<void>
  getColorMode(): Promise<ColorMode>
  setColorMode(mode: ColorMode): Promise<void>
  getFolders(): Promise<Folder[]>
  saveFolders(folders: Folder[]): Promise<void>
  getActiveFolderId(): Promise<string>
  setActiveFolderId(id: string): Promise<void>
}
