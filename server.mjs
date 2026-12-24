import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { extname, resolve, sep } from 'node:path';

const root = fileURLToPath(new URL('./public/', import.meta.url));
const mime = {'.html':'text/html; charset=utf-8','.txt':'text/plain; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.webp':'image/webp','.mp3':'audio/mpeg','.wav':'audio/wav','.json':'application/json','.webmanifest':'application/manifest+json'};
const port = Number(process.env.PORT || 4288);
http.createServer(async (req,res)=>{
  try {
    if (!['GET','HEAD'].includes(req.method)) {res.writeHead(405).end();return;}
    const pathname = decodeURIComponent(new URL(req.url,'http://localhost').pathname);
    const file = resolve(root, '.' + (pathname==='/' ? '/index.html' : pathname));
    if (!file.startsWith(root) || file.includes('\0') || file.split(sep).some(p=>p.startsWith('.'))) throw Error();
    const bytes = await readFile(file);
    res.writeHead(200, {'Content-Type':mime[extname(file)] || 'application/octet-stream', 'Cache-Control':'no-cache','X-Content-Type-Options':'nosniff', 'Content-Length':bytes.length});
    res.end(req.method==='HEAD'?null:bytes);
  } catch { res.writeHead(404).end('Not found'); }
}).on('error', error=>{
  console.error(error.code==='EADDRINUSE' ? 'This port is busy. Check if Brainful is already open.' : error.message);
  process.exitCode=1;
}).listen(port, '127.0.0.1', ()=>{
  console.log('Brainful is ready at http://127.0.0.1:'+port+'/');
  console.log('Only this computer can connect. Close this window to stop the server.');
});
