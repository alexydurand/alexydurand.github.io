import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App.tsx';
import { prefersReducedMotion } from './lib/motion';
import { RUNWAY } from './lib/scroll';

// Content is visible by default; entrance animations only hide it when motion is allowed.
if (!prefersReducedMotion()) document.documentElement.classList.add('will-reveal');

// Safari on iPhone (iOS 26): the bottom bar floats over the page, which runs on under it; 100svh is then about as tall
// as 100lvh, and what sat at the bottom of the screen went under the bar, where Safari draws nothing. --overlay is
// its room, measured on an iPhone (index.css)
if (matchMedia('(pointer: coarse) and (max-width: 767px)').matches) {
  const probe = document.createElement('div');
  probe.style.cssText = 'position:fixed;top:0;width:0;height:100svh;visibility:hidden';
  document.body.append(probe);
  const small = probe.offsetHeight;
  probe.style.height = '100lvh';
  const large = probe.offsetHeight;
  probe.remove();
  if (large - small < 40) document.documentElement.style.setProperty('--overlay', '12rem');
}

document.documentElement.style.setProperty('--runway', `${RUNWAY}px`);
// There too the page shows behind the bottom bar: the painting runs down to the foot of the screen (index.css)
if (RUNWAY) document.documentElement.style.setProperty('--screen', `${screen.height}px`);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
