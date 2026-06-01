import { type UserCase } from '@/core/interfaces/usercase'
import type Folder from '@/features/color-picker/domain/entities/folder'
import type ColorRepository from '@/features/color-picker/domain/repositories/color-repository'

export default class GetAllFoldersUseCase
  implements UserCase<void, Promise<Folder[]>>
{
  constructor(private readonly repository: ColorRepository) {}

  async execute(): Promise<Folder[]> {
    return await this.repository.getFolders()
  }
}
