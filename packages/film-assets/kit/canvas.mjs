export function createCanvas(width, height) {
  const surface = document.createElement("canvas");
  surface.width = width;
  surface.height = height;
  return surface;
}

const steps = [createCanvas(120, 68), createCanvas(40, 23)];

export function drawSoft(context, surface) {
  const { width, height } = context.canvas;
  let from = surface;
  for (const step of [...steps, steps[0]]) {
    const small = step.getContext("2d");
    small.imageSmoothingQuality = "high";
    small.drawImage(from, 0, 0, step.width, step.height);
    from = step;
  }
  context.imageSmoothingQuality = "high";
  context.drawImage(from, 0, 0, width, height);
}
