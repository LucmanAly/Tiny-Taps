import { startPark } from './playpark/stage.js';
import { icon } from './playpark/art.js';

const WORDS=['','one','two','three','four','five','six','seven','eight','nine','ten'];

export default {
  id:'counting',
  title:'Counting',
  icon:icon('apple'),
  start(ctx) {
    const {speech}=ctx;
    return startPark(ctx,'counting',counted=>speech.speakWord(WORDS[counted]));
  },
};
