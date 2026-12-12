const express = require('express');
const path = require('node:path');
const port = Number(process.env.PORT || 4173);
const host = process.env.HOST || '127.0.0.1';
const app = express();
app.use(
  express.static(path.resolve(__dirname, '../build'), {
    setHeaders(res) {
      res.setHeader('Cache-Control', 'no-cache');
    },
  }),
);
app.listen(port, host, () => console.log('れっしゃ大乱闘 http://' + host + ':' + port + '/'));
