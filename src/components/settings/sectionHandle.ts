/** What a settings section tells the page, so one Save button can save every section that changed. */
export interface SectionHandle {
  dirty: boolean
  /** Shows the section's own errors. False means it cannot be saved yet. */
  validate: () => Promise<boolean>
  /** False means it failed. The section shows why. */
  save: () => Promise<boolean>
}

export type SectionChange = (handle: SectionHandle) => void
