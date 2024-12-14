import { ColorMode } from '@/core/enums/color-mode'
import type Color from '@/features/color-picker/domain/entities/color'
import EventEmitter from 'siddsarkar-tiny-event-emitter'

// Declare Model Events
type _MODEL_EVENTS = {
  colorsChange: () => void
  colorModeChange: () => void
  pickerStatusChange: (isLoading: boolean) => void
}

// Model Class
export default class PickerModel extends EventEmitter<_MODEL_EVENTS> {
  private _colors: Color[]
  private _colorMode: ColorMode

  constructor(colors: Color[] = [], colorMode: ColorMode = ColorMode.hex) {
    super()

    this._colors = colors
    this._colorMode = colorMode
  }

  get colors(): Color[] {
    return this._colors
  }

  set colors(colors: Color[]) {
    this._colors = colors
    this.trigger('colorsChange')
  }

  get colorMode(): ColorMode {
    return this._colorMode
  }

  set colorMode(mode: ColorMode) {
    this._colorMode = mode
    this.trigger('colorModeChange')
  }

  addColor(color: Color): void {
    this._colors.push(color)
    this.trigger('colorsChange')
  }

  setPickerStatus(isLoading: boolean): void {
    this.trigger('pickerStatusChange', isLoading)
  }
}
