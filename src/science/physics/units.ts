export type UnitDimension="length"|"time"|"mass"|"speed"|"acceleration"|"energy"|"force";
export type Quantity=Readonly<{value:number;unit:string;dimension:UnitDimension}>;
const SI:Record<string,{dimension:UnitDimension;factor:number}>={
  m:{dimension:"length",factor:1},km:{dimension:"length",factor:1000},cm:{dimension:"length",factor:.01},
  s:{dimension:"time",factor:1},min:{dimension:"time",factor:60},h:{dimension:"time",factor:3600},
  kg:{dimension:"mass",factor:1},g:{dimension:"mass",factor:.001},
  "m/s":{dimension:"speed",factor:1},"km/h":{dimension:"speed",factor:1/3.6},
  "m/s^2":{dimension:"acceleration",factor:1},J:{dimension:"energy",factor:1},kJ:{dimension:"energy",factor:1000},N:{dimension:"force",factor:1}
};
export function toSI(q:Quantity):number {
  if(!Number.isFinite(q.value))throw new TypeError("Quantity must be finite.");
  const u=SI[q.unit];if(!u||u.dimension!==q.dimension)throw new TypeError("Unit and dimension do not match.");
  return q.value*u.factor;
}
export function convert(value:number,from:string,to:string):number {
  const a=SI[from],b=SI[to];if(!a||!b||a.dimension!==b.dimension)throw new TypeError("Units must share a known dimension.");
  if(!Number.isFinite(value))throw new TypeError("Value must be finite.");
  return value*a.factor/b.factor;
}
