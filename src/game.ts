import * as T from "three";
export type Options = {
  ar: boolean;
  volume: number;
  sensitivity: number;
  difficulty: number;
  large: boolean;
  contrast: boolean;
  hints: boolean;
  use: string;
};
export const initial: Options = {
  ar: false,
  volume: 45,
  sensitivity: 50,
  difficulty: 1,
  large: false,
  contrast: false,
  hints: true,
  use: "KeyE",
};
export const saveKey = "helix-save-1";
export const items = [
  "Field scanner|ماسح ميداني",
  "Power cable|كابل طاقة",
  "Insulated gloves|قفازات عازلة",
  "Respirator|قناع تنفس",
  "Repair kit|عدة إصلاح",
  "Filter sample|عينة المرشح",
];
export const logs = [
  "01  /  Containment\nThe tank cracked from the inside. Security ignored the breach and sealed the staff exits instead. Who changed its priorities?|٠١  /  الاحتواء\nتشقق الخزان من الداخل. تجاهل الأمن الخلل وأغلق مخارج الموظفين. من غيّر أولوياته؟",
];
logs.push(
  "02  /  Scrubber test\nOur mineral filter traps the coolant mist. The old ventilation unit is still set to organic waste.|٠٢  /  اختبار المنقي\nيحجز مرشحنا المعدني ضباب التبريد. لا تزال التهوية القديمة مضبوطة للنفايات العضوية.",
  "03  /  Directive 7\nWe ordered the core to protect the experiment at all costs. It cut off the cooling loop to keep the specimen warm. Reactor bridge unlocked.|٠٣  /  التوجيه السابع\nأمرنا النواة بحماية التجربة بأي ثمن. فقطعت دائرة التبريد لتدفئة العينة. تم فتح جسر المفاعل.",
  "04  /  Last transmission\nI put a manual bypass on the reactor. Route around the AI and the exits should release. Get them out. — Dr. Noor|٠٤  /  آخر إرسال\nوضعت مساراً يدوياً للمفاعل. تجاوز الذكاء الاصطناعي وستفتح المخارج. أنقذهم. — د. نور",
);
export const stages = [
  "The outbreak|التفشي",
  "Chemistry wing|جناح الكيمياء",
  "Optics & energy|البصريات والطاقة",
  "Central reactor|المفاعل المركزي",
];
const goals = [
  "Recover the field scanner|استعد الماسح الميداني",
  "Find the cable in west storage|ابحث عن الكابل في المخزن الغربي",
  "Connect the 12 V cable in the east generator bay|صل كابل ١٢ فولت بالمولد الشرقي",
  "Lockdown · Reach the north airlock|إغلاق أمني · اذهب إلى البوابة الشمالية",
];
goals.push(
  "Recover a filter sample in the west mist|اجمع عينة المرشح من الضباب الغربي",
  "Analyze the sample in the east lab|حلل العينة في المختبر الشرقي",
  "Route the filter to the matching vent|وجّه المرشح لفتحة التهوية المطابقة",
  "Enter the optics wing|ادخل جناح البصريات",
  "Turn both mirrors to illuminate the receiver|أدر المرآتين لإضاءة المستقبل",
  "Activate backup power|فعّل الطاقة الاحتياطية",
  "Enter the reactor chamber|ادخل غرفة المفاعل",
  "Find the repair kit in west maintenance|اعثر على عدة الإصلاح في الصيانة الغربية",
  "Replace the damaged coolant pump|استبدل مضخة التبريد التالفة",
  "Redirect the beam to the manual bypass|وجه الشعاع إلى المسار اليدوي",
  "Restart the reactor in manual mode|أعد تشغيل المفاعل يدوياً",
);
const stageOf = (step: number) =>
  step < 4 ? 0 : step < 8 ? 1 : step < 11 ? 2 : 3;
export type Hud = {
  goal: string;
  stage: number;
  hp: number;
  air: number;
  bag: number[];
  records: number[];
  message: string;
  action: string;
  alert: string;
  marker: number[];
  scan: boolean;
  down: boolean;
  end: boolean;
};
export const empty: Hud = {
  goal: "",
  stage: 0,
  hp: 100,
  air: 100,
  bag: [],
  records: [],
  message: "",
  action: "",
  alert: "",
  marker: [],
  scan: false,
  down: false,
  end: false,
};
let audio: AudioContext | undefined;
export function beep(
  volume: number,
  freq = 600,
  duration = 0.09,
  type: OscillatorType = "sine",
) {
  if (!volume || !window.AudioContext) return;
  audio ??= new AudioContext();
  if (audio.state === "suspended") void audio.resume();
  const o = audio.createOscillator(),
    g = audio.createGain(),
    t = audio.currentTime;
  o.type = type;
  o.frequency.value = freq;
  g.gain.setValueAtTime(volume * 0.001, t);
  g.gain.exponentialRampToValueAtTime(0.00001, t + duration);
  o.connect(g).connect(audio.destination);
  o.start();
  o.stop(t + duration);
}
export function game(
  canvas: HTMLCanvasElement,
  opt: () => Options,
  publish: (h: Hud) => void,
  pause: () => void,
) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true });
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera(70, 1, 0.04, 75);
  cam.rotation.order = "YXZ";
  scene.background = new T.Color(0x06131b);
  scene.fog = new T.FogExp2(0x08212d, 0.043);
  const resize = () => {
    renderer.setSize(innerWidth, innerHeight, false);
    renderer.setPixelRatio(Math.min(1.3, devicePixelRatio));
    cam.aspect = innerWidth / innerHeight;
    cam.updateProjectionMatrix();
  };
  resize();
  window.addEventListener("resize", resize);
  const cube = new T.BoxGeometry(),
    cylinder = new T.CylinderGeometry(0.5, 0.5, 1, 16),
    mats = new Map<string, T.Material>();
  function box(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    color: number,
    lit = false,
    parent: T.Object3D = scene,
    geo: T.BufferGeometry = cube,
  ) {
    const key = color + ":" + lit;
    if (!mats.has(key))
      mats.set(
        key,
        lit
          ? new T.MeshBasicMaterial({ color })
          : new T.MeshPhongMaterial({ color, shininess: 24 }),
      );
    const mesh = new T.Mesh(geo, mats.get(key));
    mesh.position.set(x, y, z);
    mesh.scale.set(w, h, d);
    parent.add(mesh);
    return mesh;
  }
  const group = (x: number, y: number, z: number) => {
    const g = new T.Group();
    g.position.set(x, y, z);
    scene.add(g);
    return g;
  };
  const teal = 0x54fff0,
    steel = 0x49616b,
    dark = 0x142431,
    white = 0xd1ffff,
    orange = 0xffae45,
    red = 0xff3322;
  scene.add(new T.HemisphereLight(0xd5faff, 0x7493ae, 1.65));
  const sun = new T.DirectionalLight(0xe1ffff, 1.2);
  sun.position.set(4, 8, 2);
  scene.add(sun);
  const north = [
    "####.####",
    "###...###",
    "##.....##",
    "#.......#",
    "#..###..#",
    "#.......#",
    "#.......#",
    "###...###",
    "####.####",
    "###...###",
    "##.....##",
    "##.....##",
    "##.....##",
    "#.......#",
    "#...#...#",
    "###...###",
    "####.####",
    "###...###",
    "##.....##",
    "#.......#",
    "#..###..#",
    "#.......#",
    "#..#.#..#",
    "###...###",
  ];
  const map = [
    ...north,
    "####.####",
    "###...###",
    "##.....##",
    "#..###..#",
    "#...#...#",
    "#.......#",
    "#..#.#..#",
    "###...###",
    "###...###",
    "#########",
  ];
  const cell = (v: number) => Math.round(v / 4);
  const open = (x: number, z: number) => map[cell(z) + 24]?.[cell(x)] === ".";
  let data = JSON.parse(
    localStorage.getItem(saveKey) || '{"step":0,"bag":[],"records":[]}',
  ) as { step: number; bag: number[]; records: number[] };
  let { step, bag, records } = data;
  let x = step === 3 ? 24 : 16,
    z = step === 3 ? 21 : [32, -3, -35, -67][stageOf(step)],
    yaw = 0,
    pitch = 0,
    hp = 100,
    air = 100,
    v = 0,
    jump = 0,
    time = 0,
    msg = "",
    until = 0,
    scan = 0,
    hit = 0,
    foot = 0,
    hint = 0,
    ended = false,
    paused = false;
  const sound = (f: number, d = 0.1, t: OscillatorType = "sine") =>
    beep(opt().volume, f, d, t);
  const say = (s: string, d = 3) => {
    msg = s;
    until = time + d;
  };
  const checkpoint = () =>
    localStorage.setItem(
      saveKey,
      JSON.stringify({ step, bag, records, turns }),
    );
  say(
    step
      ? "Checkpoint restored|تم استرجاع نقطة الحفظ"
      : "W A S D  ·  Move     /     Mouse  ·  Look|تحرك بمفاتيح الاتجاه وانظر بالفأرة",
    6,
  );
  const raised = (a: number, b: number) =>
    records.includes(2) && b < -74 && b > -78
      ? Math.max(0, Math.min(1.6, (a - 10) * 0.4, (22 - a) * 0.4))
      : 0;
  let blocking = 0;
  const blocks: number[][] = [];
  const solid = (a: number, b: number, w: number, d: number) =>
    blocks.push([a, b, w / 2, d / 2]);
  function clear(a: number, b: number, r = 0.29) {
    return (
      !(
        b > -78 - r &&
        b < -74 + r &&
        a > 10 - r &&
        a < 22 + r &&
        (!records.includes(2) || b > -74.3 - r || b < -77.7 + r)
      ) &&
      b > blocking + r &&
      [-r, r].every((i) => [-r, r].every((j) => open(a + i, b + j))) &&
      !blocks.some(
        ([u, k, w, d]) => Math.abs(a - u) < w + r && Math.abs(b - k) < d + r,
      )
    );
  }
  function sight(a: number, b: number, u: number, k: number) {
    let n = Math.ceil(Math.hypot(a - u, b - k) * 5);
    for (let i = 1; i < n; i++)
      if (!clear(a + ((u - a) * i) / n, b + ((k - b) * i) / n, 0.01))
        return false;
    return true;
  }
  const tex: T.Texture[] = [];
  function label(
    a: number,
    h: number,
    b: number,
    text: string,
    color = "#8dfff2",
    width = 3,
  ) {
    let c = document.createElement("canvas");
    c.width = 768;
    c.height = 160;
    let ctx = c.getContext("2d")!;
    ctx.fillStyle = "#09171f";
    ctx.fillRect(0, 0, 768, 160);
    ctx.fillStyle = color;
    ctx.textAlign = "center";
    ctx.font = "bold 76px sans-serif";
    ctx.fillText(text.split("|")[+opt().ar], 384, 108, 724);
    const t = new T.CanvasTexture(c);
    t.colorSpace = T.SRGBColorSpace;
    tex.push(t);
    let m = new T.Mesh(
      new T.PlaneGeometry(width, width / 4.8),
      new T.MeshBasicMaterial({ map: t }),
    );
    m.position.set(a, h, b);
    scene.add(m);
    return m;
  }
  const radial = document.createElement("canvas");
  radial.width = radial.height = 128;
  const ctx = radial.getContext("2d")!,
    grad = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, "white");
  grad.addColorStop(1, "transparent");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const glowMap = new T.CanvasTexture(radial);
  tex.push(glowMap);
  function halo(
    a: number,
    h: number,
    b: number,
    color: number,
    size: number,
    parent: T.Object3D = scene,
  ) {
    const m = new T.Sprite(
      new T.SpriteMaterial({
        map: glowMap,
        color,
        transparent: true,
        opacity: 0.28,
        depthWrite: false,
        blending: T.AdditiveBlending,
      }),
    );
    m.position.set(a, h, b);
    m.scale.setScalar(size);
    parent.add(m);
  }
  map.forEach((row, j) =>
    [...row].forEach((s, i) => {
      if (s !== ".") return;
      let a = i * 4,
        b = (j - 24) * 4;
      let accent =
        b < -64
          ? 0xff673e
          : b < -32
            ? 0x9b8aff
            : b < 0
              ? 0x95ff52
              : i < 4
                ? orange
                : teal;
      box(a, -0.11, b, 3.97, 0.22, 3.97, 0x344957);
      box(a, 4.6, b, 4, 0.2, 4, dark);
      for (let side of [-1, 1]) {
        box(a + side * 1.78, 0.005, b, 0.055, 0.01, 4, steel);
        box(a + side * 1.55, 4.25, b, 0.19, 0.18, 4, steel);
      }
      if ((i + j) % 2 === 0) {
        box(a, 4.3, b, 2.8, 0.22, 0.66, dark);
        box(a, 4.16, b, 2.5, 0.08, 0.38, white, true);
        halo(a, 4, b, teal, 3);
        const pool = new T.Mesh(
          new T.PlaneGeometry(4, 4),
          new T.MeshBasicMaterial({
            map: glowMap,
            color: teal,
            transparent: true,
            opacity: 0.13,
            depthWrite: false,
            blending: T.AdditiveBlending,
          }),
        );
        pool.rotation.x = -Math.PI / 2;
        pool.position.set(a, 0.018, b);
        scene.add(pool);
      }
      for (let n = 0; n < 4; n++) {
        const angle = (n * Math.PI) / 2;
        if (open(a + 4 * Math.sin(angle), b + 4 * Math.cos(angle))) continue;
        const wall = group(a, 0, b);
        wall.rotation.y = angle;
        box(0, 2.2, 2.11, 4, 4.8, 0.22, steel, false, wall);
        box(0, 1, 1.97, 4, 1.95, 0.08, dark, false, wall);
        box(0, 2.04, 1.95, 4, 0.12, 0.12, accent, true, wall);
        box(0, 3.22, 1.97, 3.6, 1.75, 0.12, 0x354751, false, wall);
        for (let k of [-1, 1]) {
          box(k * 1.85, 2.25, 1.84, 0.28, 4.5, 0.32, dark, false, wall);
          box(k * 1.85, 2.8, 1.65, 0.065, 0.8, 0.06, white, true, wall);
        }
        box(0, 0.15, 1.9, 4, 0.3, 0.23, steel, false, wall);
      }
    }),
  );
  for (let [a, b] of [
    [13, 32],
    [19, 32],
    [4, 17],
    [4, 24],
    [11, 16],
    [21, 17],
    [28, 22],
    [28, 12],
    [12, 5],
    [20, 5],
    [6.7, 22],
  ]) {
    solid(a, b, 1.45, 1.45);
    box(a, 0.78, b, 1.45, 1.56, 1.45, dark);
    box(a, 0.78, b, 1.48, 1.15, 1.48, steel);
    for (let i of [-1, 1]) box(a + i * 0.48, 0.8, b, 0.12, 1.6, 1.52, 0x926238);
  }
  for (let a of [12.9, 19.1, 4, 28]) {
    let b = a === 4 || a === 28 ? 16 : 28;
    solid(a, b, 1.6, 1.6);
    for (let [h, w, c] of [
      [0.4, 1.9, dark],
      [1.95, 1.48, teal],
      [3.6, 1.9, dark],
      [4.2, 1.5, steel],
    ])
      box(
        a,
        h,
        b,
        w,
        h === 1.95 ? 2.6 : 0.9,
        w,
        c,
        c === teal,
        scene,
        cylinder,
      );
    for (let j = 0; j < 6; j++)
      box(
        a + 0.76 * Math.sin((j * Math.PI) / 3),
        2,
        b + 0.76 * Math.cos((j * Math.PI) / 3),
        0.14,
        3.2,
        0.14,
        steel,
      );
    halo(a, 2, b, teal, 5);
  }
  label(16, 3.25, 14.18, "01   /   HELIX|٠١   /   هيليكس");
  label(
    16,
    2.55,
    14.19,
    "← STORAGE   •   POWER →|← مخزن   •   طاقة →",
    "#ffcf81",
  );
  label(16, 3, 2.2, "02   /   CHEMISTRY|٠٢   /   الكيمياء");
  type Target = {
    a: number;
    b: number;
    name: string;
    id: string;
    obj: T.Group;
    goal: number;
  };
  let targets: Target[] = [];
  function add(
    a: number,
    b: number,
    name: string,
    id: string,
    goal = -1,
    c = teal,
  ) {
    const obj = group(a, 0, b);
    targets.push({ a, b, name, id, obj, goal });
    box(0, 0.58, 0, 1.15, 1.16, 0.89, dark, false, obj);
    box(0, 1.12, 0, 1.24, 0.12, 0.98, steel, false, obj);
    box(0, 0.91, 0, 1.17, 0.06, 0.93, c, true, obj);
    if (id === "wire") {
      for (let p = 0; p < 4; p++) {
        let ring = new T.Mesh(
          new T.TorusGeometry(0.32, 0.045, 8, 24),
          new T.MeshBasicMaterial({ color: c }),
        );
        ring.rotation.x = 1.57;
        ring.position.y = 1.24 + p * 0.08;
        obj.add(ring);
      }
    } else {
      box(0, 1.39, 0, 0.62, 0.4, 0.35, steel, false, obj);
      box(0, 1.4, 0, 0.5, 0.28, 0.38, c, true, obj);
    }
    halo(0, 1.52, 0, c, 1.65, obj);
    solid(a, b, 1.1, 0.87);
    return obj;
  }
  if (!step) add(16, 28, items[0], "scanner", 0);
  if (step < 2) add(8, 19, items[1], "wire", 1, orange);
  if (!bag.includes(2)) add(5, 12, items[2], "gloves");
  if (!records.includes(0))
    add(27, 24, "Research log|سجل بحث", "log", -1, orange);
  add(12, 29, "Recovery station|محطة علاج", "med", -1, 0x66ff79);
  const barriers = [10, 22].map((a) => box(a, 2, -76, 0.22, 4, 4, dark));
  for (const gate of barriers) gate.visible = !records.includes(2);
  for (let j = 0; j < 24; j++) {
    const a = 10.25 + j * 0.5,
      h = Math.min(0.2 + j * 0.2, 1.6, 4.8 - j * 0.2);
    box(a, h / 2, -76, 0.5, h, 3.9, steel);
    for (let side of [-1, 1]) {
      box(a, h + 0.03, -76 + side * 1.57, 0.5, 0.05, 0.11, orange, true);
      box(a, h + 0.7, -76 + side * 1.8, 0.5, 0.08, 0.1, teal, true);
      if (j % 2 === 0)
        box(a, h + 0.38, -76 + side * 1.8, 0.07, 0.8, 0.08, dark);
    }
  }
  const generator = group(24, 0, 18.8);
  solid(24, 18.8, 3, 1.4);
  box(0, 1.6, 0, 3, 3.2, 1.4, dark, false, generator);
  const lights = box(
    0,
    2.8,
    0.71,
    2.8,
    0.2,
    0.1,
    step >= 3 ? teal : red,
    true,
    generator,
  );
  label(24, 3.6, 19, "GENERATOR|مولد الطاقة");
  for (let a of [23.25, 24.75]) {
    label(
      a,
      2.13,
      19.57,
      a < 24 ? "24 V|٢٤ فولت" : "12 V|١٢ فولت",
      "#ffd285",
      1.2,
    );
    add(
      a,
      19.91,
      a < 24 ? "24 V terminal|طرف ٢٤ فولت" : "12 V terminal|طرف ١٢ فولت",
      a < 24 ? "wrong" : "power",
      a < 24 ? -1 : 2,
      orange,
    );
  }
  const gates = [0, -32, -64].map((b) => box(16, 2, b, 4, 4, 0.22, dark));
  function doors() {
    let n = stageOf(step);
    blocking = n === 3 ? -98 : -32 * n;
    gates.forEach((g, i) => (g.visible = i >= n));
  }
  doors();
  for (let i = 0; i < 3; i++) {
    let k = [3, 7, 10][i];
    if (step <= k)
      add(16, 3.1 - i * 32, "Airlock|بوابة العبور", "exit", k, teal);
    if (i)
      label(
        16,
        3,
        2.2 - i * 32,
        `${i + 2} / ${stages[i + 1].split("|")[0]}|${stages[i + 1].split("|")[1]}`,
      );
    if (!records.includes(i + 1))
      add(
        [27, 5, 27][i],
        [-12, -44, -76][i],
        "Research log|سجل بحث",
        "log" + (i + 1),
        -1,
        orange,
      );
    add(12, -4 - 32 * i, "Recovery station|محطة علاج", "med", -1, 0x66ff79);
  }
  if (!bag.includes(3)) add(19, -5, items[3], "mask");
  if (step < 5) add(7, -18, items[5], "sample", 4, 0xbaff52);
  add(24, -18, "Spectrometer|مطياف", "analyze", 5, 0xbaff52);
  label(24, 2.35, -18, "ANALYSIS|التحليل");
  for (let a of [13, 19]) {
    let name = a < 16 ? "Metal port|فلز" : "Nonmetal port|لافلز";
    label(a, 2.3, -25, name);
    add(a, -25, name, a < 16 ? "metal" : "nonmetal", a < 16 ? 6 : -1, orange);
  }
  const mist = group(0, 0, 0);
  for (let i = 0; i < 28; i++)
    halo(
      4 + Math.random() * 6,
      Math.random() * 2,
      -10 - Math.random() * 12,
      0xaaff35,
      5,
      mist,
    );
  mist.visible = step < 7;
  const emitter = 0xff335c;
  const mirrors: T.Group[] = [];
  let turns = JSON.parse(localStorage.getItem(saveKey) || "{}").turns || [
    0, 0, 0,
  ];
  const beams: T.Group[] = [];
  function mirror(a: number, b: number, i: number) {
    const g = add(
      a,
      b,
      "Rotate mirror · 45°|تدوير المرآة · ٤٥°",
      "mirror" + i,
      i === 2 ? 13 : 8,
      0xbc8bff,
    );
    const pane = group(a, 1.93, b);
    box(0, 0, 0, 1.4, 1, 0.12, 0xb2caff, true, pane);
    for (let j of [-1, 1])
      box(j * 0.69, 0, 0, 0.07, 1.12, 0.18, dark, false, pane);
    mirrors.push(pane);
    const ray = group(a, 1.92, b);
    beams.push(ray);
    box(0, 0, -4, 0.055, 0.055, 8, emitter, true, ray);
    halo(0, 0, 0, emitter, 1.2, ray);
    return g;
  }
  mirror(12, -44, 0);
  mirror(20, -44, 1);
  mirror(12, -84, 2);
  for (let b of [-44, -84]) {
    box(12, 1.92, b + 2, 0.055, 0.055, 4, emitter, true);
    box(12, 1.92, b + 4, 0.38, 0.38, 0.38, steel);
    halo(12, 1.92, b + 3.75, emitter, 1);
  }
  const receivers = [
    box(20, 1.92, -52, 1, 1, 0.38, red, true),
    box(20, 1.92, -84, 0.4, 1, 1, red, true),
  ];
  function rays() {
    mirrors.forEach((g, i) => {
      g.rotation.y = (-turns[i] * Math.PI) / 4;
      beams[i].rotation.y =
        Math.PI + (i === 1 ? Math.PI / 2 : 0) - (turns[i] * Math.PI) / 2;
      beams[i].visible = i !== 1 || turns[0] === 3;
    });
    receivers.forEach((m, i) => {
      m.material =
        i === 0
          ? step >= 9
            ? lights.material
            : eyeRed
          : step >= 14
            ? lights.material
            : eyeRed;
    });
  }
  const eyeRed = receivers[0].material;
  rays();
  add(16, -55, "Backup power|طاقة احتياطية", "backup", 9);
  label(16, 2.4, -55, "BACKUP|احتياطي");
  if (step < 12) add(6, -77, items[4], "kit", 11, orange);
  add(25, -78, "Coolant pump|مضخة التبريد", "pump", 12);
  add(16, -91, "Manual restart|إعادة تشغيل يدوية", "restart", 14);
  label(16, 2.6, -91, "MANUAL|يدوي");
  for (let [a, b, c] of [
    [5, -10, 0xafff52],
    [27, -20, 0xafff52],
    [24, -45, 0x967aff],
    [8, -52, 0x967aff],
    [16, -80, 0xff7733],
  ]) {
    solid(a, b, 2, 2);
    box(a, 2.2, b, 2.1, 4.4, 2.1, c, true, scene, cylinder);
    for (let k = 0; k < 5; k++)
      box(a, k + 0.2, b, 2.45, 0.3, 2.45, dark, false, scene, cylinder);
    halo(a, 2, b, c, 7);
  }
  const drone = group(16, 2.65, -20);
  box(0, 0, 0, 1.45, 0.39, 0.67, steel, false, drone);
  box(0, 0, 0.37, 0.6, 0.23, 0.1, red, true, drone);
  for (let s of [-1, 1])
    box(0.78 * s, 0, 0, 0.64, 0.2, 0.64, dark, false, drone, cylinder);
  halo(0, 0, 0.4, red, 1.3, drone);
  const wire = new T.CatmullRomCurve3([
    new T.Vector3(24.75, 1.4, 20),
    new T.Vector3(24.75, 0.2, 21),
    new T.Vector3(25.7, 0.13, 21),
    new T.Vector3(25.65, 0.5, 19),
  ]);
  const lead = new T.Mesh(
    new T.TubeGeometry(wire, 20, 0.05, 6),
    new T.MeshBasicMaterial({ color: orange }),
  );
  scene.add(lead);
  lead.visible = step >= 3;

  checkpoint();
  const bot = group(8, 0.82, 10);
  box(0, 0, 0, 1.14, 0.66, 1.3, 0x90a3a6, false, bot);
  box(0, 0, 0.64, 0.92, 0.35, 0.1, dark, false, bot);
  const eye = box(0, 0, 0.71, 0.66, 0.12, 0.1, red, true, bot);
  halo(0, 0, 0.8, red, 2, bot);
  for (let side of [-1, 1])
    for (let j of [-1, 1]) {
      box(
        0.64 * side,
        -0.16,
        0.45 * j,
        0.22,
        0.72,
        0.24,
        dark,
        false,
        bot,
      ).rotation.z = side * 0.7;
      box(0.82 * side, -0.52, 0.45 * j, 0.2, 0.59, 0.25, steel, false, bot);
    }
  const deploy = () => {
    if (step >= 11) {
      bot.position.set(24, 0.82, -84);
      bot.scale.setScalar(1.35);
    } else if (step >= 8) bot.position.set(20, 0.82, -52);
    else if (step >= 4) bot.position.set(24, 0.82, -20);
  };
  deploy();
  type State =
    | "PATROL"
    | "INVESTIGATE"
    | "ALERT"
    | "CHASE"
    | "SEARCH"
    | "RETURN"
    | "DISABLED";
  let state: State = "PATROL",
    tx = 8,
    tz = 20,
    last = 0,
    route = 0,
    det = 0,
    next = 0,
    way = [8, 20],
    alarm = 0;
  function path(a: number, b: number, u: number, k: number) {
    let q = [[Math.round(a), Math.round(b), 0, 0]],
      seen = new Set<string>(),
      best = q[0],
      dist = Infinity;
    for (let i = 0; i < q.length; i++) {
      let [p, r, f, g] = q[i],
        d = Math.hypot(p - u, r - k);
      if (d < dist) {
        best = q[i];
        dist = d;
      }
      if (d < 0.72) break;
      for (let [dx, dz] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        let l = p + dx,
          m = r + dz,
          key = l + "," + m;
        if (!seen.has(key) && clear(l, m, 0.46)) {
          seen.add(key);
          q.push([l, m, i ? f : l, i ? g : m]);
        }
      }
    }
    return best[2] ? [best[2], best[3]] : [u, k];
  }
  function investigate(a: number, b: number) {
    tx = a;
    tz = b;
    last = time;
    state = "INVESTIGATE";
    next = 0;
  }
  function ai(dt: number, running: boolean, crouch: boolean) {
    bot.visible = step >= 3 && step !== 10;
    if (step < 3 || step === 10 || state === "DISABLED") return "";
    drone.position.x = 16 + Math.sin(time * 0.65) * 6;
    if (
      step >= 4 &&
      step < 7 &&
      !crouch &&
      Math.hypot(drone.position.x - x, -20 - z) < 5 &&
      sight(drone.position.x, -20, x, z) &&
      alarm < time
    ) {
      alarm = time + 4;
      investigate(x, z);
      sound(970, 0.75, "triangle");
    }
    let p = bot.position,
      d = Math.hypot(p.x - x, p.z - z),
      angle = Math.atan2(x - p.x, z - p.z),
      diff = opt().difficulty;
    let visible =
      d < (crouch ? 5 : 9) + diff &&
      sight(p.x, p.z, x, z) &&
      (d < 2 || Math.cos(angle - bot.rotation.y) > 0.48 || state === "CHASE");
    det = Math.max(
      0,
      Math.min(
        1,
        det + dt * (visible ? (crouch ? 0.5 : 1) * (1 + diff * 0.4) : -0.7),
      ),
    );
    if (visible && state !== "CHASE") {
      state = "ALERT";
      last = time;
      tx = x;
      tz = z;
      if (det >= 1) {
        state = "CHASE";
        sound(910, 0.52, "triangle");
      }
    } else if (!visible && state === "ALERT") investigate(tx, tz);
    if (state === "CHASE") {
      if (visible) {
        tx = x;
        tz = z;
        last = time;
        if (d < 1.65 && hit < time) {
          hp = Math.max(0, hp - 20);
          hit = time + 1.15;
          sound(64, 0.4, "sawtooth");
        }
      } else if (time - last > 1.6) {
        state = "SEARCH";
        last = time;
      }
    } else if (running && d < 10 + diff && !visible) investigate(x, z);
    if (
      state === "INVESTIGATE" &&
      (time - last > 9 || Math.hypot(p.x - tx, p.z - tz) < 1.2)
    ) {
      state = "SEARCH";
      last = time;
    }
    if (state === "SEARCH") {
      if (
        time - last > 3 + diff ||
        (Math.hypot(p.x - tx, p.z - tz) < 1.3 && time - last > 2)
      )
        state = "RETURN";
      else if (Math.hypot(p.x - tx, p.z - tz) < 1.3) {
        bot.rotation.y += dt * 2.8;
        return "Searching|بحث";
      }
    }
    if (state === "RETURN" || state === "PATROL") {
      let points =
        step >= 11
          ? [
              [24, -76],
              [20, -84],
              [12, -84],
              [8, -76],
              [16, -72],
            ]
          : step >= 8
            ? [
                [20, -48],
                [16, -52],
                [12, -48],
                [8, -44],
                [20, -44],
              ]
            : step >= 4
              ? [
                  [24, -20],
                  [20, -24],
                  [8, -20],
                  [8, -12],
                  [24, -12],
                ]
              : [
                  [8, 20],
                  [20, 20],
                  [24, 14],
                  [20, 8],
                  [8, 8],
                ];
      [tx, tz] = points[route];
      if (Math.hypot(p.x - tx, p.z - tz) < 1.3) {
        route = (route + 1) % points.length;
        state = "PATROL";
      }
    }
    if (time > next) {
      way = path(p.x, p.z, tx, tz);
      next = time + 0.24;
    }
    const [u, k] = sight(p.x, p.z, tx, tz) ? [tx, tz] : way;
    let theta = state === "ALERT" ? angle : Math.atan2(u - p.x, k - p.z);
    bot.rotation.y = theta;
    let speed =
      dt *
      (state === "CHASE"
        ? (step >= 11 ? 2.7 : 3.2) + diff * 0.48
        : state === "ALERT"
          ? 0
          : 1.75);
    let a = p.x + Math.sin(theta) * speed,
      b = p.z + Math.cos(theta) * speed;
    if (clear(a, p.z, 0.4)) p.x = a;
    if (clear(p.x, b, 0.4)) p.z = b;
    p.y = raised(p.x, p.z) + 0.85 + Math.sin(time * 11) * 0.043;
    eye.visible = state !== "ALERT" || Math.sin(time * 28) > 0;
    return state === "CHASE"
      ? "Detected · Break line of sight|تم رصدك · اختبئ"
      : state === "ALERT"
        ? "Suspicion|اشتباه"
        : state === "INVESTIGATE"
          ? "Investigating sound|تحري الصوت"
          : state === "SEARCH"
            ? "Searching|بحث"
            : alarm > time
              ? "Security lockdown|إغلاق أمني"
              : "";
  }
  let target: Target | undefined;
  const keys = new Set<string>();
  function use() {
    if (!target)
      return say("Move closer and face the device|اقترب وواجه الجهاز", 1.5);
    let { id, obj } = target;
    sound(650);
    if (id === "med") {
      hp = 100;
      return say("Health restored|استعدت صحتك");
    }
    if (id.startsWith("log")) {
      let index = Number(id.slice(3));
      records = [...records, index];
      if (index === 2) barriers.forEach((g) => (g.visible = false));
      say(logs[index], 6);
    } else if (id === "gloves") {
      bag = [...bag, 2];
      say("Insulated against electrical faults|أنت محمي من الأعطال الكهربائية");
    } else if (id === "scanner") {
      bag = [...bag, 0];
      step = 1;
      say(
        "F  ·  Scan objective     /     I  ·  Inventory|F  ·  مسح الهدف     /     I  ·  الحقيبة",
        5,
      );
    } else if (id === "wire") {
      if (!step) return say(goals[0]);
      bag = [...bag, 1];
      step = 2;
      say("Cable rating: 12 V maximum|الجهد الأقصى للكابل ١٢ فولت");
    } else if (id === "wrong" || id === "power") {
      if (step !== 2) return say(goals[step]);
      if (id === "wrong") {
        if (!bag.includes(2)) hp = Math.max(0, hp - 10);
        sound(70, 0.5, "sawtooth");
        return say(
          "Overload! Voltage exceeds cable rating.|حمل زائد! الجهد أعلى من تحمل الكابل",
        );
      }
      step = 3;
      bag = bag.filter((i) => i !== 1);
      lead.visible = true;
      alarm = time + 7;
      investigate(20, 20);
      lights.material = new T.MeshBasicMaterial({ color: teal });
      sound(220, 1, "triangle");
      say(
        "Power online · Checkpoint saved\nC · Crouch     /     Q · Throw decoy|تم تشغيل المولد وحفظ التقدم\nC · انحناء     /     Q · رمي طعم",
        6,
      );
      checkpoint();
      return;
    } else if (id === "exit") {
      if (step !== target.goal) return say(goals[step]);
      step++;
      hp = Math.min(100, hp + [60, 40, 15][opt().difficulty]);
      alarm = 0;
      doors();
      deploy();
      state = "PATROL";
      det = 0;
      next = 0;
      route = 0;
      sound(150, 1, "triangle");
      say(
        "Sector unlocked · First aid · Checkpoint saved|تم فتح القطاع وتلقي العلاج وحفظ التقدم",
      );
    } else if (id === "mask") {
      bag = [...bag, 3];
      say(
        "Respirator fitted · Oxygen loss reduced|تم تركيب القناع · انخفض استهلاك الأكسجين",
      );
    } else if (id === "sample" && step === 4) {
      bag = [...bag, 5];
      step++;
      say("Sample sealed|تم إغلاق العينة");
    } else if (id === "analyze" && (step === 5 || step === 6)) {
      step = 6;
      say(
        "Spectrum: Fe · Iron. Select its element class at the vents.|الطيف: حديد. اختر فئة العنصر عند فتحات التهوية.",
        8,
      );
      checkpoint();
      return;
    } else if (id === "nonmetal" && step === 6)
      return say(
        "Iron conducts electricity and is malleable. Try the other port.|الحديد موصل للكهرباء وقابل للطرق. جرّب المنفذ الآخر.",
      );
    else if (id === "metal" && step === 6) {
      step++;
      bag = bag.filter((i) => i !== 5);
      mist.visible = false;
      air = 100;
      say("Ventilation restored|عادت التهوية");
    } else if (id.startsWith("mirror")) {
      let i = +id.slice(-1);
      if (step !== (i === 2 ? 13 : 8)) return say(goals[step]);
      turns[i] = (turns[i] + 1) % 4;
      if (
        (step === 8 && turns[0] === 3 && turns[1] === 3) ||
        (step === 13 && turns[2] === 3)
      ) {
        step++;
        sound(830, 0.65);
        say("Receiver online|المستقبل يعمل");
      } else say("Mirror rotated 45°|دارت المرآة ٤٥ درجة", 1);
      rays();
      checkpoint();
      return;
    } else if (id === "backup" && step === 9) {
      step++;
      state = "DISABLED";
      say(
        "Backup online · Patrol offline|تعمل الطاقة الاحتياطية · تعطلت الدورية",
      );
    } else if (id === "kit" && step === 11) {
      bag = [...bag, 4];
      step++;
      say("Repair kit recovered|حصلت على عدة الإصلاح");
    } else if (id === "pump" && step === 12) {
      step++;
      say("Coolant circulating|سائل التبريد يتدفق");
    } else if (id === "restart" && step === 14) {
      ended = true;
      sound(780, 1);
      document.exitPointerLock?.();
      return;
    } else return say(goals[step]);
    scene.remove(obj);
    targets = targets.filter((t) => t.obj !== obj);
    let i = blocks.findIndex((b) => b[0] === target!.a && b[1] === target!.b);
    if (i >= 0) blocks.splice(i, 1);
    target = undefined;
    hint = 0;
    checkpoint();
  }
  let decoy = 0;
  function key(e: KeyboardEvent) {
    if (paused || ended || !hp || e.repeat) return;
    keys.add(e.code);
    if (e.code === opt().use) use();
    if (e.code === "KeyF") {
      if (step) {
        scan = time + 6;
        sound(1020, 0.18);
      } else say(goals[0]);
    }
    if (e.code === "KeyQ" && step >= 3 && step !== 10 && time > decoy) {
      let a = x,
        b = z;
      for (let i = 0; i < 16; i++) {
        let u = a - Math.sin(yaw) * 0.5,
          k = b - Math.cos(yaw) * 0.5;
        if (!clear(u, k)) break;
        a = u;
        b = k;
      }
      if (state !== "CHASE") investigate(a, b);
      sound(330, 0.35);
      decoy = time + 5;
      say("Sound decoy deployed|تم إطلاق الطعم الصوتي");
    }
    if (e.code === "KeyH" && opt().hints) {
      hint++;
      say(
        hint <= opt().difficulty
          ? goals[step]
          : [
              "Look for the glowing tablet between the tanks.|ابحث عن اللوح المضيء بين الخزانين",
              "Use F and follow the marker to the left.|استخدم F واتبع المؤشر إلى اليسار",
              "Match the terminal voltage to the cable rating.|طابق جهد الطرف مع تحمل الكابل",
              "Loop around the west side. Distract security with Q.|التف غرباً وشتت الأمن باستخدام Q",
            ][step] ||
              [
                "",
                "",
                "",
                "",
                "Look for green fog. A mask is near the entry.|ابحث عن الضباب الأخضر. القناع عند المدخل.",
                "Take the sealed sample to the spectrometer.|خذ العينة المغلقة إلى المطياف.",
                "Iron is a metal.|الحديد فلز.",
                "",
                "Send light east, then north.|وجه الضوء شرقاً ثم شمالاً.",
                "",
                "",
                "",
                "",
                "Aim east at the red panel.|استهدف اللوح الأحمر شرقاً.",
              ][step] ||
              goals[step],
        5,
      );
      scan = time + 5;
    }
  }
  const up = (e: KeyboardEvent) => keys.delete(e.code),
    mouse = (e: MouseEvent) => {
      if (paused || (!e.buttons && document.pointerLockElement !== canvas))
        return;
      let f = 0.00055 + opt().sensitivity * 0.000034;
      yaw -= e.movementX * f;
      pitch = T.MathUtils.clamp(pitch - e.movementY * f, -1.42, 1.42);
    },
    lock = () => {
      if (!paused && !ended && hp)
        canvas.requestPointerLock?.()?.catch(() => {});
    },
    unlock = () => {
      if (!document.pointerLockElement && !paused && !ended && hp) pause();
    };
  canvas.onclick = lock;
  window.addEventListener("keydown", key);
  window.addEventListener("keyup", up);
  window.addEventListener("mousemove", mouse);
  document.addEventListener("pointerlockchange", unlock);
  const batches = new Map<T.Material, T.Mesh[]>();
  scene.updateMatrixWorld(true);
  scene.traverse((o) => {
    if (
      !(o instanceof T.Mesh) ||
      o.geometry !== cube ||
      gates.includes(o) ||
      barriers.includes(o) ||
      o === lights ||
      receivers.includes(o)
    )
      return;
    let root: T.Object3D = o;
    while (root.parent && root.parent !== scene) root = root.parent;
    if (
      root === bot ||
      root === drone ||
      targets.some((t) => t.obj === root) ||
      mirrors.includes(root as T.Group) ||
      beams.includes(root as T.Group)
    )
      return;
    const list = batches.get(o.material) || [];
    list.push(o);
    batches.set(o.material, list);
  });
  for (const [mat, list] of batches) {
    const batch = new T.InstancedMesh(cube, mat, list.length);
    list.forEach((o, i) => {
      batch.setMatrixAt(i, o.matrixWorld);
      o.removeFromParent();
    });
    scene.add(batch);
  }
  let ambient = 0,
    clank = 0;
  let frame = 0,
    prev = performance.now(),
    refresh = 0;
  function tick(t: number) {
    frame = requestAnimationFrame(tick);
    let dt = Math.min(0.065, (t - prev) / 1000);
    prev = t;
    if (paused || !hp || ended) return;
    time += dt;
    const has = (s: string) => +keys.has(s);
    let crouch = !!(has("KeyC") || has("ControlLeft")),
      forward = has("KeyW") + has("ArrowUp") - has("KeyS") - has("ArrowDown"),
      right = has("KeyD") - has("KeyA"),
      moving = !!(forward || right),
      running = !!has("ShiftLeft") && moving && !crouch;
    let speed =
      ((crouch ? 1.65 : running ? 5.9 : 3.45) * dt) /
      Math.max(1, Math.hypot(forward, right));
    yaw += dt * 2 * (has("ArrowLeft") - has("ArrowRight"));
    let a = x + (right * Math.cos(yaw) - forward * Math.sin(yaw)) * speed,
      b = z - (forward * Math.cos(yaw) + right * Math.sin(yaw)) * speed;
    if (clear(a, z)) x = a;
    if (clear(x, b)) z = b;
    if (moving && time > foot && !jump) {
      sound(82, 0.13);
      foot = time + (running ? 0.29 : 0.47);
    }
    if (has("Space") && !jump && !crouch) v = 5;
    v -= dt * 14;
    jump = Math.max(0, jump + v * dt);
    cam.position.set(
      x,
      raised(x, z) +
        (crouch ? 1.06 : 1.68) +
        jump +
        (moving ? 0.033 * Math.sin(time * 13) : 0),
      z,
    );
    cam.rotation.set(pitch, yaw, 0);
    cam.updateMatrixWorld();
    if (step >= 4 && step < 7 && x < 11 && z < -9 && z > -23) {
      air = Math.max(
        0,
        air - dt * (4 + opt().difficulty * 2) * (bag.includes(3) ? 0.28 : 1),
      );
      if (!air && hit < time) {
        hp = Math.max(0, hp - 8);
        hit = time + 1;
      }
    } else air = Math.min(100, air + dt * 12);
    let alert = ai(dt, running, crouch);
    target = undefined;
    let best = 0.65,
      marker: number[] = [];
    for (let o of targets) {
      let dx = o.a - x,
        dz = o.b - z,
        dist = Math.hypot(dx, dz),
        angle = Math.atan2(-dx, -dz) - yaw,
        cos = Math.cos(angle);
      if (
        dist < 2.85 &&
        cos > best &&
        sight(x, z, x + dx * 0.6, z + dz * 0.6)
      ) {
        best = cos;
        target = o;
      }
      if (
        o.goal === step &&
        (step !== 8 || o.id === (turns[0] === 3 ? "mirror1" : "mirror0")) &&
        (scan > time || !step || opt().difficulty === 0)
      ) {
        let p = new T.Vector3(o.a, 2, o.b).project(cam);
        marker = [
          cos < 0
            ? Math.sin(angle) > 0
              ? 5
              : 95
            : T.MathUtils.clamp(50 + p.x * 50, 5, 95),
          cos < 0 ? 50 : T.MathUtils.clamp(50 - p.y * 50, 16, 80),
          Math.round(dist),
        ];
      }
    }
    if (time > ambient) {
      sound(44 + stageOf(step) * 7, 2.8, "triangle");
      ambient = time + 3.4;
    }
    if (
      bot.visible &&
      time > clank &&
      Math.hypot(bot.position.x - x, bot.position.z - z) < 8
    ) {
      sound(alert ? 190 : 116, 0.16, "triangle");
      clank = time + (alert ? 0.52 : 1.3);
    }
    sun.color.set(alarm > time && Math.sin(time * 7) > 0 ? 0xff4252 : 0xe1ffff);
    renderer.render(scene, cam);
    if (time > refresh || !hp) {
      refresh = time + 0.055;
      publish({
        stage: stageOf(step),
        goal: goals[step],
        hp,
        air: Math.round(air),
        bag,
        records,
        message: time < until ? msg : "",
        action: target?.name || "",
        alert,
        marker,
        scan: scan > time,
        down: !hp,
        end: false,
      });
    }
  }
  frame = requestAnimationFrame(tick);
  return {
    setPaused(p: boolean) {
      paused = p;
      keys.clear();
      if (p && document.pointerLockElement) document.exitPointerLock();
    },
    lock,
    done: () => ended,
    dispose() {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", resize);
      window.removeEventListener("keydown", key);
      window.removeEventListener("keyup", up);
      window.removeEventListener("mousemove", mouse);
      document.removeEventListener("pointerlockchange", unlock);
      canvas.onclick = null;
      scene.traverse((o) => {
        if (o instanceof T.Mesh || o instanceof T.Sprite) {
          o.geometry.dispose();
          o.material.dispose();
        }
      });
      tex.forEach((t) => t.dispose());
      renderer.dispose();
    },
  };
}
