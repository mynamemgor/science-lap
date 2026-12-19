import { useEffect, useRef, useState } from "react";
import {
  Play,
  Settings,
  Globe,
  Volume2,
  VolumeX,
  Maximize,
  Minimize,
  ChevronRight,
  ChevronDown,
  LockKeyhole,
  RotateCcw,
  BookOpen,
  Gamepad2,
  X,
  HeartPulse,
  Wind,
  Pause,
  Backpack,
  Radio,
  Diamond,
  ArrowLeft,
  LogOut,
} from "lucide-react";
import {
  beep,
  empty,
  game,
  initial,
  items,
  logs,
  saveKey,
  stages,
  type Options,
} from "./game";
import "@fontsource/barlow-condensed/latin-800.css";
import "@fontsource/barlow-condensed/latin-600.css";
import "@fontsource/ibm-plex-mono/latin-500.css";
import "@fontsource/cairo/arabic-700.css";
export default function App() {
  const [opts, set] = useState<Options>(() => ({
      ...initial,
      ...JSON.parse(localStorage.getItem("helix-options") || "{}"),
    })),
    [panel, show] = useState(""),
    [play, start] = useState(0),
    [hud, update] = useState(empty),
    [lang, drop] = useState(false),
    [full, zoom] = useState(false),
    [record, read] = useState(-1),
    [remap, rebind] = useState(false);
  const options = useRef(opts),
    canvas = useRef<HTMLCanvasElement>(null),
    engine = useRef<ReturnType<typeof game> | null>(null);
  options.current = opts;
  const ar = opts.ar,
    t = (s: string) => s.split("|")[+ar] || s,
    save = localStorage.getItem(saveKey),
    change = (p: Partial<Options>) => {
      const o = { ...opts, ...p };
      set(o);
      localStorage.setItem("helix-options", JSON.stringify(o));
    };
  const enter = (fresh: boolean) => {
    if (fresh) localStorage.removeItem(saveKey);
    update(empty);
    show("");
    start((n) => n + 1);
    drop(false);
  };
  const close = () => {
    if (remap) {
      rebind(false);
      return;
    }
    if (record !== -1) {
      read(-1);
      return;
    }
    if (play && ["settings", "controls"].includes(panel)) {
      show("pause");
      return;
    }
    show("");
    if (play) {
      engine.current?.setPaused(false);
      engine.current?.lock();
    }
  };
  const main = () => {
    start(0);
    show("");
    update(empty);
    read(-1);
    document.exitPointerLock?.();
  };
  useEffect(() => {
    if (!play) return;
    let g: ReturnType<typeof game>;
    try {
      g = game(
        canvas.current!,
        () => options.current,
        (h) => {
          update(h);
          if (h.down) show("dead");
        },
        () => show((p) => p || "pause"),
      );
    } catch (e) {
      console.error(e);
      show("error");
      return;
    }
    engine.current = g;
    const id = setInterval(() => {
      if (g.done()) show("end");
    }, 150);
    return () => {
      clearInterval(id);
      g.dispose();
      engine.current = null;
    };
  }, [play]);
  useEffect(() => {
    engine.current?.setPaused(!!panel);
  }, [panel, play]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.repeat || ["end", "error", "dead"].includes(panel)) return;
      if (remap && e.code !== "Escape") {
        if (
          /^Key[A-Z]$/.test(e.code) &&
          ![
            "KeyW",
            "KeyA",
            "KeyS",
            "KeyD",
            "KeyC",
            "KeyH",
            "KeyI",
            "KeyF",
            "KeyQ",
            "KeyP",
          ].includes(e.code)
        ) {
          change({ use: e.code });
          rebind(false);
        }
        return;
      }
      if (e.code === "Escape" || e.code === "KeyP") {
        if (lang) drop(false);
        else if (panel) close();
        else if (play) show("pause");
      }
      if (play && e.code === "KeyI") {
        if (panel === "inventory") close();
        else if (!panel) show("inventory");
      }
    };
    const fs = () => zoom(!!document.fullscreenElement);
    const blur = () => {
      if (play && !panel) show("pause");
    };
    window.addEventListener("keydown", key);
    document.addEventListener("fullscreenchange", fs);
    window.addEventListener("blur", blur);
    return () => {
      window.removeEventListener("keydown", key);
      document.removeEventListener("fullscreenchange", fs);
      window.removeEventListener("blur", blur);
    };
  });
  const names: Record<string, string> = {
    settings: "Settings|الإعدادات",
    controls: "Controls|التحكم",
    credits: "Credits|فريق العمل",
    pause: "Paused|إيقاف مؤقت",
    inventory: "Inventory|الحقيبة",
    dead: "Signal lost|انقطع الاتصال",
    confirm: "New game|لعبة جديدة",
    end: "Signal restored|عادت الإشارة",
    error: "Graphics unavailable|الرسوم غير متاحة",
  };
  const controls = [
    ["W A S D", "Move|الحركة"],
    ["Mouse / ← →", "Look|النظر"],
    ["Shift", "Sprint|ركض"],
    ["Space", "Jump|قفز"],
    ["C", "Crouch|انحناء"],
    [opts.use.slice(3), "Interact / Pick up|تفاعل أو التقط"],
    ["F", "Scan objective|مسح الهدف"],
    ["Q", "Throw sound decoy|رمي طعم صوتي"],
    ["I", "Inventory & archive|الحقيبة والأرشيف"],
    ["H", "Puzzle hint|تلميح"],
    ["P / Esc", "Pause|إيقاف مؤقت"],
  ];
  const button = (
    name: string,
    Icon: typeof Play,
    click: () => void,
    primary = false,
    disabled = false,
  ) => (
    <button
      className={"menuBtn " + (primary ? "primary" : "")}
      disabled={disabled}
      onClick={click}
    >
      <Icon size={23} strokeWidth={1.8} />
      {t(name)}
      {primary && <ChevronRight className="arrow" size={22} />}{" "}
      {disabled && <LockKeyhole className="arrow" size={15} />}
    </button>
  );
  const settings = (
    <>
      {(["volume", "sensitivity"] as const).map((k, i) => (
        <label key={k}>
          {t(
            i ? "Mouse sensitivity|حساسية الفأرة" : "Audio volume|مستوى الصوت",
          )}
          <input
            type="range"
            min="0"
            max="100"
            value={opts[k]}
            onChange={(e) => change({ [k]: +e.target.value })}
          />
          {opts[k]}
        </label>
      ))}
      <label>
        {t("Difficulty|الصعوبة")}
        <select
          value={opts.difficulty}
          onChange={(e) => change({ difficulty: +e.target.value })}
        >
          {["Easy|سهلة", "Normal|عادية", "Hard|صعبة"].map((s, i) => (
            <option value={i} key={i}>
              {t(s)}
            </option>
          ))}
        </select>
      </label>
      {(["large", "contrast", "hints"] as const).map((k, i) => (
        <label key={k}>
          {t(
            [
              "Large interface|واجهة كبيرة",
              "High contrast|تباين عالٍ",
              "Puzzle hints|تلميحات الألغاز",
            ][i],
          )}
          <input
            type="checkbox"
            checked={opts[k]}
            onChange={() => change({ [k]: !opts[k] })}
          />
        </label>
      ))}
      <label>
        {t("Interaction key|مفتاح التفاعل")}
        <button className="tag" onClick={() => rebind(!remap)}>
          {remap
            ? t("Press unused letter|اضغط حرفاً غير مستخدم")
            : opts.use.slice(3)}
        </button>
      </label>
    </>
  );
  const archive = (
    <>
      {record === -1 ? (
        <>
          <div className="section">
            {t("Equipment|المعدات")} · {hud.bag.length}/5
          </div>
          <div className="slots">
            {Array.from({ length: 5 }, (_, i) => (
              <span key={i}>
                {hud.bag[i] === undefined ? "—" : t(items[hud.bag[i]])}
              </span>
            ))}
          </div>
          <div className="section">{t("Research archive|أرشيف الأبحاث")}</div>
          {hud.records.length ? (
            hud.records.map((i) => (
              <button className="menuBtn" key={i} onClick={() => read(i)}>
                <BookOpen />
                {t(logs[i]).split("\n")[0]}
              </button>
            ))
          ) : (
            <p>{t("No records recovered.|لم يتم العثور على سجلات.")}</p>
          )}
        </>
      ) : (
        <p>{t(logs[record])}</p>
      )}
    </>
  );
  return (
    <main
      dir={ar ? "rtl" : "ltr"}
      lang={ar ? "ar" : "en"}
      className={`${opts.large ? "large" : ""} ${opts.contrast ? "contrast" : ""}`}
      onClick={(e) => {
        if (!(e.target as Element).closest(".lang")) drop(false);
        if ((e.target as Element).closest("button")) beep(opts.volume);
      }}
    >
      {!play ? (
        <div className="home">
          <div className="image" />
          <div className="dust">
            {Array.from({ length: 40 }, (_, i) => (
              <i
                key={i}
                style={{
                  left: `${(i * 67) % 100}%`,
                  top: `${(i * 39) % 101}%`,
                  animationDelay: `-${i * 0.7}s`,
                }}
              />
            ))}
          </div>
          <header>
            <div className="brand">
              <svg
                width="44"
                height="46"
                viewBox="0 0 44 46"
                fill="none"
                stroke="currentColor"
                strokeWidth="3.3"
              >
                <path d="M22 2 40 12.5v21L22 44 4 33.5v-21Z M4 12.5 22 23l18-10.5M22 23v21 M13 18V8m18 10V8 M13 28l9 5 9-5" />
              </svg>
              <div>
                {t("HELIX|هيليكس")}
                <small>{t("LABORATORIES|المختبرات")}</small>
              </div>
            </div>
            <nav>
              <button
                aria-label={t("Sound|الصوت")}
                title={t("Sound|الصوت")}
                onClick={() => change({ volume: opts.volume ? 0 : 45 })}
              >
                {opts.volume ? <Volume2 /> : <VolumeX />}
              </button>
              <div className="lang">
                <button onClick={() => drop(!lang)}>
                  <Globe />
                  {ar ? "عربي" : "EN"}
                  <ChevronDown size={14} />
                </button>
                {lang && (
                  <div className="drop">
                    {["English", "العربية"].map((l, i) => (
                      <button
                        key={i}
                        onClick={() => {
                          change({ ar: !!i });
                          drop(false);
                        }}
                      >
                        {l}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <button
                title={t("Fullscreen|ملء الشاشة")}
                aria-label={t("Fullscreen|ملء الشاشة")}
                onClick={async () => {
                  try {
                    if (document.fullscreenElement)
                      await document.exitFullscreen();
                    else await document.documentElement.requestFullscreen();
                  } catch {
                    zoom(!full);
                    document.body.classList.toggle("expanded");
                  }
                }}
              >
                {full ? <Minimize /> : <Maximize />}
              </button>
            </nav>
          </header>
          <div className="landing">
            <div className="title">
              {ar ? (
                <h1>مختبر العلوم</h1>
              ) : (
                <svg viewBox="0 0 600 112" role="img" aria-label="Science Lab">
                  <text
                    x="-3"
                    y="104"
                    fontSize="150"
                    fontWeight="800"
                    textLength="603"
                    lengthAdjust="spacingAndGlyphs"
                    fill="#eef6f5"
                  >
                    SCIENCE LAB
                  </text>
                </svg>
              )}
              <div className="subtitle">
                {t("THE LAST EXPERIMENT|التجربة الأخيرة")}
              </div>
            </div>
            <div className="menu">
              {button(
                "New game|لعبة جديدة",
                Play,
                () => (save ? show("confirm") : enter(true)),
                true,
              )}
              {button(
                "Continue|متابعة",
                RotateCcw,
                () => enter(false),
                false,
                !save,
              )}
              {button(names.settings, Settings, () => show("settings"))}
              {button(names.controls, Gamepad2, () => show("controls"))}
              {button(names.credits, BookOpen, () => show("credits"))}
            </div>
          </div>
          <footer>
            <span>
              <b />
              {t("SYSTEM ONLINE|النظام متصل")}
              <em /> v1.0.0
            </span>
            <span className="camera">
              <b />
              {t("CAM 01|كاميرا ٠١")}
              <em />
              {t("CONTAINMENT LAB|مختبر الاحتواء")}
            </span>
          </footer>
        </div>
      ) : (
        <>
          <canvas ref={canvas} />
          <div className={"hud " + (hud.scan ? "scan" : "")}>
            <div className="objective">
              <small>
                0{hud.stage + 1} / {t(stages[hud.stage])}
              </small>
              {t(hud.goal)}
            </div>
            <div className={"vitals " + (hud.hp <= 40 ? "critical" : "")}>
              <HeartPulse />
              {hud.hp}
              <Wind />
              {hud.air}%
            </div>
            {(hud.alert || hud.air < 50) && (
              <div className="alarm">
                <Radio />
                {t(
                  hud.air < 50
                    ? "Low oxygen · Leave the mist|الأكسجين منخفض · غادر الضباب"
                    : hud.alert,
                )}
              </div>
            )}
            <i key={hud.hp} className={hud.hp < 100 ? "hit" : ""} />
            <div className="reticle" />
            {hud.marker.length > 0 && (
              <div
                className="marker"
                style={{ left: hud.marker[0] + "%", top: hud.marker[1] + "%" }}
              >
                <Diamond size={18} />
                {hud.marker[2]} {ar ? "م" : "m"}
              </div>
            )}
            {hud.action && (
              <div className="action">
                <kbd>{opts.use.slice(3)}</kbd> {t(hud.action)}
              </div>
            )}
            <div className="notice">
              {t(hud.message) ||
                (!document.pointerLockElement &&
                  t(
                    "Click to capture mouse · Drag to look|انقر للتحكم بالفأرة أو اسحب للنظر",
                  ))}
            </div>
            <div className="tools">
              <button onClick={() => show("inventory")}>
                <Backpack /> I
              </button>
              <button onClick={() => show("pause")}>
                <Pause /> P
              </button>
            </div>
          </div>
        </>
      )}
      {panel && (
        <div
          className="overlay"
          onClick={(e) => {
            if (
              e.target === e.currentTarget &&
              !["dead", "end", "error"].includes(panel)
            )
              close();
          }}
        >
          <section>
            <div className="panelHead">
              <h2>{t(names[panel])}</h2>
              {!["dead", "end", "error"].includes(panel) && (
                <button aria-label={t("Back|رجوع")} onClick={close}>
                  <X />
                </button>
              )}
            </div>
            {panel === "settings" && settings}
            {panel === "controls" &&
              controls.map(([k, s]) => (
                <label key={k}>
                  {t(s)}
                  <kbd>{ar ? k.replace("Mouse", "الفأرة") : k}</kbd>
                </label>
              ))}
            {panel === "inventory" && archive}
            {panel === "credits" && (
              <>
                <a
                  className="sourceLink"
                  href="/ScienceLab-source.zip"
                  download
                >
                  {t(
                    "Download source · Godot 4.8 + Web (ZIP)|تنزيل المصدر · غودوت ٤٫٨ والويب",
                  )}
                </a>
                <p>
                  {t(
                    "SCIENCE LAB: THE LAST EXPERIMENT\n\nDesign & programming · OpenAI ChatGPT\nEnvironment art · AI-generated\n3D engine · Three.js\nIcons · Lucide\nType · Barlow Condensed, IBM Plex Mono, Cairo|مختبر العلوم: التجربة الأخيرة\n\nالتصميم والبرمجة · شات جي بي تي\nفن البيئة · مولد بالذكاء الاصطناعي\nالمحرك · ثري جي إس\nالأيقونات · لوسيد\nالخطوط · بارلو وآي بي إم والقاهرة",
                  )}
                </p>
              </>
            )}
            {panel === "confirm" && (
              <>
                <p>
                  {t(
                    "Starting a new game will replace your checkpoint.|بدء لعبة جديدة سيستبدل نقطة الحفظ.",
                  )}
                </p>
                {button(
                  "Start over|ابدأ من جديد",
                  Play,
                  () => enter(true),
                  true,
                )}
              </>
            )}
            {panel === "pause" && (
              <>
                {button("Resume|استئناف", Play, close, true)}
                {button(names.settings, Settings, () => show("settings"))}
                {button(names.controls, Gamepad2, () => show("controls"))}
                {button(
                  "Restart checkpoint|إعادة من نقطة الحفظ",
                  RotateCcw,
                  () => enter(false),
                )}
              </>
            )}
            {panel === "dead" &&
              button(
                "Load checkpoint|تحميل نقطة الحفظ",
                RotateCcw,
                () => enter(false),
                true,
              )}
            {panel === "end" && (
              <p>
                {t(
                  "The reactor hums back to life. The staff exits release.\n\nDirective 7 was no malfunction. Helix told the machines to protect the specimen, even at the cost of every life inside. Your bypass has broken that order.\n\nYou send the evidence beyond the facility. Someone answers.\n\nResearch records: |عاد المفاعل إلى العمل وفُتحت مخارج الموظفين.\n\nلم يكن التوجيه السابع خطأً. أمرت هيليكس الآلات بحماية العينة مهما كلف ذلك من أرواح. أبطلت أوامرها بالمسار اليدوي.\n\nأرسلت الأدلة إلى الخارج. أجابك أحدهم.\n\nسجلات البحث: ",
                )}
                {hud.records.length}/4
              </p>
            )}
            {panel === "error" && (
              <p>
                {t(
                  "Enable WebGL 2 in your browser and try again.|فعّل الرسوم ثلاثية الأبعاد في المتصفح وحاول مجدداً.",
                )}
              </p>
            )}
            {["pause", "dead", "end", "error"].includes(panel)
              ? button("Main menu|القائمة الرئيسية", LogOut, main)
              : button("Back|رجوع", ArrowLeft, close)}
          </section>
        </div>
      )}
    </main>
  );
}
