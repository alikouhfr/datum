import { Box3, Vector3 } from "three";
import type { Mesh, Object3D } from "three";

export type StageBounds = {
  center: [number, number, number];
  size: [number, number, number];
  minY: number;
  maxY: number;
};

// Bounds of the building itself: site nodes (Site_*) are context and must not stretch the
// framing box, or the camera pulls back until the building is a dot in the street.
export const boundsOf = (root: Object3D, ignore: RegExp = /^Site_/): StageBounds => {
  root.updateWorldMatrix(true, true);
  const box = new Box3();
  const visit = (node: Object3D, hidden: boolean): void => {
    const skip = hidden || ignore.test(node.name);
    if (!skip) {
      const mesh = node as Mesh;
      if (mesh.isMesh && mesh.geometry) {
        if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox();
        const local = mesh.geometry.boundingBox;
        if (local) box.union(local.clone().applyMatrix4(mesh.matrixWorld));
      }
    }
    for (const child of node.children) visit(child, skip);
  };
  visit(root, false);

  const center = new Vector3();
  const size = new Vector3();
  box.getCenter(center);
  box.getSize(size);
  return {
    center: [center.x, center.y, center.z],
    size: [size.x, size.y, size.z],
    minY: box.min.y,
    maxY: box.max.y,
  };
};
