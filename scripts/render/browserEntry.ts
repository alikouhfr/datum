// Browser entry bundled by scripts/model-process.ts for the headless still renderer.
// Exposes the shared plain-three renderer on window for the harness page.
import { renderStill } from "../../packages/viewer/src/render/renderStill";

const bridge = window as unknown as { __datumRenderStill?: typeof renderStill };
bridge.__datumRenderStill = renderStill;
