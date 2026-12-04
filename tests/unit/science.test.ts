import {describe,expect,it} from "vitest";
import {add,magnitude,normalize} from "@/science/math/vector";
import {mean,median,summarize} from "@/science/math/statistics";
import {convert,toSI} from "@/science/physics/units";
import {constantAcceleration} from "@/science/physics/kinematics";
import {calculateBmi,sessionLoad} from "@/science/biology/physiology";
describe("mathematics",()=>{
 it("calculates vector operations",()=>{expect(add({x:1,y:2,z:3},{x:2,y:1,z:0})).toEqual({x:3,y:3,z:3});expect(magnitude({x:3,y:4,z:0})).toBe(5);expect(magnitude(normalize({x:0,y:3,z:4}))).toBeCloseTo(1);});
 it("summarizes observations",()=>{expect(mean([1,2,3,4])).toBe(2.5);expect(median([1,2,3,4])).toBe(2.5);expect(summarize([1,2,3]).standardDeviation).toBeCloseTo(Math.sqrt(2/3));expect(()=>mean([])).toThrow();});
});
describe("physics",()=>{
 it("converts compatible units",()=>{expect(convert(36,"km/h","m/s")).toBeCloseTo(10);expect(toSI({value:1,unit:"km",dimension:"length"})).toBe(1000);expect(()=>convert(1,"kg","m")).toThrow();});
 it("solves constant acceleration",()=>{const r=constantAcceleration({initialVelocity:{value:0,unit:"m/s",dimension:"speed"},acceleration:{value:2,unit:"m/s^2",dimension:"acceleration"},elapsedTime:{value:3,unit:"s",dimension:"time"}});expect(r.displacementMeters).toBe(9);expect(r.finalVelocityMetersPerSecond).toBe(6);});
});
describe("human biology educational helpers",()=>{
 it("calculates a mathematical BMI ratio",()=>expect(calculateBmi({massKg:60,heightMeters:1.5})).toBeCloseTo(26.6667,3));
 it("validates training-load inputs",()=>{expect(sessionLoad({durationMinutes:30,perceivedExertion:5})).toBe(150);expect(()=>sessionLoad({durationMinutes:-2,perceivedExertion:5})).toThrow();});
});
