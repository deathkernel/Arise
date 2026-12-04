import { appendDomainEvent } from "@/system/events/event-ledger";
import { ariseDb } from "@/storage/database";
import { assignDailyWorkout, type DailyWorkoutQuest, type WorkoutAssignment, type WorkoutExercise } from "@/system/workout/workout-engine";
type Payload = { questId?: string; exerciseId?: string; completed?: boolean; kind?: string; reps?: number; minutes?: number };
const payload = (value: unknown): Payload => value && typeof value === "object" ? value as Payload : {};
export interface WorkoutProgress { completedExerciseIds: string[]; questCompleted: boolean; stats: { completedWorkouts: number; completedExercises: number; totalReps: number; totalWalkingMinutes: number } }
function summarize(events: {type:string;payload:unknown}[], questId?: string): WorkoutProgress {
 const exerciseEvents=events.filter(e=>e.type==="workout.exercise_completed");
 const completedExerciseIds=questId?exerciseEvents.filter(e=>payload(e.payload).questId===questId).map(e=>payload(e.payload).exerciseId).filter((v):v is string=>Boolean(v)):[];
 const questCompleted=questId?events.some(e=>e.type==="workout.quest_completed"&&payload(e.payload).questId===questId):false;
 return {completedExerciseIds,questCompleted,stats:{completedWorkouts:events.filter(e=>e.type==="workout.quest_completed"&&payload(e.payload).completed===true&&payload(e.payload).kind==="training").length,completedExercises:exerciseEvents.length,totalReps:exerciseEvents.reduce((n,e)=>n+(payload(e.payload).reps??0),0),totalWalkingMinutes:exerciseEvents.reduce((n,e)=>n+(payload(e.payload).minutes??0),0)}};
}
export async function ensureDailyWorkoutQuest(now=new Date().toISOString()):Promise<WorkoutAssignment>{
 return ariseDb.transaction("rw",ariseDb.profiles,ariseDb.events,async()=>{
  const profile=await ariseDb.profiles.get("player");if(!profile)throw new Error("Player profile is not available.");
  if(profile.readiness==="blocked"||profile.readiness==="recovery")throw new Error("The system is on a safety/recovery hold. No workout can be assigned.");
  const history=await ariseDb.events.orderBy("sequence").toArray();
  const sessions=history.filter(e=>e.type==="workout.quest_completed"&&payload(e.payload).completed===true&&payload(e.payload).kind==="training").length;
  const assignment=assignDailyWorkout(profile.rank,profile.createdAt,sessions,now);if(assignment.kind!=="assigned")return assignment;
  if(!history.some(e=>e.type==="workout.quest_assigned"&&payload(e.payload).questId===assignment.quest.id)){
   const event=appendDomainEvent(history,{id:crypto.randomUUID(),type:"workout.quest_assigned",occurredAt:now,payload:{questId:assignment.quest.id,date:assignment.quest.date,rank:assignment.quest.rank,policyVersion:assignment.quest.policyVersion,kind:assignment.quest.kind,exercises:assignment.quest.exercises}}).at(-1)!;
   await ariseDb.events.add(event);
  }return assignment;
 });
}
export async function getWorkoutProgress(questId?:string):Promise<WorkoutProgress>{return summarize(await ariseDb.events.orderBy("sequence").toArray(),questId);}
export async function completeWorkoutExercise(quest:DailyWorkoutQuest,exercise:WorkoutExercise,now=new Date().toISOString()):Promise<WorkoutProgress>{
 return ariseDb.transaction("rw",ariseDb.profiles,ariseDb.events,async()=>{
  const profile=await ariseDb.profiles.get("player");if(!profile)throw new Error("Player profile is not available.");
  if(profile.readiness==="blocked"||profile.readiness==="recovery")throw new Error("Training is paused by the system.");
  if(quest.kind!=="training"||!quest.exercises.some(x=>x.id===exercise.id))throw new Error("This is not an exercise in today's quest.");
  const history=await ariseDb.events.orderBy("sequence").toArray();
  if(!history.some(e=>e.type==="workout.quest_assigned"&&payload(e.payload).questId===quest.id))throw new Error("This quest was not assigned by ARISE.");
  if(history.some(e=>e.type==="workout.exercise_completed"&&payload(e.payload).questId===quest.id&&payload(e.payload).exerciseId===exercise.id))return summarize(history,quest.id);
  const ev=appendDomainEvent(history,{id:crypto.randomUUID(),type:"workout.exercise_completed",occurredAt:now,payload:{questId:quest.id,exerciseId:exercise.id,reps:exercise.unit==="reps"?exercise.target:0,minutes:exercise.unit==="minutes"?exercise.target:0}}).at(-1)!;
  await ariseDb.events.add(ev);const updated=[...history,ev];
  const ids=updated.filter(e=>e.type==="workout.exercise_completed"&&payload(e.payload).questId===quest.id).map(e=>payload(e.payload).exerciseId);
  if(quest.exercises.every(x=>ids.includes(x.id))&&!updated.some(e=>e.type==="workout.quest_completed"&&payload(e.payload).questId===quest.id)){
   const done=appendDomainEvent(updated,{id:crypto.randomUUID(),type:"workout.quest_completed",occurredAt:now,payload:{questId:quest.id,date:quest.date,rank:quest.rank,policyVersion:quest.policyVersion,kind:"training",completed:true}}).at(-1)!;await ariseDb.events.add(done);updated.push(done);
  }return summarize(updated,quest.id);
 });
}
export async function completeRecoveryDay(quest:DailyWorkoutQuest,now=new Date().toISOString()):Promise<void>{
 await ariseDb.transaction("rw",ariseDb.profiles,ariseDb.events,async()=>{
  const profile=await ariseDb.profiles.get("player");if(!profile)throw new Error("Player profile is not available.");
  const history=await ariseDb.events.orderBy("sequence").toArray();
  if(quest.kind!=="recovery"||!history.some(e=>e.type==="workout.quest_assigned"&&payload(e.payload).questId===quest.id))throw new Error("This recovery day was not assigned by ARISE.");
  if(history.some(e=>e.type==="workout.quest_completed"&&payload(e.payload).questId===quest.id))return;
  const done=appendDomainEvent(history,{id:crypto.randomUUID(),type:"workout.quest_completed",occurredAt:now,payload:{questId:quest.id,date:quest.date,rank:quest.rank,policyVersion:quest.policyVersion,kind:"recovery",completed:true}}).at(-1)!;await ariseDb.events.add(done);
 });
}
export async function pauseWorkoutForSafety(reason:"pain_or_discomfort"|"dizziness_or_illness",now=new Date().toISOString()):Promise<void>{
 await ariseDb.transaction("rw",ariseDb.profiles,ariseDb.events,async()=>{
  const profile=await ariseDb.profiles.get("player");if(!profile)throw new Error("Player profile is not available.");
  const history=await ariseDb.events.orderBy("sequence").toArray();
  const event=appendDomainEvent(history,{id:crypto.randomUUID(),type:"workout.safety_hold",occurredAt:now,payload:{reason,source:"player_safety_report"}}).at(-1)!;
  await ariseDb.profiles.update("player",{readiness:"blocked"});await ariseDb.events.add(event);
 });
}
