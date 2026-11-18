/* An offline, orthographic waterfront and a perspective view through its drone. */
(() => {
  'use strict';
  const TAU = 2 * Math.PI, sin = Math.sin, cos = Math.cos, clamp = (v,l,h)=>Math.max(l,Math.min(h,v));
  const frames = new WeakMap(), groundArt = [], town = [];
  let batch = groundArt, seed = 85171;
  const rand = () => ((seed = Math.imul(seed,1664525) + 1013904223 >>> 0) / 4294967296);
  const poly = (color,...p) => batch.push({color,p});
  const line = (color,width,...p) => batch.push({color,p,width});
  const rect = (x,z,w,d,y,color) => poly(color,[x,y,z],[x+w,y,z],[x+w,y,z+d],[x,y,z+d]);
  const disk = (x,z,rx,rz,y,color,n=10) => poly(color,...Array.from({length:n},(_,i)=>[x+rx*cos(i*TAU/n),y,z+rz*sin(i*TAU/n)]));
  function solid(x,z,w,d,b,h,top,front,side) {
    const pts=[[x,b,z],[x+w,b,z],[x+w,b,z+d],[x,b,z+d]], up=pts.map(p=>[p[0],h,p[2]]);
    for(let i=0;i<4;i++){let j=(i+1)%4;poly(i%2?side:front,pts[i],pts[j],up[j],up[i]);}
    poly(top,...up);
  }
  function object(x,z,fn){ const prev=batch; batch=[];fn();town.push({x,z,art:batch});batch=prev; }
  // Long ground strips extend beyond the navigable area for a full-bleed view.
  rect(-1600,-1600,3200,3200,0,'#aeca91');
  rect(-22,-1600,44,3200,0,'#59b7bb');
  rect(-21.5,-1600,2,3200,.01,'#83cbc2');rect(19,-1600,2.6,3200,.01,'#84ccc5');
  rect(-18,-1600,3,3200,.01,'#64bfc0');rect(13,-1600,4,3200,.01,'#63bcbf');
  for(let i=0;i<235;i++){
    let x=rand()*38-19,z=rand()*380-190,len=1+rand()*4;
    line(i%3?'#89ceca':'#aee0d7',.16,[x,.03,z],[x+.08,.03,z+len*.55],[x+.35,.03,z+len]);
  }
  for(const x of [-23.5,22])rect(x,-1600,1.5,3200,.05,'#ded9b8');
  rect(-37,-1600,13.5,3200,.05,'#e4d6af');rect(-36,-1600,.5,3200,.06,'#f6ebd0');rect(-25.5,-1600,.45,3200,.06,'#f5e8c6');
  rect(38,-1600,20,3200,.05,'#d9d4b6');rect(41,-1600,14,3200,.08,'#818c8d');
  for(let z=-235;z<235;z+=11){rect(47.85,z,.32,4,.1,'#e7dfb9');rect(-36.1,z,12.3,.14,.1,'#cdbe99');}
  for(const z of [-74,33,103]){
    rect(-280,z,258,11,.1,'#d4d2ae');rect(22,z,258,11,.1,'#d4d2ae');
    rect(-280,z+1.2,244,8.6,.12,'#919893');rect(55,z+1.2,260,8.6,.12,'#919893');
    for(let i=0;i<6;i++) rect(42+i*2.2,z-1.6,1.1,2.4,.12,'#f1e9cf');
  }
  // Wharf piers, planking, and paired mooring bollards.
  for(const [bank,z,reach] of [[-1,-49,9],[-1,6,12],[1,72,8],[1,-23,10],[-1,88,8]]){
    const x=bank<0?-23:22-reach,w=reach+1;
    rect(x+.9,z+1,w,4,.1,'#428f96');rect(x,z,w,3.5,.45,'#b88e6a');
    for(let i=0;i<w;i+=1.05)rect(x+i,z,.82,3.5,.46,'#d2ac80');
    const end=bank<0?x+w-1:x;for(const dz of [-2,0,2,4]){rect(end-.8,z+dz,2.4,1.9,.5,'#c9a179');disk(end,z+dz+.45,.34,.34,1,'#706e61');}
  }
  function tree(x,z,r,kind){
    disk(x+1.4,z+1.8,r*1.14,r*.84,.16,'#98b581',9);
    object(x,z,()=>{
      solid(x-.4,z-.4,.8,.8,0,r*1.5,'#998770','#937963','#756e59');
      const pal=[['#82b76c','#6ea769','#5a9567','#9dc778'],['#68ab87','#599e7a','#438a72','#81b99a'],['#aac86c','#93b668','#82a664','#c1d483']][kind%3];
      const a=rand()*2,h=r*(kind===1?2.85:2.38),ring=(rad,y,off)=>Array.from({length:7},(_,i)=>[x+rad*cos(a+i*TAU/7+off),y,z+rad*sin(a+i*TAU/7+off)]);
      const lo=ring(r*.74,r*1.04,0),mid=ring(r,r*1.62,.1),hi=ring(r*.59,h*.9,.23),tip=[x-r*.16,h,z-r*.18];
      for(let i=0;i<7;i++){const j=(i+1)%7;poly(pal[2],lo[i],lo[j],mid[j],mid[i]);poly(pal[cos(a+i*TAU/7)>.1?1:0],mid[i],mid[j],hi[j],hi[i]);poly(pal[i%3?0:3],hi[i],hi[j],tip);}
    });
  }
  const houses=[['#f4e6c4','#d4c3a6','#cb795e','#aa6050'],['#f4d3aa','#dbbb99','#65868c','#4e737c'],['#eee9cf','#cfccb3','#859a8e','#687f75'],['#f0c29c','#d6a88c','#ba7261','#a05c50']];
  function house(x,z,w,d,h,k){
    const [front,side,roof,shade]=houses[k%4];rect(x-1,z-1,w+3,d+3,.15,'#d3cbb0');rect(x+2,z+2,w+2,d+2,.17,'#95ae86');
    object(x+w/2,z+d/2,()=>{
      solid(x,z,w,d,0,h,front,front,side);
      for(const zz of [z-.02,z+d+.02])for(let xx=2;xx<w-1;xx+=3.5)for(let yy=1.6;yy<h-1;yy+=3.1){
        poly('#759594',[x+xx,yy,zz],[x+xx+1.35,yy,zz],[x+xx+1.35,yy+1.65,zz],[x+xx,yy+1.65,zz]);
      }
      for(const xx of [x-.02,x+w+.02])for(let zz=1.7;zz<d-1;zz+=3.4)for(let yy=1.6;yy<h-1;yy+=3.1){poly('#78908a',[xx,yy,z+zz],[xx,yy,z+zz+1.35],[xx,yy+1.65,z+zz+1.35],[xx,yy+1.65,z+zz]);}
      const y=h+.1,hh=y+Math.min(4,w*.28),l=x-.55,r=x+w+.55,m=x+w/2,f=z-.55,b=z+d+.55;
      poly(front,[l,y,f],[r,y,f],[m,hh,f]);poly(side,[l,y,b],[r,y,b],[m,hh,b]);
      poly(roof,[l,y,f],[m,hh,f],[m,hh,b],[l,y,b]);poly(shade,[m,hh,f],[r,y,f],[r,y,b],[m,hh,b]);
      line('#dfb99b',.22,[m,hh+.04,f],[m,hh+.04,b]);solid(m+2,z+d*.72,1.25,1.6,hh-1.8,hh+1.1,'#d4b39a','#bf957c','#a68170');
    });
  }
  for(let row=0;row<11;row++){
    let z=-138+row*26;if((z<45&&z+15>33)||(z<-63&&z+15>-74)||(z<114&&z+15>103))continue;
    for(const col of [-105,-81,-58,65,94,123]){
      if(rand()<.22){tree(col+5,z+7,3.3+rand()*1.6,row%3);continue;}
      house(col+rand()*2,z+rand()*2,9+rand()*7,10+rand()*8,4.8+rand()*4,(row+Math.abs(col))%4);
    }
  }
  for(let z=-145,i=0;z<152;z+=12,i++){
    if(z>=32&&z<=47)continue;tree(-40.6,z+rand()*3,2.7+rand(),i%3);tree(30+rand()*3,z-2,3.15+rand()*1.15,(i+1)%3);
    if(i%2===0){tree(-70,z,3.6,i%3);tree(61,z,2.7,(i+2)%3);}
    if(i%3===0){object(-26,z,()=>{solid(-26.6,z-1.4,1,3,.65,1.05,'#bb936e','#9a795c','#90745e');solid(-26.7,z-1.4,.24,3,1,1.75,'#bf9a74','#aa8667','#ab8969');});}
    if(i%2===0)object(-24.4,z+3,()=>{line('#6b817c',.25,[-24.4,0,z+3],[-24.4,3.9,z+3]);solid(-24.8,z+2.6,.8,.8,3.8,4.5,'#65807b','#f4eac6','#e6d8a8');});
  }
  // Deck and two Warren trusses span the channel at z=39.
  for(const x of [-21,18])object(x,39,()=>solid(x,34,2.7,10,0,4.4,'#cecbb7','#bcbba9','#a2aa99'));
  object(0,39,()=>{
    solid(-25,34,50,10,3.5,4.4,'#9a9d95','#c9987c','#ae826e');
    for(let x=-24;x<24;x+=6)rect(x,38.8,2.8,.32,4.45,'#f6e7b8');
    for(const z of [34,44]){
      line('#a66553',.85,[-25,4.65,z],[25,4.65,z]);line('#ce8166',.95,[-25,5,z],[-18.75,8.4,z],[18.75,8.4,z],[25,5,z]);
      for(let i=0;i<8;i++){const x=-25+i*6.25;line('#bc735d',.64,[x,i%2?8.35:4.7,z],[x+6.25,i%2?4.7:8.35,z]);}
    }
  });
  const displayY=y=>y<=12?y:12+(y-12)*.32;
  function view(w,h,state,cam){
    const d=state.drone||{},ang=cam?(d.heading||0):(state.angle??-.56),s=sin(ang),c=cos(ang),pitch=cam?(d.pitch??.72):.69,sp=sin(pitch),cp=cos(pitch);
    const scale=Math.min(Math.max(w/180,h/123),Math.min(w,h)/60)*clamp(state.zoom||1,.4,4),f=h*.91;
    const ox=cam?(d.x||0):0,oz=cam?(d.z||0):0,oy=cam?(d.height??25):0,cx=w*.5,cy=h*(cam?.5:.52);
    function xyz(p){let x=p[0]-ox,z=p[2]-oz,y=p[1]-oy,forward=x*s+z*c;return [x*c-z*s,cam?y*cp+forward*sp:displayY(p[1])*cp+forward*sp,cam?forward*cp-y*sp:forward*cp-displayY(p[1])*sp];}
    function screen(q){const k=cam?f/q[2]:scale;return [cx+q[0]*k,cy-q[1]*k];}
    function ground(px,py,y=0){let u=px-cx,v=cy-py;if(!cam){let a=u/scale,b=(v/scale-displayY(y)*cp)/sp;return {x:a*c+b*s,z:b*c-a*s};}
      let vertical=v/f*cp-sp,dist=(y-oy)/vertical;if(!(dist>=0&&Number.isFinite(dist)))return null;let a=u/f*dist,b=(cp+v/f*sp)*dist;return {x:ox+a*c+b*s,z:oz+b*c-a*s};}
    return {xyz,screen,ground,cam,w,h,scale,f,depth:(x,z)=>(x-ox)*s+(z-oz)*c};
  }
  function draw(ctx,v,art,sort=false){
    const list=sort?art.map(a=>[a,a.p.reduce((n,p)=>n+v.xyz(p)[2],0)/a.p.length]).sort((a,b)=>b[1]-a[1]).map(p=>p[0]):art;
    for(const a of list){let q=a.p.map(v.xyz);
      if(v.cam&&q.some(p=>p[2]<.5)){
        if(q.every(p=>p[2]<.5))continue;const clip=[];
        for(let i=0;i<q.length;i++){const p=q[i],t=q[(i+1)%q.length];if(p[2]>=.5)clip.push(p);if((p[2]>=.5)!==(t[2]>=.5)){let k=(.5-p[2])/(t[2]-p[2]);clip.push([p[0]+k*(t[0]-p[0]),p[1]+k*(t[1]-p[1]),.5]);}if(a.width&&i===q.length-2){if(t[2]>=.5)clip.push(t);break;}}
        q=clip;
      }
      if(q.length<2)continue;let pts=q.map(v.screen);if(pts.every(p=>p[0]<-3)||pts.every(p=>p[1]<-3)||pts.every(p=>p[0]>v.w+3)||pts.every(p=>p[1]>v.h+3))continue;
      ctx.beginPath();ctx.moveTo(...pts[0]);for(let i=1;i<pts.length;i++)ctx.lineTo(...pts[i]);
      if(a.width){ctx.strokeStyle=a.color;ctx.lineWidth=clamp(a.width*(v.cam?v.f/q[0][2]:v.scale),.55,60);ctx.stroke();}else{ctx.closePath();ctx.fillStyle=a.color;ctx.fill();}
    }
  }
  function model(a,t){
    const prev=batch;batch=[];const color=a.color||'#eb915b';let h=0;
    if(a.type==='boat'){
      h=sin(2*t+a.x)*.08;
      for(const s of [-1,1])line('#b8e5df',.32,[s*1.6,.18,-3],[s*2.1,.18,-5.5],[s*3.1,.18,-8]);
      const ring=[[-1.6,-3.7],[1.6,-3.7],[1.95,1],[1.4,2.9],[0,4.7],[-1.4,2.9],[-1.95,1]];
      poly('#f7ebc9',...ring.map(([x,z])=>[x,1.2,z]));for(let i=0;i<7;i++){let [x,z]=ring[i],[u,v]=ring[(i+1)%7];poly(color,[x*.83,.1,z*.93],[u*.83,.1,v*.93],[u,1.2,v],[x,1.2,z]);}
      solid(-1.15,-1.65,2.3,3.9,1.2,2.2,'#e6cfa5','#65858a','#446975');solid(-1.25,-1.8,2.5,4,2.2,2.52,'#fff2d2',color,color);
    }else if(a.type==='car'){
      solid(-1.12,-2.35,2.24,4.7,.26,1.28,color,color,color);solid(-.93,-1.2,1.86,2.4,1.28,1.95,color,'#42616d','#64828a');
      for(const z of [-1.54,1.4])for(const x of [-1.22,.91])solid(x,z,.31,.76,.1,.71,'#3f5252','#34484c','#34484c');
      for(const x of [-.86,.52])line('#fff3c6',.22,[x,1.04,2.37],[x+.35,1.04,2.37]);
    }else if(a.type==='person'){
      const swing=sin(t*5+a.z)*.42;for(const s of [-1,1])line('#465b63',.46,[s*.3,1.3,0],[s*.36,.12,s*swing]);
      solid(-.51,-.31,1.02,.62,1.05,2.19,color,color,color);solid(-.31,-.25,.62,.55,2.19,2.83,'#805c4f','#e4b086','#c99576');
    }else{
      h=a.height??25;
      for(const x of [-2.4,2.4])for(const z of [-1.9,1.9]){line('#314752',.62,[x*.2,0,0],[x,0,z]);disk(x,z,1.55,1.55,.5,'rgba(51,79,85,.38)',14);const rot=t*24+x;line('#334b55',.23,[x+cos(rot)*1.43,.57,z+sin(rot)*1.43],[x-cos(rot)*1.43,.57,z-sin(rot)*1.43]);disk(x,z,.29,.29,.62,'#ecf4e5',6);}
      solid(-1,-1.4,2,2.8,-.45,.75,'#f6f8ed','#506879','#3d5864');solid(-.44,-.75,.88,1.45,.76,.9,'#79b6a8','#7aa69f','#7aa69f');
    }
    const c=cos(a.heading||0),s=sin(a.heading||0),out=batch.map(e=>({...e,p:e.p.map(([x,y,z])=>[a.x+x*c+z*s,h+y,a.z+z*c-x*s])}));batch=prev;return out;
  }
  function baseline(ctx,v){ctx.fillStyle=v.cam?'#c4e2e2':'#aeca91';ctx.fillRect(0,0,v.w,v.h);draw(ctx,v,groundArt);
    const ordered=town.slice().sort((a,b)=>v.depth(b.x,b.z)-v.depth(a.x,a.z));
    for(const o of ordered){let q=v.xyz([o.x,4,o.z]),p=v.screen(q),m=v.cam?32*v.f/Math.max(1,q[2]-32):32*v.scale;
      if(v.cam&&q[2]<-32)continue;if((!v.cam||q[2]>32)&&(p[0]<-m||p[0]>v.w+m||p[1]<-m||p[1]>v.h+m))continue;draw(ctx,v,o.art,true);}
  }
  function render(canvas,state={},mode='world'){
    const bounds=canvas.getBoundingClientRect(),w=bounds.width||canvas.clientWidth||canvas.width,h=bounds.height||canvas.clientHeight||canvas.height;if(!(w&&h))return;
    const dpr=clamp(window.devicePixelRatio||1,1,2),W=Math.round(w*dpr),H=Math.round(h*dpr);if(canvas.width!==W)canvas.width=W;if(canvas.height!==H)canvas.height=H;
    const ctx=canvas.getContext('2d');if(!ctx)return;const cam=mode==='camera',d=state.drone||{x:0,z:0,height:25,heading:0,pitch:.72},t=state.time||0,v=view(w,h,state,cam);
    const key=[W,H,w,h,mode,state.angle,state.zoom,...(cam?[d.x,d.z,d.height,d.heading,d.pitch]:[])].join('|');let frame=frames.get(canvas);if(!frame){frame={layer:canvas.ownerDocument.createElement('canvas')};frames.set(canvas,frame);}
    if(frame.key!==key){const layer=frame.layer;if(layer.width!==W)layer.width=W;if(layer.height!==H)layer.height=H;const g=layer.getContext('2d');g.setTransform(W/w,0,0,H/h,0,0);g.lineJoin='round';g.lineCap='round';baseline(g,v);frame.key=key;}
    ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.drawImage(frame.layer,0,0);ctx.setTransform(W/w,0,0,H/h,0,0);ctx.lineJoin='round';ctx.lineCap='round';frame.v=v;frame.hits=[];
    const point=(x,y,z)=>v.screen(v.xyz([x,y,z]));
    if(!cam){
      const dir=d.heading||0,pitch=d.pitch??.72,alt=d.height??25,len=clamp(alt/Math.max(.1,Math.tan(pitch)),4,70),rw=clamp(len*.34+alt*.08,3,24),endx=d.x+sin(dir)*len,endz=d.z+cos(dir)*len;
      const ori=point(d.x,alt,d.z),left=point(endx-cos(dir)*rw,0,endz+sin(dir)*rw),right=point(endx+cos(dir)*rw,0,endz-sin(dir)*rw),foot=point(d.x,0,d.z);
      ctx.beginPath();ctx.moveTo(...ori);ctx.lineTo(...left);ctx.lineTo(...right);ctx.closePath();ctx.fillStyle='rgba(32,153,174,.17)';ctx.fill();ctx.strokeStyle='rgba(28,124,149,.55)';ctx.lineWidth=1;ctx.stroke();
      ctx.beginPath();ctx.setLineDash([3,4]);ctx.moveTo(...ori);ctx.lineTo(...foot);ctx.strokeStyle='rgba(39,76,82,.58)';ctx.stroke();ctx.setLineDash([]);ctx.beginPath();ctx.ellipse(...foot,5,2.8,0,0,TAU);ctx.fillStyle='rgba(34,72,74,.36)';ctx.fill();
    }
    const actors=(state.actors||[]).slice().sort((a,b)=>v.depth(b.x,b.z)-v.depth(a.x,a.z));
    for(const a of actors){if(cam&&v.xyz([a.x,1,a.z])[2]<1)continue;const pt=point(a.x,a.type==='person'?1.5:1,a.z),q=v.xyz([a.x,1,a.z]),k=cam?v.f/q[2]:v.scale;
      const r=clamp((a.type==='boat'?4.6:a.type==='car'?2.7:1.5)*k,5,90);if(pt[0]<-r||pt[1]<-r||pt[0]>w+r||pt[1]>h+r)continue;
      const under=a.type==='boat'&&a.z>35&&a.z<43&&Math.abs(a.x)<24;if(!under)draw(ctx,v,model(a,t),true);
      if(a.id===state.targetId){let rad=r+5;ctx.beginPath();for(let i=0;i<4;i++){let ang=i*TAU/4+.12;ctx.moveTo(pt[0]+rad*cos(ang),pt[1]+rad*sin(ang));ctx.arc(pt[0],pt[1],rad,ang,ang+1.08);}ctx.lineWidth=2;ctx.strokeStyle='#155878';ctx.stroke();}
      if(!under)frame.hits.push({id:a.id,pt,r:Math.max(9,r)});
    }
    if(!cam){draw(ctx,v,model(d,t),true);frame.hits.push({id:'drone',pt:point(d.x,d.height??25,d.z),r:Math.max(13,3.9*v.scale)});}
    ctx.restore();
  }
  window.RiverScene={render,pick(canvas,x,y){const hits=frames.get(canvas)?.hits||[];for(let i=hits.length-1;i>=0;i--){let h=hits[i];if(Math.hypot(x-h.pt[0],y-h.pt[1])<=h.r)return h.id;}return null;},ground(canvas,x,y,height=0){return frames.get(canvas)?.v?.ground(x,y,height)??null;}};
})();
