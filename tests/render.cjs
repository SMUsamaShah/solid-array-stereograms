const S=require('../dist/mesh.js'),O=require('../dist/optics.js'),fs=require('fs'),sharp=require('sharp');
let [scene='0',size='1600',view='stereo',focus='-1',angle='36',extra='{}']=process.argv.slice(2);
let s=Object.assign(S.fresh(+scene),JSON.parse(extra));
console.time('render');
let {w,h,rgba,triangles}=O.render(s,{width:+size,view,focus:+focus,azimuth:+angle,hit:true});
console.timeEnd('render');console.log({triangles});
sharp(Buffer.from(rgba.buffer),{raw:{width:w,height:h,channels:4}}).resize(Math.min(w,1320)).png().toFile('/tmp/scene'+scene+'.png');
