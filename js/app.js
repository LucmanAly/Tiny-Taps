// Tiny Taps starts here: connect the screens, restore parent settings, and
// show the opening. The screens themselves live in js/shell/.

import * as audio from './engine/audio.js';
import * as calm from './engine/calm.js';
import * as celebrate from './engine/celebrate.js';
import { migrateSavedGames } from './engine/migrate.js';
import * as speech from './engine/speech.js';
import { setupDevice } from './shell/device.js';
import { startGame } from './shell/game.js';
import { showGoodnight } from './shell/goodnight.js';
import { showMenu, showWhoIsPlaying } from './shell/menu.js';
import { currentView, go, registerViews } from './shell/screens.js';
import { baseVolume } from './shell/settings.js';
import { loadRecordings } from './shell/settings-voice.js';
import { showSplash } from './shell/splash.js';

migrateSavedGames();

registerViews({
  splash: showSplash,
  who: showWhoIsPlaying,
  menu: showMenu,
  game: startGame,
  goodnight: showGoodnight,
});

celebrate.init(document.getElementById('celebrate-canvas'));
speech.init();
audio.setVolume(baseVolume());

calm.startBedtime({
  // Wind-down starting (or the timer changing) refreshes an open menu.
  onChange: () => { if (currentView() === 'menu') go('menu'); },
  onVolume: f => audio.setVolume(baseVolume() * f),
  onGoodnight: () => go('goodnight'),
});

loadRecordings();
setupDevice();
go('splash');
