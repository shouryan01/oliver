// canvas-mock.ts — Turbopack alias target for react-pdf's optional canvas import
// react-pdf uses canvas only for server-side rendering; in the browser it's not needed.
const canvas = undefined;
export default canvas;
