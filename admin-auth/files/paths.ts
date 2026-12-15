/** Where the admin lives, and where people sign in. The admin's own base is the default of conduct(). */
export const ADMIN_PATH = '/admin';
export const SIGN_IN_PATH = '/sign-in';
/** Where signing out leads: the sign-in page, with the one word that makes it say "You are signed out." */
export const SIGNED_OUT_ADDRESS = `${SIGN_IN_PATH}?reason=signed-out`;
