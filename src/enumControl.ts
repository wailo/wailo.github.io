/**
 * Opens a custom-styled enum `<select>` when its surrounding control surface is
 * clicked. The wrapper must not be a `<label>`: in Firefox, a `<select>` inside
 * a label is activated twice on click and the native picker closes immediately.
 */
export const openEnumPicker = (event: MouseEvent) => {
  const container = event.currentTarget
  if (!(container instanceof HTMLElement)) return
  const target = event.target
  // A direct click on the select already opens the native picker. Do not
  // preventDefault here or Firefox toggles it open and shut again.
  if (target instanceof Element && target.closest('select')) return
  const select = container.querySelector('select') as HTMLSelectElement | null
  if (!select) return

  // The chevron and wrapper padding should behave like the select itself.
  event.preventDefault()
  if (typeof select.showPicker === 'function') {
    try {
      select.showPicker()
      return
    } catch {
      // Fall back to focusing the select when the browser blocks the picker.
    }
  }
  select.focus()
}
