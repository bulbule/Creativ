// npm install && npm run build
import {build} from 'esbuild';
import {fileURLToPath} from 'url';
const at=f=>fileURLToPath(new URL(f,import.meta.url));
await build({entryPoints:[at('papan3d.js')],bundle:true,minify:true,format:'iife',globalName:'Papan3D',target:'es2020',outfile:at('../lib/papan3d.js'),
  alias:{hdri:'@pmndrs/assets/hdri/'+(process.env.HDRI||'studio')+'.exr.js'},legalComments:'eof',nodePaths:(process.env.NODE_PATH||'').split(':').filter(Boolean)});
