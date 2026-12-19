import {createBlockMesh} from './model.js';
import {face,axisAngle,multiply,projectSolidPoint} from '../../core/solids.js';
import {createSolidScene} from '../../ui/solid-scene.js';
import {LAYOUT} from './layout.js';

// 尺寸、落点、地面线都在 layout.js 里按「世界单位」定义；画布按实际宽高等比缩放（见 solid-scene）。
const {GROUND,WORLD,SIZE,HOME_X,HOME_Y}=LAYOUT;

/**
 * 筊杯平面的卡通画法（第 64 轮，visual-direction.md 第 2 节「筊杯」）：平面法线处处相同，三段明暗在这一面上只有一种颜色，
 * 看起来像一片剪纸。沿外弧画一条硬边亮带（u 0.16–0.62、v ≥ 0.8，外弧最外一圈），内弧留一条暗带（v < 0.2），
 * 像手游道具上手绘的高光与倒角。u 沿弧长 0→1，v 从内弧 0 到外弧 1。
 */
export function jiaobeiMaterial(f){
  if(!f.flat)return 'wood';
  if(f.v>=.8&&f.u>=.16&&f.u<=.62)return 'cut-hi';
  if(f.v<.2)return 'cut-lo';
  return 'cut';
}

export function createJiaobeiPhysical(canvas,ctx) {
  const mesh=createBlockMesh(28,10).map(f=>face(f.points,null,jiaobeiMaterial(f)));
  const scene=createSolidScene(canvas,ctx,{ground:GROUND,worldWidth:WORLD});
  function reset(){scene.set([-1,1].map(side=>({kind:'jiaobei',mesh,size:SIZE,x:side*HOME_X,y:side*HOME_Y,q:multiply(axisAngle([0,0,1],side*.32),axisAngle([1,0,0],.14))})));}
  reset();
  return {reset,rest:scene.rest,preview:scene.preview,tilt:()=>{},dispose:scene.dispose,
    async toss(result,intensity,onPhase){
      const ok=await scene.throwTo([result.a,result.b],intensity,{duration:ctx.platform.simpleMotion?1700:3500,onPhase});
      if(ok)canvas.dataset.faces=`${result.a},${result.b}`;
      return ok;
    },
    /** 每枚筊杯落点在画布上的横坐标（CSS px），用来把面向标签放到杯子正下方。 */
    landing(){
      const w=canvas.clientWidth,h=canvas.clientHeight;
      if(!w||!h)return [];
      return scene.objects.map(o=>projectSolidPoint([o.x,o.y,0],w,h,GROUND,WORLD)[0]);
    },
  };
}
