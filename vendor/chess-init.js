import {Chess} from './chess.js';
window.Chess=Chess;
window.dispatchEvent(new Event('chess-ready'));
