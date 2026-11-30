
import { launch } from './cdp.mjs';
const b = await launch({ width: 900, height: 700, port: 9411 });
try {
  const r = await b.page.eval(`(() => { const c=document.createElement('canvas'); const gl=c.getContext('webgl2')||c.getContext('webgl'); return { ok: !!gl, ver: gl && gl.getParameter(gl.VERSION), rend: gl && gl.getParameter(gl.RENDERER) }; })()`);
  console.log(JSON.stringify(r));
} finally { await b.close(); }
