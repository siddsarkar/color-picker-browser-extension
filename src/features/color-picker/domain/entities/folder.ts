export type FolderData = {
  id: string
  name: string
  colors: string[]
}

export default class Folder {
  constructor(
    public readonly id: string,
    public name: string,
    public colors: string[]
  ) {}

  static createDefault(): Folder {
    return new Folder('default', 'My Colors', [])
  }

  static create(name: string): Folder {
    const id =
      Date.now().toString(36) + Math.random().toString(36).substring(2, 8)
    return new Folder(id, name, [])
  }

  toData(): FolderData {
    return {
      id: this.id,
      name: this.name,
      colors: [...this.colors]
    }
  }

  static fromData(data: FolderData): Folder {
    return new Folder(data.id, data.name, [...data.colors])
  }
}
