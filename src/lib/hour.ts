/** Evening from 11 to 18 h where the visitor is, night otherwise: the hour of every painting of the site. */
const now = new Date().getHours();
export const NIGHT = now < 11 || now >= 18;
export const HOUR = NIGHT ? 'nuit' : 'soir';
