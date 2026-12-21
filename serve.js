// Máy chủ thử trên máy này: node serve.js rồi mở http://localhost:8080
const http = require('http'), fs = require('fs'), path = require('path');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' }, port = process.env.PORT || 8080;
http.createServer((q, r) => {
  const n = q.url.split('?')[0].slice(1) || 'index.html';
  if (!/^(lib\/)?[\w.-]+\.(html|js|css)$/.test(n)) { r.writeHead(404); return r.end(); }
  fs.readFile(path.join(__dirname, n), (e, b) => {
    r.writeHead(e ? 404 : 200, { 'content-type': T[path.extname(n)] + '; charset=utf-8', 'cache-control': 'no-store' }); r.end(e ? '' : b);
  });
}).listen(port, '127.0.0.1', () => console.log('http://localhost:' + port));
