import analytics from '@/core/library/analytics'
import ChromeDataMapper from '@/features/color-picker/data/datasources/local/chrome/chrome-data-mapper'
import ChromeStorage from '@/features/color-picker/data/datasources/local/chrome/chrome-storage'
import ColorRepositoryImpl from '@/features/color-picker/data/repositories/color-repository-impl'
import GetActiveFolderIdUseCase from '@/features/color-picker/domain/usecases/get-active-folder-id-usecase'
import GetAllFoldersUseCase from '@/features/color-picker/domain/usecases/get-all-folders-usecase'
import GetColorModeUseCase from '@/features/color-picker/domain/usecases/get-color-mode-usecase'
import SaveFoldersUseCase from '@/features/color-picker/domain/usecases/save-folders-usecase'
import SetActiveFolderIdUseCase from '@/features/color-picker/domain/usecases/set-active-folder-id-usecase'
import SetColorModeUseCase from '@/features/color-picker/domain/usecases/set-color-mode-usecase'
import PickerController from '@/features/color-picker/presentation/controllers/picker-controller'
import PickerModel from '@/features/color-picker/presentation/models/picker-model'
import PickerView from '@/features/color-picker/presentation/views/sidepanel/picker-view'
import './style.css'

// data layer
const localDataMapper = new ChromeDataMapper()
const localChromeStorage = new ChromeStorage(chrome.storage.local)
const repository = new ColorRepositoryImpl(localChromeStorage, localDataMapper)

// use cases
const getAllFoldersUseCase = new GetAllFoldersUseCase(repository)
const saveFoldersUseCase = new SaveFoldersUseCase(repository)
const getColorModeUseCase = new GetColorModeUseCase(repository)
const setColorModeUseCase = new SetColorModeUseCase(repository)
const getActiveFolderIdUseCase = new GetActiveFolderIdUseCase(repository)
const setActiveFolderIdUseCase = new SetActiveFolderIdUseCase(repository)

// presentation
const model = new PickerModel()

const view = new PickerView(model, {
  colorsContainer: document.getElementById('colors') as HTMLDivElement,
  pickerBtn: document.getElementById('picker-btn') as HTMLButtonElement,
  pickerBtnIcon: document.getElementById(
    'picker-btn-icon'
  ) as HTMLButtonElement,
  openOptionsBtn: document.getElementById('open-options') as HTMLButtonElement,
  optionsPanel: document.getElementById('options') as HTMLDivElement,
  colorModeSelect: document.getElementById('color-mode') as HTMLSelectElement,
  folderTabs: document.getElementById('folder-tabs') as HTMLButtonElement,
  addFolderBtn: document.getElementById('add-folder-btn') as HTMLButtonElement,
  folderName: document.getElementById('folder-name') as HTMLButtonElement,
  folderHeader: document.getElementById('folder-header') as HTMLButtonElement,
  renameFolderBtn: document.getElementById(
    'rename-folder-btn'
  ) as HTMLButtonElement,
  deleteFolderBtn: document.getElementById(
    'delete-folder-btn'
  ) as HTMLButtonElement,
  clearColorsBtn: document.getElementById(
    'clear-colors-btn'
  ) as HTMLButtonElement,
  contextMenu: document.getElementById('context-menu') as HTMLButtonElement,
  ctxCopy: document.getElementById('ctx-copy') as HTMLButtonElement,
  ctxMove: document.getElementById('ctx-move') as HTMLButtonElement,
  ctxFolderList: document.getElementById(
    'ctx-folder-list'
  ) as HTMLButtonElement,
  ctxDelete: document.getElementById('ctx-delete') as HTMLButtonElement
})

const controller = new PickerController(
  model,
  view,
  getAllFoldersUseCase,
  saveFoldersUseCase,
  getColorModeUseCase,
  setColorModeUseCase,
  getActiveFolderIdUseCase,
  setActiveFolderIdUseCase
)

window.addEventListener('load', () => {
  analytics
    .firePageViewEvent('Sidepanel', window.location.href)
    .catch(console.error)
})

controller.init().catch(console.error)

// export to global for debugging
;(window as any).model = model
;(window as any).view = view
;(window as any).controller = controller
