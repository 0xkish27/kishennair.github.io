/* Arcanum entry point. */
import './styles/main.css';
import { initLanding } from './landing.js';
import { initFilm } from './film.js';
import { initFx } from './ui/fx.js';
import { initShell, openApp } from './game/shell.js';
import { initFlow } from './game/flow.js';
import { initMotion } from './ui/motion.js';

initMotion();
initLanding();
initFilm();     // the footage layer behind everything, and the wax-seal gate
initFx();
initShell();
initFlow();

if (location.hash === '#play') openApp('lantern');
