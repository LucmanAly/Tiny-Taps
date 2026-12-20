import { icon } from './care/art.js';
import { runCare } from './care/stage.js';

export default {
  id: 'feedme',
  title: 'Feed Me',
  icon: icon('carrot'),
  start: ctx => runCare(ctx,'feed'),
};
