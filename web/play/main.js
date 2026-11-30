// The 3D table page without a server: fits the pixel type to the display, builds the game's
// scene, then mounts the game. /web/play.html?game=... is a preview; ?director=<script> plays
// a scripted game. Real games are played in a room (/r/<room>), which runs the same scenes
// and games in place: room.js.
import { createStage, layer } from './stage.js';
import { createHud } from './hud.js';
import { setVibe, placeSound } from './audio.js';
import { fitType } from './fit.js';
import { SCENES, sceneOf } from './scenes.js';

fitType();
await document.fonts.load('12px FusionPixel');

const GAMES = ['roulette', 'blackjack', 'yacht'];
const params = new URLSearchParams(location.search);
// ?director=<script>: a scripted game, no server (web/play/director/); the script names its game
const director = params.get('director');
// A director's script names its game; a preview takes ?game=.
async function gameOf() {
  if (director) {
    const g = (await import('./director/index.js').then((d) => d.load(director)).catch(() => null))?.game;
    return GAMES.includes(g) ? g : 'roulette';
  }
  return GAMES.includes(params.get('game')) ? params.get('game') : 'roulette';
}
const game = await gameOf();
// The HUD takes on each game's vibe through CSS keyed on this.
document.body.dataset.game = game;
setVibe(game);
document.body.dataset.scene = sceneOf(game);
const def = SCENES[sceneOf(game)];
const stage = createStage(document.querySelector('#view'), def.options);
const scene = def.build(layer(stage));
placeSound(stage.camera, scene.casino?.sound ?? scene.sound); // sound: where its sources are
const mod = await import(`./${game}.js`);
mod.mount(layer(stage), { scene, createHud, director });
