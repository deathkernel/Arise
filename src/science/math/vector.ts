export type Vector3 = Readonly<{ x: number; y: number; z: number }>;
function valid(v: Vector3): void {
  if (![v.x,v.y,v.z].every(Number.isFinite)) throw new TypeError("Vector values must be finite.");
}
export function add(a: Vector3,b: Vector3): Vector3 { valid(a);valid(b);return {x:a.x+b.x,y:a.y+b.y,z:a.z+b.z}; }
export function subtract(a: Vector3,b: Vector3): Vector3 { valid(a);valid(b);return {x:a.x-b.x,y:a.y-b.y,z:a.z-b.z}; }
export function scale(v: Vector3,k: number): Vector3 { valid(v);if(!Number.isFinite(k))throw new TypeError("Scale must be finite.");return {x:v.x*k,y:v.y*k,z:v.z*k}; }
export function dot(a: Vector3,b: Vector3): number { valid(a);valid(b);return a.x*b.x+a.y*b.y+a.z*b.z; }
export function magnitude(v: Vector3): number { return Math.sqrt(dot(v,v)); }
export function normalize(v: Vector3): Vector3 { const m=magnitude(v);if(m===0)throw new RangeError("Zero vector cannot be normalized.");return scale(v,1/m); }
export function cross(a: Vector3,b: Vector3): Vector3 {
  valid(a);valid(b);
  return {x:a.y*b.z-a.z*b.y,y:a.z*b.x-a.x*b.z,z:a.x*b.y-a.y*b.x};
}
