import type { Object3D } from "three";
import type { Material, Mesh, Texture } from "three";

// Tears down the parsed GLB scene: geometries, materials and their textures. Required
// because React Strict Mode mounts the stage twice in development.
export const disposeModel = (root: Object3D): void => {
  root.traverse((node) => {
    const mesh = node as Mesh;
    if (!mesh.isMesh) return;
    mesh.geometry.dispose();
    const materials: Material[] = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (const material of materials) {
      for (const value of Object.values(material)) {
        const texture = value as Texture;
        if (texture && typeof texture === "object" && "isTexture" in texture && texture.isTexture) {
          texture.dispose();
        }
      }
      material.dispose();
    }
  });
};
