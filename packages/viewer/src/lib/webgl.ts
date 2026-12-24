// Feature probe for WebGL on the current device. Lives in lib because component files
// hold only the component (constitution rule); PropertyViewer reads it during its lazy
// useState initialiser, which never runs on the server (viewer mounts ssr:false).
export const hasWebGl = (): boolean => {
  if (typeof document === "undefined") return false;
  try {
    const canvas = document.createElement("canvas");
    return Boolean(canvas.getContext("webgl2") ?? canvas.getContext("webgl"));
  } catch {
    return false;
  }
};
