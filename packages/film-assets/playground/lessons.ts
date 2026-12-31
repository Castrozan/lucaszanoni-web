export type Lesson = { id: string; name: string; girl: boolean; hint: string; code: string };

export const LESSONS: Lesson[] = [
  {
    id: "shapes", name: "Shapes", girl: false,
    hint: "Everything starts here: a shape, a material, a light and a camera. Try another colour, or make the ball jump faster than 3.",
    code: `const ball = new THREE.Mesh(
  new THREE.SphereGeometry(0.8, 48, 32),
  new THREE.MeshStandardMaterial({ color: "#ff7a59" })
);
scene.add(ball);

const lamp = new THREE.DirectionalLight("#ffffff", 3);
lamp.position.set(-2, 4, 3);
scene.add(lamp);
scene.add(new THREE.AmbientLight("#8fa4ff", 1));

camera.position.set(0, 0.6, 5);
camera.lookAt(0, 0, 0);

animate((time) => {
  ball.position.y = Math.abs(Math.sin(time * 3)) - 0.4;
});
`,
  },
  {
    id: "colour", name: "Her colours", girl: true,
    hint: "Click a colour square and pick. Her moves are the ones from the film.",
    code: `girl.colours.hair.set("#c6b9d9");
girl.colours.hairTips.set("#9c89bd");
girl.colours.dress.set("#3aa583");
girl.colours.underskirt.set("#b4ead8");
girl.colours.silk.set("#f3f0f8");
girl.colours.gold.set("#e6bb4c");

animate((time) => {
  girl.pose(moment(time % 8));
});
`,
  },
  {
    id: "light", name: "Light and camera", girl: true,
    hint: "Hold Option and drag a number. Move the sun's first number from -3 to 3 and watch the shade cross her.",
    code: `sun.position.set(-3, 4, 4);
sun.color.set("#ffe2b8");
sun.intensity = 3;

sky.color.set("#ffffff");
sky.intensity = 1;

scene.background.set("#b9bccb");
floor.material.color.set("#8fae8b");

camera.fov = 26;
camera.position.set(0.3, 1.2, 5.2);
camera.lookAt(0, 1, 0);
`,
  },
  {
    id: "pose", name: "Her pose", girl: true,
    hint: "Each wrist is a point in metres: across, up, forward. The arm bends itself to reach it. Raise 1.46 to 1.7, or swap peaceSign for openHand or fist.",
    code: `camera.position.set(0.1, 1.35, 3.4);
camera.lookAt(0.05, 1.25, 0);

girl.pose({
  left: {
    wrist: new THREE.Vector3(0.2, 1.46, 0.2),
    pole: new THREE.Vector3(0.62, -0.78, 0.1),
    fingers: new THREE.Vector3(0.1, 1, 0),
    hand: peaceSign
  },
  head: turned(0.05, 0.05, -0.12),
  mood: { smile: 1, closed: 0, mouth: 0.3, blush: 0.6 }
});
`,
  },
  {
    id: "movement", name: "Movement", girl: true,
    hint: "Movement is two poses and a number, k, that slides from 0 to 1. Change 1.3, the seconds the slide takes, or 7.2, the speed of the wave.",
    code: `const waving = new THREE.Vector3(0.335, 1.56, 0.15);
const posing = new THREE.Vector3(0.2, 1.46, 0.2);

camera.position.set(0.1, 1.35, 3.4);
camera.lookAt(0.05, 1.25, 0);

animate((time) => {
  const t = time % 6;
  const k = THREE.MathUtils.smoothstep(t, 2, 2 + 1.3);
  const swing = Math.sin(t * 7.2) * (1 - k);

  const wrist = new THREE.Vector3().lerpVectors(waving, posing, k);
  wrist.x += 0.07 * swing;

  girl.pose({
    left: {
      wrist: wrist,
      fingers: new THREE.Vector3(0.1 + 0.34 * swing, 1, 0),
      hand: blend(openHand, peaceSign, k)
    },
    head: turned(0.05, 0.05 * k, -0.12 * k),
    mood: { smile: 0.75 + 0.25 * k }
  });
});
`,
  },
  {
    id: "inside", name: "Inside her", girl: true,
    hint: "The coloured lines are her bones. Code turns the bones, and everything she is made of follows. Change a false to true to put a part back.",
    code: `girl.parts.hair.visible = false;
girl.parts.staff.visible = false;

scene.add(new THREE.SkeletonHelper(girl.bones));

animate((time) => {
  girl.pose(moment(time % 8));
});
`,
  },
];
