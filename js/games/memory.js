import { startPark } from './playpark/stage.js';
import { icon } from './playpark/art.js';

export default {
  id:'memory',
  title:'Matching',
  icon:icon('door'),
  start:ctx=>startPark(ctx,'memory'),
};
