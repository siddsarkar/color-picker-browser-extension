import { type UserCase } from '@/core/interfaces/usercase'
import type ColorRepository from '@/features/color-picker/domain/repositories/color-repository'

export default class SetActiveFolderIdUseCase
  implements UserCase<string, Promise<void>>
{
  constructor(private readonly repository: ColorRepository) {}

  async execute(params: string): Promise<void> {
    await this.repository.setActiveFolderId(params)
  }
}
