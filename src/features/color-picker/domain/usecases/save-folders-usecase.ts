import { type UserCase } from '@/core/interfaces/usercase'
import type Folder from '@/features/color-picker/domain/entities/folder'
import type ColorRepository from '@/features/color-picker/domain/repositories/color-repository'

export default class SaveFoldersUseCase
  implements UserCase<Folder[], Promise<void>>
{
  constructor(private readonly repository: ColorRepository) {}

  async execute(params: Folder[]): Promise<void> {
    await this.repository.saveFolders(params)
  }
}
