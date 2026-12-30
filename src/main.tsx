import { perWorld } from "./progress";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  Crosshair,
  Users,
  Skull,
  Settings,
  Volume2,
  VolumeX,
  Maximize,
  Pause,
  ChevronLeft,
  Lock,
  Check,
  Gamepad2,
} from "lucide-react";
import "@fontsource/black-ops-one/latin.css";
import "@fontsource/press-start-2p/latin.css";
import "./index.css";
import { Game } from "./game";
import { boosts } from "./boosts";
import { track } from "./analytics";
import { heroes, levels, zones } from "./catalog";

import { audio, sound } from "./audio";
import {
  pressed,
  touch,
  defaults,
  read,
  pressKey,
  pressTouch,
  clearInputs,
} from "./input";
import { cfg, save } from "./settings";
const actions = ["Izq", "Der", "Arriba", "Abajo", "Salto", "Fuego", "Pulso"];
function feedback(n: number) {
  sound(n, cfg.mute ? 0 : cfg.volume);
  if (n === 2 && cfg.rumble)
    navigator.getGamepads?.()[0]?.vibrationActuator?.playEffect("dual-rumble", {
      duration: 130,
      strongMagnitude: 0.5,
      weakMagnitude: 0.3,
    });
}
export function App() {
  const [page, set] = useState("home"),
    [mode, choose] = useState(0),
    [id, pick] = useState(0),
    [diff, difficulty] = useState(1),
    [zone, select] = useState(0),
    [game, play] = useState<Game>(),
    [binding, bind] = useState(-1),
    [, refresh] = useState(0);
  const host = useRef<HTMLDivElement>(null),
    paused = useRef(false);
  function update() {
    save();
    refresh((v) => v + 1);
    audio(cfg.mute ? 0 : cfg.ambient);
  }
  function go(p: string) {
    paused.current = p === "pause" || p === "settings";
    set(p);
    clearInputs();
  }
  function home() {
    play(undefined);
    go("home");
  }
  const back = () => {
    if (page === "settings" && game) go("pause");
    else if (page === "pause") go("play");
    else if (page === "play") go("pause");
    else if (page === "map" || page === "waves") go("hero");
    else home();
  };
  const navigateBack = useEffectEvent(back);
  function start(i: number) {
    const run = new Game(i, id, mode === 1, mode === 2, diff);
    run.sound = feedback;
    track("game_start", {
      mode: "normal",
      ...(run.survival ? {} : { level: i + 1 }),
    });
    track(
      mode === 2 ? "mode_endless" : mode === 1 ? "mode_local" : "mode_solo",
      { mode: "normal" },
    );
    play(run);
    go("play");
  }
  useEffect(() => {
    if (!game) return;
    let closed = false,
      frame = 0,
      dispose = () => {};
    const next = new Image();
    next.src =
      "stage" + levels[(game.index + 1) % levels.length].background + ".webp";
    import("./render")
      .then(({ renderer }) =>
        closed || !host.current ? null : renderer(host.current, game, cfg.low),
      )
      .then((r) => {
        if (!r) return;
        if (closed) {
          r.dispose();
          return;
        }
        dispose = r.dispose;
        let last = performance.now(),
          bank = 0;
        function loop(now: number) {
          bank += Math.min(100, now - last);
          last = now;
          if (paused.current) bank = 0;
          while (bank >= 1000 / 60) {
            game!.step(cfg.keys.map((keys, i) => read(keys, i, cfg.sens)));
            bank -= 1000 / 60;
          }
          if (!paused.current) r!.paint(cfg.shake, cfg.low);
          if (game!.result) {
            const won = game!.result === "Misión cumplida";
            const details = {
              mode: "normal" as const,
              outcome: won ? ("win" as const) : ("loss" as const),
              score: game!.score,
              duration_ms: (game!.tick * 1000) / 60,
              ...(game!.survival ? {} : { level: game!.index + 1 }),
            };
            track("game_end", details);
            if (won && !game!.survival) track("level_complete", details);
            if (game!.survival) cfg.best = Math.max(cfg.best, game!.score);
            else if (game!.result === "Misión cumplida") {
              cfg.unlock = Math.max(cfg.unlock, game!.index + 1);
              if (!cfg.completed.includes(game!.index))
                cfg.completed.push(game!.index);
            }
            save();
            go("end");
            return;
          }
          frame = requestAnimationFrame(loop);
        }
        loop(last);
      });
    return () => {
      closed = true;
      cancelAnimationFrame(frame);
      dispose();
    };
  }, [game]);
  useEffect(() => {
    const buttons = () =>
      Array.from(
        document.querySelectorAll<HTMLButtonElement>(
          ".panel button:not(:disabled), .panel input",
        ),
      );
    const pending =
      cfg.unlock >= levels.length
        ? levels.findIndex((_, i) => !cfg.completed.includes(i))
        : cfg.unlock;
    const initial =
      page === "map" ? (pending < 0 ? levels.length - 1 : pending) : 0;
    buttons()[initial]?.focus({ preventScroll: true });
    function key(e: KeyboardEvent) {
      if (binding >= 0) {
        e.preventDefault();
        if (e.code !== "Escape")
          cfg.keys[Math.floor(binding / 7)][binding % 7] = e.code;
        bind(-1);
        update();
        return;
      }
      if (e.code === "Escape" && !e.repeat) {
        navigateBack();
        return;
      }
      if (page === "play") {
        e.preventDefault();
        pressKey(e.code, e.repeat);
        return;
      }
      if (
        e.target instanceof HTMLInputElement &&
        ["ArrowLeft", "ArrowRight"].includes(e.code)
      )
        return;
      const b = buttons(),
        j = b.indexOf(document.activeElement as HTMLButtonElement);
      if (e.code.startsWith("Arrow")) {
        e.preventDefault();
        if (
          page === "map" &&
          (e.code === "ArrowDown" || e.code === "ArrowUp")
        ) {
          const back = b.length - 1;
          const down = e.code === "ArrowDown";
          const lastRow = Math.floor((back - 1) / perWorld);
          let next = back;
          if (j === back) next = down ? 0 : back - 1;
          else if (down && Math.floor(j / perWorld) < lastRow)
            next = Math.min(back - 1, j + perWorld);
          else if (!down && j >= perWorld) next = j - perWorld;
          b[next]?.focus();
          return;
        }
        b[
          (j +
            (["ArrowUp", "ArrowLeft"].includes(e.code) ? -1 : 1) +
            b.length) %
            b.length
        ]?.focus();
      }
    }
    function blur() {
      clearInputs();
      if (page === "play") go("pause");
    }
    function release(e: KeyboardEvent) {
      pressed.delete(e.code);
    }
    let prev = Array(7).fill(true);
    const interval = setInterval(() => {
      const pad = Array.from(navigator.getGamepads?.() || []).find(Boolean);
      if (!pad) return;
      const v = [
        ...read(Array(4).fill(""), 0, cfg.sens),
        !!pad.buttons[0]?.pressed,
        !!pad.buttons[1]?.pressed,
        !!pad.buttons[9]?.pressed,
      ];
      v.forEach((on, i) => {
        if (on && !prev[i]) {
          if (i === 6 || (i === 5 && page !== "play")) navigateBack();
          else if (page !== "play" && i === 4)
            (document.activeElement as HTMLElement)?.click();
          else if (page !== "play" && i < 4) {
            const el = document.activeElement;
            if (el instanceof HTMLInputElement && i < 2) {
              if (i) el.stepUp();
              else el.stepDown();
              el.dispatchEvent(new Event("input", { bubbles: true }));
            } else key(new KeyboardEvent("keydown", { code: defaults[1][i] }));
          }
        }
      });
      prev = v;
    }, 50);
    window.addEventListener("keydown", key);
    window.addEventListener("keyup", release);
    window.addEventListener("blur", blur);
    window.addEventListener("gamepaddisconnected", blur);
    return () => {
      clearInterval(interval);
      window.removeEventListener("keydown", key);
      window.removeEventListener("keyup", release);
      window.removeEventListener("blur", blur);
      window.removeEventListener("gamepaddisconnected", blur);
    };
  }, [page, binding, game]);
  const win = game?.result === "Misión cumplida";
  return (
    <main
      className={page}
      onClick={() => {
        audio(cfg.mute ? 0 : cfg.ambient);
        sound(4, cfg.mute ? 0 : cfg.volume);
      }}
    >
      {game && <div ref={host} className="game" />}
      {page === "home" && (
        <>
          <div className="embers">
            {Array.from({ length: 28 }, (_, i) => (
              <i
                key={i}
                style={{
                  left: ((i * 37) % 100) + "%",
                  animationDelay: -i * 0.71 + "s",
                }}
              />
            ))}
          </div>
          <header>
            <button
              title="Sonido"
              onClick={() => {
                cfg.mute = !cfg.mute;
                update();
              }}
            >
              {cfg.mute ? <VolumeX /> : <Volume2 />}
            </button>
            <button
              title="Pantalla completa"
              onClick={() =>
                document.fullscreenElement
                  ? document.exitFullscreen()
                  : document.documentElement.requestFullscreen?.()
              }
            >
              <Maximize />
            </button>
          </header>
          <h1>
            <span>OPERACIÓN</span>
            <strong>BELLOTA</strong>
          </h1>
          <section className="panel menu">
            {["Campaña", "Cooperativo", "Supervivencia", "Ajustes"].map(
              (s, i) => {
                const Icon = [Crosshair, Users, Skull, Settings][i];
                return (
                  <button
                    key={s}
                    onMouseEnter={(e) => e.currentTarget.focus()}
                    onClick={() => {
                      choose(i);
                      go(i === 3 ? "settings" : "hero");
                    }}
                  >
                    <Icon />
                    {s}
                  </button>
                );
              },
            )}
          </section>
          <footer>
            <span>
              <Gamepad2 /> 1–2 JUGADORES
            </span>
            <span>
              <kbd>↑</kbd>
              <kbd>↓</kbd> ELEGIR　 <kbd>ENTER</kbd> ACEPTAR
            </span>
          </footer>
        </>
      )}
      {page === "play" && (
        <>
          <button
            className="pauseBtn"
            aria-label="Pausa"
            onClick={() => go("pause")}
          >
            <Pause />
          </button>
          {cfg.touch && (
            <div className="touch" style={{ fontSize: cfg.size * 1.6 + "cqw" }}>
              <div
                className="stick"
                onPointerDown={(e) => {
                  e.currentTarget.setPointerCapture(e.pointerId);
                  e.currentTarget.dispatchEvent(
                    new PointerEvent("pointermove", {
                      bubbles: true,
                      clientX: e.clientX,
                      clientY: e.clientY,
                    }),
                  );
                }}
                onPointerMove={(e) => {
                  if (!e.buttons && e.isTrusted) return;
                  const b = e.currentTarget.getBoundingClientRect(),
                    x = (e.clientX - b.left) / b.width - 0.5,
                    y = (e.clientY - b.top) / b.height - 0.5;
                  [-x, x, -y, y].forEach((a, i) =>
                    a > cfg.sens * 0.45 ? touch.add(i) : touch.delete(i),
                  );
                }}
                onLostPointerCapture={() =>
                  [0, 1, 2, 3].forEach((i) => touch.delete(i))
                }
              >
                ✥
              </div>
              {["SALTO", "FUEGO", "PULSO"].map((s, i) => (
                <button
                  key={s}
                  onPointerDown={(e) => {
                    e.currentTarget.setPointerCapture(e.pointerId);
                    pressTouch(4 + i);
                  }}
                  onLostPointerCapture={() => touch.delete(4 + i)}
                >
                  {s}
                </button>
              ))}
            </div>
          )}
        </>
      )}
      {!["home", "play"].includes(page) && (
        <div className="overlay">
          <section className="panel box">
            {page === "hero" && (
              <>
                <h2>
                  {mode === 1 ? "Elige al jugador 1" : "Elige protagonista"}
                </h2>
                <p>¡Animales y zombis han invadido Extremadura!</p>
                <div className="row">
                  {heroes.map((s, i) => (
                    <button
                      key={s}
                      onClick={() => {
                        pick(i);
                        go(mode === 2 ? "waves" : "map");
                      }}
                    >
                      <div className={"portrait h" + i} />
                      {s}
                    </button>
                  ))}
                </div>
                <div className="bonus-list" aria-label="Potenciadores">
                  {boosts.map(({ id, name }, i) => (
                    <span key={id}>
                      <i
                        style={{ backgroundPosition: (100 * i) / 7 + "% 100%" }}
                      />
                      {name}
                    </span>
                  ))}
                </div>
                <p>
                  J1 · WASD / Espacio / J / K{" "}
                  {mode === 1 && "　 J2 · Flechas / Num 0 / 1 / 2"}
                </p>
                <small>
                  Mover y apuntar · Saltar · Pulsar fuego cada vez · Pulso. El
                  rayo permite fuego continuo. Salta por las cornisas y desniveles;
                  elimina a todos los enemigos de las emboscadas para continuar.
                </small>
              </>
            )}
            {page === "map" && (
              <>
                <h2>
                  Extremadura · {cfg.completed.length}/{levels.length}
                </h2>
                <div className="mapgrid">
                  <svg viewBox="0 0 170 210">
                    <path
                      fill="#407453"
                      stroke="#f8ce76"
                      strokeWidth="3"
                      d="M25 29L53 27 68 13 83 21 112 4 131 25 122 42 143 53 130 69 162 89 152 116 132 122 124 163 99 180 72 176 50 204 23 173 36 151 7 125 23 112 14 90 38 78 21 55Z"
                    />
                    {[
                      [57, 80],
                      [65, 128],
                      [80, 55],
                      [100, 21],
                      [114, 39],
                      [102, 87],
                      [26, 129],
                      [76, 159],
                      [65, 32],
                      [50, 52],
                      [118, 113],
                    ].map(([x, y], i) => (
                      <text
                        key={i}
                        x={x}
                        y={y}
                        fill={
                          Math.floor(zone / perWorld) === i
                            ? "#ff9d38"
                            : cfg.unlock >= i * perWorld
                              ? "gold"
                              : "white"
                        }
                        fontSize="12"
                      >
                        {i + 1}
                      </text>
                    ))}
                  </svg>
                  <div>
                    {zones.map((s, i) => (
                      <div className="line" key={s}>
                        {i + 1}. {s}
                        {Array.from({ length: perWorld }, (_, j) => {
                          const k = i * perWorld + j;
                          return (
                            <button
                              key={k}
                              disabled={cfg.unlock < k}
                              aria-label={`${i + 1}-${j + 1} ${levels[k].name}`}
                              title={levels[k].name}
                              onFocus={() => select(k)}
                              onClick={() => start(k)}
                            >
                              {cfg.unlock < k ? (
                                <Lock />
                              ) : cfg.completed.includes(k) ? (
                                <Check />
                              ) : (
                                j + 1
                              )}
                            </button>
                          );
                        })}
                      </div>
                    ))}
                  </div>
                </div>
                <p>
                  {Math.floor(zone / perWorld) + 1}-{(zone % perWorld) + 1} ·{" "}
                  {levels[zone]?.name}
                </p>
              </>
            )}
            {page === "waves" && (
              <>
                <h2>Supervivencia</h2>
                <p>Récord personal · {cfg.best}</p>
                <button onClick={() => difficulty((diff + 1) % 3)}>
                  {["Fácil", "Normal", "Difícil"][diff]}
                </button>
                <button onClick={() => select((zone + 1) % zones.length)}>
                  {zones[zone % zones.length]}
                </button>
                <button onClick={() => start((zone % zones.length) * perWorld)}>
                  Empezar
                </button>
              </>
            )}
            {page === "pause" && (
              <>
                <h2>Pausa</h2>
                <button onClick={back}>Continuar</button>
                <button onClick={() => go("settings")}>Ajustes</button>
                <button onClick={home}>Abandonar</button>
              </>
            )}
            {page === "settings" && (
              <>
                <h2>Ajustes</h2>
                <p>
                  <small>
                    Analítica de uso: AlonApi contabiliza aperturas y acciones
                    de juego, navegador y tipo de dispositivo de forma agregada.
                    No utiliza cookies de analítica ni guarda IP, User-Agent
                    completo ni identificadores personales. Respeta las
                    preferencias DNT y GPC.
                  </small>
                </p>
                {(["volume", "ambient", "shake", "sens", "size"] as const).map(
                  (k, i) => (
                    <label key={k}>
                      {
                        [
                          "Efectos",
                          "Ambiente",
                          "Sacudida",
                          "Zona muerta",
                          "Tamaño táctil",
                        ][i]
                      }
                      <input
                        type="range"
                        min={i === 4 ? 0.65 : 0}
                        max={i === 4 ? 1.45 : i === 3 ? 0.8 : 1}
                        step=".05"
                        value={cfg[k]}
                        onChange={(e) => {
                          cfg[k] = +e.target.value;
                          update();
                        }}
                      />
                    </label>
                  ),
                )}
                <div className="row">
                  {(["touch", "low", "rumble"] as const).map((k, i) => (
                    <button
                      key={k}
                      onClick={() => {
                        cfg[k] = !cfg[k];
                        update();
                      }}
                    >
                      {["Táctil", "Bajo consumo", "Vibración"][i]}{" "}
                      {cfg[k] ? "Sí" : "No"}
                    </button>
                  ))}
                </div>
                {cfg.keys.map((row, i) => (
                  <div className="row" key={i}>
                    {row.map((k, j) => (
                      <button key={j} onClick={() => bind(i * 7 + j)}>
                        {actions[j]}
                        <br />
                        {binding === i * 7 + j
                          ? "…"
                          : k.replace(/Key|Arrow|Numpad/, "")}
                      </button>
                    ))}
                  </div>
                ))}
              </>
            )}
            {page === "end" && game && (
              <>
                <h2>
                  {win && cfg.completed.length === levels.length
                    ? "¡Extremadura libre!"
                    : game.result}
                </h2>
                <div
                  className={"portrait h" + id + (win ? " victory" : " defeat")}
                />
                <p>
                  {game.score} PTS · {Math.floor(game.tick / 60)} s
                </p>
                <p>
                  {game.survival
                    ? "Oleadas superadas " +
                      (game.wave - 1 + Number(!!game.rest)) +
                      " · Récord " +
                      cfg.best
                    : "Vecinos " + game.rescues + " · Secretos " + game.secrets}
                </p>
                {win && game.index < levels.length - 1 && (
                  <button onClick={() => start(game.index + 1)}>
                    Siguiente misión
                  </button>
                )}
                <button onClick={() => start(game.index)}>Reintentar</button>
                <button onClick={home}>Menú principal</button>
              </>
            )}
            {!["pause", "end"].includes(page) && (
              <button onClick={back}>
                <ChevronLeft /> Volver
              </button>
            )}
          </section>
        </div>
      )}
    </main>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
