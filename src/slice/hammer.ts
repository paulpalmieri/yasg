// The strike face is the pivot. The artist, museum and fight share this clock.
// The fall is held back for two beats, then has most of its travel in the last four poses.
export const HAMMER = { fps: 30, impact: 11, frames: 31, height: 81 };
export function hammerPose(frame: number) {
  const d=frame-HAMMER.impact;
  const u=Math.min(1,frame/HAMMER.impact), swing=1-u**3;
  // The head bites in, rocks on the far edge and comes to rest.
  const rock=[0,-.074,.042,.065,.037,.01,-.018,-.012,0];
  return {
    tilt: d<0 ? .98*swing + .09*Math.sin(u*Math.PI) : rock[d]??0,
    yaw: .87-.54*swing + .07*Math.sin(Math.PI*u),
    x: Math.round(-28*swing),
    up: d<0 ? Math.round(HAMMER.height*swing + 10*Math.sin(Math.PI*u)) : [0,-3,1,3,2,0,-1][d]??0,
    fade: Math.max(0,(d-9)/10),
  };
}
