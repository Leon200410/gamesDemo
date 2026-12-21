import { defineConfig } from 'vite';
import { resolve } from 'path';

export default defineConfig({
  base: './',
  build: {
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        '01-match-merge': resolve(__dirname, 'demos/01-match-merge/index.html'),
        '02-idle-raising': resolve(__dirname, 'demos/02-idle-raising/index.html'),
        '03-card-battle': resolve(__dirname, 'demos/03-card-battle/index.html'),
        '04-interactive-story': resolve(__dirname, 'demos/04-interactive-story/index.html'),
        '05-sim-tycoon': resolve(__dirname, 'demos/05-sim-tycoon/index.html'),
        '06-party-quiz': resolve(__dirname, 'demos/06-party-quiz/index.html'),
        '07-exam-rush': resolve(__dirname, 'demos/07-exam-rush/index.html'),
      },
    },
  },
});
