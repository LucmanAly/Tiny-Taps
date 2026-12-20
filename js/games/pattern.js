import { startPark } from './playpark/stage.js';
import { icon } from './playpark/art.js';

export default {
  id:'pattern',
  title:'Patterns',
  icon:icon('train'),
  start:ctx=>startPark(ctx,'pattern'),
};
