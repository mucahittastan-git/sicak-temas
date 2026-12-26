// Tüm ekranı kaplayan tek üçgen
import * as T from 'three';
const kam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-1, 3, 0, -1, -1, 0, 3, -1, 0], 3)); g.setAttribute('uv', new T.Float32BufferAttribute([0, 2, 0, 0, 2, 0], 2));
export class FullScreenQuad { constructor(m) { this.mesh = new T.Mesh(g, m); this.mesh.frustumCulled = false; } get material() { return this.mesh.material; } render(r) { r.render(this.mesh, kam); } }
