const TYPING_TAGS = ['INPUT', 'TEXTAREA', 'SELECT']

/** Whether a key pressed here belongs to a form field, so page-wide shortcuts should leave it alone. */
export const isTypingTarget = (target: EventTarget | null): boolean =>
  target instanceof HTMLElement &&
  (TYPING_TAGS.includes(target.tagName) || target.isContentEditable)
