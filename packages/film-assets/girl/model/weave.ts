import { BufferAttribute, BufferGeometry, Color, Mesh, Uint32BufferAttribute } from "three";
import { Stamp } from "../../pilot/models/sculpt";

export type Dye = (u: number, v: number, out: Color) => void;
export type Print = (u: number, v: number) => [number, number];

type Cloth = { position: Float32Array; normal: Float32Array; uv: Float32Array; color: Float32Array };

export class Weave {
  private position: number[] = [];
  private normal: number[] = [];
  private uv: number[] = [];
  private color: number[] = [];
  private index: number[] = [];
  private cloth?: Cloth;
  private at = 0;
  private corners = 0;
  private painting = true;
  private readonly shade = new Color();
  readonly mesh = new Mesh(new BufferGeometry());

  constructor(name: string) {
    this.mesh.name = name;
    this.mesh.frustumCulled = false;
  }

  repaint(): void { this.painting = true; }

  add(s: Stamp, dye: Color | Dye, alpha: number, print: Print = () => [-1, -1]): void {
    const { cloth, shade } = this, n = s.position.length / 3;
    if (cloth === undefined) {
      const base = this.position.length / 3;
      for (let i = 0; i < n * 3; i++) { this.position.push(s.position[i]); this.normal.push(s.normal[i]); }
      for (let i = 0; i < n; i++) {
        const u = s.uv[i * 2], v = s.uv[i * 2 + 1];
        if (dye instanceof Color) shade.copy(dye); else dye(u, v, shade);
        this.color.push(shade.r, shade.g, shade.b, alpha);
        this.uv.push(...print(u, v));
      }
      for (const i of s.index) this.index.push(base + i);
      return;
    }
    if ((this.at + n) * 3 > cloth.position.length) throw new Error(`${this.mesh.name} changed its triangles between frames`);
    cloth.position.set(s.position, this.at * 3);
    cloth.normal.set(s.normal, this.at * 3);
    if (this.painting) for (let i = 0, c = this.at * 4; i < n; i++) {
      if (dye instanceof Color) shade.copy(dye); else dye(s.uv[i * 2], s.uv[i * 2 + 1], shade);
      cloth.color[c++] = shade.r; cloth.color[c++] = shade.g; cloth.color[c++] = shade.b; cloth.color[c++] = alpha;
    }
    this.at += n;
    this.corners += s.index.length;
  }

  flush(): void {
    const g = this.mesh.geometry;
    if (this.cloth === undefined) {
      this.cloth = { position: new Float32Array(this.position), normal: new Float32Array(this.normal), uv: new Float32Array(this.uv), color: new Float32Array(this.color) };
      g.setIndex(new Uint32BufferAttribute(this.index, 1));
      for (const [name, size] of [["position", 3], ["normal", 3], ["uv", 2], ["color", 4]] as const) g.setAttribute(name, new BufferAttribute(this.cloth[name], size));
      this.position = []; this.normal = []; this.uv = []; this.color = []; this.index = [];
    } else {
      if (this.at * 3 !== this.cloth.position.length || this.corners !== g.index!.count) throw new Error(`${this.mesh.name} changed its triangles between frames`);
      g.getAttribute("position").needsUpdate = true;
      g.getAttribute("normal").needsUpdate = true;
      if (this.painting) g.getAttribute("color").needsUpdate = true;
    }
    this.at = this.corners = 0;
    this.painting = false;
  }
}
