/**
 * Shortcuts of a single letter can be switched off for people whom a voice control or an unsteady hand makes type one by
 * accident: data-keys="off" on the admin's root. Arrows, Enter and Escape are no letters and always work.
 */
export const lettersOn = (inside: Element | null): boolean => inside?.closest('.adm')?.getAttribute('data-keys') !== 'off';
