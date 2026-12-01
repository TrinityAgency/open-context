// Your file: switch the form's optional fields here. The server action and the page both read it, so the server
// checks exactly what the form shows. Keep it when you install a newer version of this page.

/** `off`: no phone field. `optional`: a phone field that may stay empty. `required`: one that must be filled. */
export type PhoneMode = 'off' | 'optional' | 'required';

export const CONTACT_FORM: { phone: PhoneMode } = { phone: 'off' };
