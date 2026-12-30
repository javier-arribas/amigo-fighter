import { llenar } from '../pantalla.js';
// Píxeles grandes en el decorado, sin reducir la resolución de los retratos.
export function skyline(scene) {
  const key = 'skyline';
  if (!scene.textures.exists(key)) {
    const canvas = document.createElement('canvas');
    canvas.width = 480; canvas.height = 270;
    const c = canvas.getContext('2d');
    const ink = (x,y,w,h,color) => { c.fillStyle=color; c.fillRect(x,y,w,h); };
    const rng = new Phaser.Math.RandomDataGenerator(['MH']);
    const rand = (a,b) => rng.between(a,b);
    const sky = c.createLinearGradient(0,0,0,188);
    sky.addColorStop(0,'#11092d');
    sky.addColorStop(.4,'#532268');
    sky.addColorStop(.72,'#e13962');
    sky.addColorStop(1,'#ffb438');
    ink(0,0,480,270,sky);
    for(let i=0;i<140;i++) ink(rand(0,479),rand(0,100),1,1,'#ffeaba99');
    for(let y=-93;y<94;y++){
      const radius = Math.floor(Math.sqrt(93*93-y*y));
      if(y>0 && y%10 < y/15) continue;
      ink(330-radius,113+y,2*radius,1,y<0?'#ffde64':'#ffb93d');
    }
    for(let i=0;i<55;i++) ink(rand(0,479),rand(75,170),rand(15,76),rand(1,3),'#ff927b55');
    for(let layer=0;layer<3;layer++){
      const wall=['#9c315e','#491844','#170c30'][layer];
      for(let x=-3;x<480;){
        const w=rand(12,29), y=rand(125,170)+layer*26;
        ink(x,y,w,270-y,wall);
        ink(x+3,y-3,w-7,3,wall);
        if(rand(0,3)===0){
          ink(x+6,y-19,1,18,wall);
          ink(x+1,y-16,13,1,wall);
          ink(x+3,y-13,8,1,wall);
        }
        for(let v=y+4;v<247;v+=7)for(let u=x+3;u<x+w-3;u+=5)
          if(rand(0,3)===0)ink(u,v,2,3,layer===2?'#ef6960':'#ffca73');
        x+=w;
      }
    }
    ink(0,246,480,24,'#0e061e');
    ink(0,246,480,2,'#ee357d');
    ink(0,253,480,1,'#822055');
    ink(0,265,480,1,'#522047');
    const shade=c.createLinearGradient(0,0,300,0);
    shade.addColorStop(0,'#080526e6'); shade.addColorStop(.5,'#0d072695'); shade.addColorStop(1,'#12062a00');
    ink(0,0,480,270,shade);
    scene.textures.addCanvas(key,canvas).setFilter(Phaser.Textures.FilterMode.NEAREST);
  }
  llenar(scene, scene.add.image(240,135,key));
}

const inks = {
  juanval:'#fc3525', arturo:'#1685ff', wark:'#fc217e', tadeo:'#6ed925',
  fer:'#1464ff', perico:'#ff8d19', miguel:'#ac3de4', fayos:'#24bfff',
  cardenas:'#11d58c', javi:'#dd43e7', oscar:'#ffc928', canals:'#fe3833',
  mateo:'#0cd7d0', diego:'#36bafe', justo:'#f52251'
};

export function portraitBackground(scene,def) {
  const key='foto_'+def.id;
  if (!scene.textures.exists(key)) return;
  const source=scene.textures.get(key).getSourceImage();
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=300;
  const c=canvas.getContext('2d');
  const rng=new Phaser.Math.RandomDataGenerator([def.id]);
  c.fillStyle=inks[def.id] || '#ff5145';
  c.fillRect(0,0,300,300);
  for(let i=0;i<180;i++){
    const x=rng.between(-130,300), y=rng.between(0,430);
    const length=rng.between(4,44), w=rng.between(1,4);
    c.fillStyle=['#11072955','#ffffff40','#130721a0'][i%3];
    for(let j=0;j<length;j++) c.fillRect(x+j*3,y-j*3,3,w+2);
  }
  for(const [x,y] of [[-3,0],[3,0],[0,-3],[0,3]]) c.drawImage(source,x,y,300,300);
  c.globalCompositeOperation='source-atop';
  c.fillStyle='#14082480'; c.fillRect(0,0,300,300);
  c.globalCompositeOperation='source-over';
  c.fillStyle=inks[def.id]+'66'; c.fillRect(0,0,300,300);
  c.drawImage(source,0,0,300,300);
  scene.textures.remove(key);
  scene.textures.addCanvas(key,canvas);
}
