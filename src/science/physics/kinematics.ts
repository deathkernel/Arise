import {toSI,type Quantity} from "./units";
export type MotionResult=Readonly<{displacementMeters:number;finalVelocityMetersPerSecond:number}>;
/** Constant-acceleration equation. Inputs carry units; outputs use SI units. */
export function constantAcceleration(input:{initialVelocity:Quantity;acceleration:Quantity;elapsedTime:Quantity}):MotionResult {
  const {initialVelocity:uQ,acceleration:aQ,elapsedTime:tQ}=input;
  if(uQ.dimension!=="speed"||aQ.dimension!=="acceleration"||tQ.dimension!=="time")throw new TypeError("Expected speed, acceleration and time.");
  const u=toSI(uQ),a=toSI(aQ),t=toSI(tQ);if(t<0)throw new RangeError("Time cannot be negative.");
  return {displacementMeters:u*t+.5*a*t*t,finalVelocityMetersPerSecond:u+a*t};
}
export function kineticEnergy(mass:Quantity,velocity:Quantity):number {
  if(mass.dimension!=="mass"||velocity.dimension!=="speed")throw new TypeError("Expected mass and speed.");
  const m=toSI(mass),v=toSI(velocity);if(m<0)throw new RangeError("Mass cannot be negative.");
  return .5*m*v*v;
}
