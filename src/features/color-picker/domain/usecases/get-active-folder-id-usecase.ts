import { type UserCase } from '@/core/interfaces/usercase'
import type ColorRepository from '@/features/color-picker/domain/repositories/color-repository'

export default class GetActiveFolderIdUseCase
  implements UserCase<void, Promise<string>>
{
  constructor(private readonly repository: ColorRepository) {}

  async execute(): Promise<string> {
    return await this.repository.getActiveFolderId()
  }
}
