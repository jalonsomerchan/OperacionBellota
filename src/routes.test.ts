import { expect, it } from "vitest";
import { Game } from "./game";
import { levels } from "./catalog";
import { course, type RoutePoint } from "./routes";
import type { Player } from "./physics";

// The navigator uses only the same walking, jumping and drop-through inputs
// as the player. Waypoints are test fixtures, never visible objectives.
export class Navigator {
  points: RoutePoint[];
  at = 0;
  constructor(g:Game) {
    this.points = [...course(g.index,g.level.length,g.rideEnd).path,{x:g.level.length-20,y:212}];
  }
  input(p: Player) {
    while (this.at<this.points.length) {
      const w=this.points[this.at];
      if (Math.abs(w.x-p.x)<3 && Math.abs(w.y-p.y)<2 && !p.dy) this.at++;
      else break;
    }
    const w=this.points[this.at];
    if(!w) return [];
    const dx=w.x-p.x;
    const jump=w.y<p.y-2 && !p.dy && !p.jumping;
    const down=w.y>p.y+5 && !p.dy;
    return [dx < -2,dx>2,false,down,jump,false,false];
  }
}
for (const [i,l] of levels.entries()) {
  it("Terreno real · "+l.name,()=>{
    const g=new Game(i,0,false,false,1);
    // Geometry independent of combat: traverse the actual stage, physics
    // and both camera axes without damage or blocking enemy arenas.
    g.encounters.forEach(a=>a.complete=true);
    g.enemies=[];g.items=[];g.flank=Infinity;g.ambush=0;
    const p=g.players[0],nav=new Navigator(g);
    let ymin=Infinity,ymax=-Infinity,xBack=0;
    for(let t=0;t<26000&&!g.result;t++){
      const input=nav.input(p);
      if(input[0]) xBack++;
      g.step([input]);
      ymin=Math.min(ymin,g.camY);ymax=Math.max(ymax,g.camY);
    }
    expect(g.result,JSON.stringify({p:[p.x,p.y,p.dy],at:nav.at,w:nav.points[nav.at],cam:g.cam,result:g.result})).toBe("Misión cumplida");
    expect(ymax-ymin).toBeGreaterThan(550);
    expect(xBack).toBeGreaterThan(10);
  });
}
it("una pared sólida no se atraviesa desde abajo",()=>{
  const g=new Game(0,0,false,false,1);
  const i=g.ground.findIndex((b,i)=>i>0&&g.ground[i-1].y-b.y>100);
  const wall=g.ground[i],p=g.players[0];
  g.enemies=[];g.items=[];g.flank=Infinity;g.ambush=0;g.encounters=[];
  p.x=wall.x-1;p.y=g.floor(p.x);g.cam=p.x-180;
  for(let t=0;t<90;t++)g.step([[false,true]]);
  expect(p.x).toBeLessThan(wall.x);
});
