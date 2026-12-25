// The iron face is the sprite origin. In the air the pivot is the grip, 80 units
// along the handle and 28 above the face. The handle points back toward the knight.
export const HAMMER = { fps: 30, impact: 10, frames: 31, height: 109, grip: 80, socket: 28, yaw: .59 };
const angles = [-1.12,-1.25,-1.35,-1.40,-1.41,-1.37,-1.26,-1.08,-.83,-.47,
  0,.018,-.061,-.113,-.128,-.092,-.041,0,-.015,-.023,-.01,0];
export function hammerPose(frame: number) {
  const d=frame-HAMMER.impact, tilt=angles[frame]??0, yaw=HAMMER.yaw;
  const c=Math.cos(tilt), s=Math.sin(tilt);
  const a=HAMMER.grip*(1-c)+HAMMER.socket*s;
  const b=HAMMER.socket*(1-c)-HAMMER.grip*s;
  return {
    tilt,yaw,x:Math.round(a*Math.cos(yaw)),
    up:Math.round(.81*b+.58*a*Math.sin(yaw)),
    fade:Math.max(0,(d-10)/10),
  };
}

// The point touches on the Judgment event. It then buries itself up to the ferrule.
export const SPIKE = { air: 0, contact: 1, seated: 6, gleam: 7, sink: 11, frames: 17 };
export const nailDepth = [0, 0, 11, 24, 34, 32, 33, 33, 33, 33, 33, 37, 46, 57, 66, 75, 82];
export function nailFrame(age: number, x: number) {
  if (age<.13) return Math.min(SPIKE.seated,SPIKE.contact+Math.floor(age*42));
  const glint=(age*.83+Math.abs(x)*.013)%1;
  return glint<.17 ? SPIKE.gleam+Math.floor(glint*22) : SPIKE.seated;
}
