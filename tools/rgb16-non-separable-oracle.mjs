// Independent word-domain reference: sorted channel SetSat, weighted word
// luminance, then project toward the neutral luminance to fit the gamut.
export function referenceNonSeparable(b,s,mode){
  const M=65535;
  const lum=c=>(30*c[0]+59*c[1]+11*c[2])/100;
  const sat=c=>Math.max(...c.slice(0,3))-Math.min(...c.slice(0,3));
  const target=lum(mode==='luminosity'?s:b);
  let c=(mode==='luminosity'||mode==='saturation'?b:s).slice(0,3);
  if(mode==='hue'||mode==='saturation'){
    const order=[0,1,2].sort((i,j)=>c[i]-c[j]);
    const [lo,mid,hi]=order,span=c[hi]-c[lo],desired=sat(mode==='hue'?b:s);
    const v=[0,0,0];
    if(span){v[hi]=desired;v[mid]=(c[mid]-c[lo])*desired/span;}
    c=v;
  }
  const center=lum(c),direction=c.map(v=>v-center);
  let scale=1;
  for(const d of direction){
    if(d<0)scale=Math.min(scale,-target/d);
    if(d>0)scale=Math.min(scale,(M-target)/d);
  }
  return direction.map(d=>Math.max(0,Math.min(M,target+scale*d)));
}
