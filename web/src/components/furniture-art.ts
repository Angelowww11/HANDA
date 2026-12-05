import { banquetTop, chairGap, chairSize, finishes, itemById, roundTop } from '../domain/catalog';
import { modelSize } from '../domain/geometry';
import type { Placement } from '../domain/types';

// Draw in metres. The canvas and the catalog use the same model and physical units.
type Brush=CanvasRenderingContext2D;
const ink='#615b47', metal='#9b7939', light='#fcfaf4';
function box(g:Brush,x:number,y:number,w:number,h:number,color:string,edge=ink,r=.012){
 g.beginPath();g.roundRect(x,y,w,h,r);g.fillStyle=color;g.fill();g.strokeStyle=edge;g.lineWidth=.013;g.stroke();
}
function disc(g:Brush,x:number,y:number,r:number,color:string,edge=ink){
 g.beginPath();g.arc(x,y,r,0,2*Math.PI);g.fillStyle=color;g.fill();g.strokeStyle=edge;g.lineWidth=.012;g.stroke();
}
function line(g:Brush,points:number[],color=ink,thick=.013){
 g.beginPath();g.moveTo(points[0],points[1]);for(let j=2;j<points.length;j+=2)g.lineTo(points[j],points[j+1]);g.strokeStyle=color;g.lineWidth=thick;g.stroke();
}
function chair(g:Brush){
 const w=chairSize.width,h=chairSize.depth;
 box(g,-w/2,-h/2,w,h,'#bd9856',metal,.045);
 box(g,-w*.41,-h*.40,w*.82,h*.69,'#f4e9ce',metal,.045);
 for(const x of [-.14,-.07,0,.07,.14])line(g,[x,h*.29,x,h*.45],metal,.018);
 line(g,[-w*.47,h*.44,0,h*.48,w*.47,h*.44],metal,.035);
}
function setting(g:Brush){
 disc(g,0,0,.127,'#e2d0a9','#aa946c');disc(g,0,0,.108,light,'#aeaa96');
 disc(g,0,0,.077,'#faf7ec','#d9d0b8');box(g,-.038,-.062,.076,.125,'#cbccb0','#abab90',.006);
 line(g,[-.158,-.087,-.158,.09],ink,.012);line(g,[.155,-.075,.155,.091],ink,.015);
 disc(g,.119,-.129,.038,'#f4f5eb','#a8b0a6');
}
function flowers(g:Brush,x:number,y:number,size=1){
 g.save();g.translate(x,y);g.scale(size,size);
 for(let i=0;i<7;i++){const a=i*.8976;disc(g,Math.cos(a)*.11,Math.sin(a)*.09,.077,i%2?'#8d9d78':'#a9b998','#81906e')}
 for(let i=0;i<5;i++){const a=i*1.257;disc(g,Math.cos(a)*.069,Math.sin(a)*.056,.056,i%2?'#f4e7d5':'#eed8ca','#b5a68a')}
 disc(g,0,0,.047,'#e4c785','#b9a774');g.restore();
}
function at(g:Brush,x:number,y:number,angle:number,fn:(g:Brush)=>void){g.save();g.translate(x,y);g.rotate(angle);fn(g);g.restore()}
export function paintFurniture(g:Brush,p:Placement){
 const item=itemById(p.itemId),size=modelSize(p),linen=finishes[p.finish??'Ivory'];
 g.save();g.scale(size.width/item.width,size.height/item.height);
 const w=item.width,h=item.height;g.lineJoin='round';g.lineCap='round';
 switch(p.itemId){
 case 'round-set':{
  const radius=roundTop/2,cr=radius+chairGap+chairSize.depth/2;
  for(let i=0;i<10;i++){const a=i*Math.PI/5;at(g,-Math.sin(a)*cr,Math.cos(a)*cr,a,chair)}
  disc(g,0,0,radius,linen);disc(g,0,0,radius-.052,linen,'#cabfa6');
  for(let i=0;i<10;i++){const a=i*Math.PI/5;at(g,-Math.sin(a)*(radius-.18),Math.cos(a)*(radius-.18),a,setting)}
  flowers(g,0,0,1.4);break;
 }
 case 'long-set':{
  const tw=banquetTop.width,th=banquetTop.depth;
  for(let i=0;i<4;i++){const x=(i-1.5)*tw/4;for(const side of [-1,1])at(g,x,side*(th/2+chairGap+chairSize.depth/2),side===1?0:Math.PI,chair)}
  box(g,-tw/2,-th/2,tw,th,linen);box(g,-tw/2+.04,-.078,tw-.08,.156,'#c4c3a3','#b2b494');
  for(let i=0;i<4;i++){const x=(i-1.5)*tw/4;for(const side of [-1,1])at(g,x,side*(th/2-.15),side===1?0:Math.PI,setting)}
  flowers(g,0,0,.68);break;
 }
 case 'chair':chair(g);break;
 case 'arch':
  box(g,-w/2+.03,-h*.28,.29,h*.56,'#a69e87');box(g,w/2-.32,-h*.28,.29,h*.56,'#a69e87');
  box(g,-w/2,-.07,w,.14,'#b4a57e');for(let i=0;i<13;i++)flowers(g,-w*.46+i*w*.92/12,.075*Math.sin(i),1.04);break;
 case 'drape':case 'screen':
  for(const x of [-w/2+.12,w/2-.12])box(g,x-.11,-h/2,.22,h,'#a7997f');
  box(g,-w/2,-h*.22,w,h*.42,linen);for(let i=0;i<Math.round(w/.13);i++){const x=-w/2+i*.13;line(g,[x,-h*.20,x+.045,h*.18,x+.10,-h*.17],'#a4957e',.014)}break;
 case 'stage':
  box(g,-w/2,-h/2,w,h,'#c6ad89');for(let i=1;i<16;i++)line(g,[-w/2+i*w/16,-h/2,-w/2+i*w/16,h/2],'#aa906f',.014);
  line(g,[0,-h/2,0,h/2],ink,.026);line(g,[-w/2,0,w/2,0],ink,.026);
  for(const x of [-w/2+.1,w/2-.1])for(const y of [-h/2+.1,h/2-.1])disc(g,x,y,.035,'#8b775c');break;
 case 'cake':disc(g,0,0,w/2,linen);disc(g,0,0,w*.31,'#ceb58f');disc(g,0,0,w*.26,'#f1e4ce');flowers(g,.095,-.048,.42);break;
 case 'buffet':box(g,-w/2,-h/2,w,h,linen);for(const x of [-.68,0,.68]){box(g,x-.238,-.2,.476,.4,'#c0c7bc');box(g,x-.2,-.158,.4,.316,'#e3e5da');line(g,[x-.08,0,x+.08,0],'#97866a',.032)}break;
 default:box(g,-w/2,-h/2,w,h,'#b39471');box(g,-w*.43,-h*.35,w*.86,h*.61,'#d6bb92');box(g,-.12,-.09,.24,.18,light);break;
 }
 g.restore();
}
