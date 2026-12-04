export type SummaryStatistics = Readonly<{count:number;mean:number;median:number;variance:number;standardDeviation:number;minimum:number;maximum:number}>;
function validate(xs: readonly number[]):void { if(xs.length===0)throw new RangeError("At least one value is required.");if(!xs.every(Number.isFinite))throw new TypeError("Values must be finite."); }
export function mean(xs: readonly number[]):number { validate(xs);return xs.reduce((s,x)=>s+x,0)/xs.length; }
export function median(xs: readonly number[]):number {
  validate(xs);const a=[...xs].sort((x,y)=>x-y);const i=Math.floor(a.length/2);
  return a.length%2===0?(a[i-1]+a[i])/2:a[i];
}
export function populationVariance(xs: readonly number[]):number { const m=mean(xs);return xs.reduce((s,x)=>s+(x-m)**2,0)/xs.length; }
export function sampleVariance(xs: readonly number[]):number { validate(xs);if(xs.length<2)throw new RangeError("Sample variance requires at least two values.");const m=mean(xs);return xs.reduce((s,x)=>s+(x-m)**2,0)/(xs.length-1); }
export function summarize(xs: readonly number[]):SummaryStatistics {
  validate(xs);const v=populationVariance(xs);
  return {count:xs.length,mean:mean(xs),median:median(xs),variance:v,standardDeviation:Math.sqrt(v),minimum:Math.min(...xs),maximum:Math.max(...xs)};
}
