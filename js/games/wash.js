import { icon } from './care/art.js';
import { runCare } from './care/stage.js';

export default {
  id: 'wash',
  title: 'Wash the Animal',
  icon: icon('soap'),
  start: ctx => runCare(ctx,'wash'),
};
