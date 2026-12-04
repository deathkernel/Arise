/**
 * Educational simplified physiology utilities.
 * Not medical assessment, diagnosis, treatment or personalised exercise prescription.
 */
export function calculateBmi(input:{massKg:number;heightMeters:number}):number {
  const {massKg,heightMeters}=input;
  if(!Number.isFinite(massKg)||massKg<=0)throw new RangeError("Mass must be positive.");
  if(!Number.isFinite(heightMeters)||heightMeters<=0)throw new RangeError("Height must be positive.");
  return massKg/(heightMeters*heightMeters);
}
export type TrainingLoadEntry=Readonly<{durationMinutes:number;perceivedExertion:number}>;
/** Session load = duration in minutes × self-reported exertion from 0 to 10. */
export function sessionLoad(entry:TrainingLoadEntry):number {
  if(!Number.isFinite(entry.durationMinutes)||entry.durationMinutes<0)throw new RangeError("Duration must be non-negative.");
  if(!Number.isFinite(entry.perceivedExertion)||entry.perceivedExertion<0||entry.perceivedExertion>10)throw new RangeError("Exertion must be in the 0–10 range.");
  return entry.durationMinutes*entry.perceivedExertion;
}
export function weeklyTrainingLoad(entries:readonly TrainingLoadEntry[]):number {
  return entries.reduce((sum,entry)=>sum+sessionLoad(entry),0);
}
