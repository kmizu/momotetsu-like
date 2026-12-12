import { CSSProperties, ReactNode } from 'react';
import { jobs } from '../game/tactics';
import { Job, Side } from '../game/types';
import { Combatant, Pose, Skin } from './Combatant';
import { art } from './Sprite';
import { Beat } from './exchange';

const clamp = (v: number) => Math.min(1, Math.max(0, v));
const ease = (v: number) => 1 - (1 - clamp(v)) ** 3;
const arc = (v: number) => 4 * clamp(v) * (1 - clamp(v));
const home = [21, 79];
const projectiles: Partial<Record<Skin, number>> = { mage: 3, trader: 7, ninja: 8, dragon: 5, ghost: 2 };
const unit = (n: number) => n + 'cqw';
const place = (x: number, y: number, size: number): CSSProperties => ({
  width: unit(size),
  height: unit(size),
  marginLeft: unit(-size / 2),
  transform: 'translate3d(' + unit(x) + ',' + unit(-y) + ',0)',
});

function Effect({
  id,
  x,
  y,
  size,
  opacity = 1,
  rotation = 0,
  flip = false,
}: {
  id: number;
  x: number;
  y: number;
  size: number;
  opacity?: number;
  rotation?: number;
  flip?: boolean;
}) {
  const position = place(x, y - size / 2, size);
  return (
    <i
      className="combat-fx"
      style={{
        ...position,
        opacity,
        transform: position.transform + ' rotate(' + rotation + 'deg) scaleX(' + (flip ? -1 : 1) + ')',
        backgroundImage: 'url(' + art('bursts') + ')',
        backgroundPosition: (id % 3) * 50 + '% ' + Math.floor(id / 3) * 50 + '%',
      }}
    />
  );
}

type Body = { x: number; y: number; pose: Pose; glow: number; tilt: number };
function body(side: Side): Body {
  return { x: home[side], y: 0, pose: 'idle', glow: 0, tilt: 0 };
}

// Coordinates are percentages of the stage width. The shadow remains on the ground during a jump.
export default function Stage({
  skins,
  time,
  beat,
  moves,
}: {
  skins: Skin[];
  time: number;
  beat?: Beat;
  moves: string[];
}) {
  const actors = [body(0), body(1)];
  const effects: ReactNode[] = [];
  let shake = 0;
  const fx = (id: number, x: number, y: number, size: number, opacity = 1, rotation = 0, flip = false) =>
    effects.push(<Effect key={effects.length} {...{ id, x, y, size, opacity, rotation, flip }} />);

  if (!beat) {
    actors.forEach((actor, i) => {
      actor.pose = moves[i] === 'defend' ? 'guard' : 'wind';
    });
  } else if (time >= beat.start) {
    const { from, opponent, launch, start, contact, hit, reflected, target, blocked, special, ko, response } =
      beat;
    const a = actors[from],
      d = actors[opponent],
      dir = from === 0 ? 1 : -1;
    const shot = projectiles[skins[from]];
    const ranged = shot !== undefined;
    const charge = clamp((time - start) / (launch - start));
    const travel = clamp((time - launch) / (contact - launch));
    const impact = time - contact,
      age = time - hit;
    const retreat = clamp((impact - 190) / 445);
    const wind = home[from] - dir * 3;
    const reach = home[opponent] - dir * (skins[opponent] === 'dragon' ? 29 : 24);

    if (time < launch) {
      a.pose = 'wind';
      a.x -= dir * 3 * ease(charge);
      if (special) {
        a.glow = charge * 0.45;
        fx(4, a.x, 14, 40 - 17 * charge, 0.66 * charge, charge * 135);
        for (let i = 0; i < 7; i++) {
          const angle = charge * 3 + (i * 2 * Math.PI) / 7;
          const radius = 23 - 17 * charge;
          fx(
            3,
            a.x + radius * Math.cos(angle),
            16 + radius * Math.sin(angle),
            4,
            charge,
            (angle * 180) / Math.PI,
          );
        }
      }
    } else if (retreat < 1) {
      if (ranged) {
        a.pose = retreat > 0.55 ? 'idle' : 'swing';
        a.x = wind + dir * (6 * ease(travel) - 3 * retreat);
        a.y = (special ? 5 : 1.5) * arc(travel);
        if (impact < 0) {
          const x = home[from] + dir * (12 + travel * 38);
          const y = 12 + (special ? 11 : 4) * arc(travel);
          const spin = shot === 8 || shot === 7 ? travel * 620 : 0;
          if (special)
            for (let k = 1; k <= 3; k++)
              fx(
                shot,
                x - dir * k * 4,
                y - k,
                19 - k * 3,
                0.55 - k * 0.1,
                spin,
                shot === 5 ? dir > 0 : dir < 0,
              );
          fx(shot, x, y, special ? 25 : 15, 1, spin, shot === 5 ? dir > 0 : dir < 0);
        }
      } else {
        const jump = special || skins[from] === 'bat' || skins[from] === 'tanuki';
        a.x = wind + (reach - wind) * Math.pow(travel, 0.82) + (home[from] - reach) * ease(retreat);
        const stride = Math.min(1, travel / 0.8) * 2;
        a.y = (jump ? 12 * arc(travel) : 2 * arc(stride % 1)) + 6 * arc(retreat);
        a.pose =
          retreat > 0.76
            ? 'idle'
            : retreat > 0
              ? 'run'
              : travel > 0.79
                ? 'swing'
                : jump
                  ? 'wind'
                  : stride > 0.7 && stride < 1.24
                    ? 'idle'
                    : 'run';
        if (travel < 0.77) fx(6, home[from] - dir * 6, 3, 9 + travel * 16, 1 - travel * 1.25, 0, dir > 0);
        if (travel > 0.73 && impact < 175) {
          const cut = clamp((impact + 94) / 269);
          fx(0, a.x + dir * 13, 14, 20 + 16 * cut, 1 - cut ** 3, dir * (cut * 92 - 35), dir < 0);
        }
      }
    }

    if (time >= launch - 90 && impact < 400) {
      if (response === 'defend') d.pose = 'guard';
      if (response === 'counter') d.pose = 'wind';
    }
    if ((blocked || reflected) && impact >= -150 && impact < 295) {
      const bounce = clamp((impact + 150) / 445);
      d.pose = 'guard';
      fx(4, d.x - dir * 10, 13, 27 + 8 * arc(bounce), arc(bounce) * 0.94, 90 * bounce);
      if (reflected && impact > 110) d.pose = 'swing';
    }
    if (reflected && impact >= 0 && age < 0) {
      const back = clamp((impact - 100) / (hit - contact - 100));
      fx(2, home[opponent] - dir * (10 + back * 44), 14 + 6 * arc(back), 16 + back * 9, 1, back * 250);
    }
    if (age >= 0) {
      const victim = actors[target],
        push = target === 1 ? 1 : -1;
      const fall = clamp((age - 100) / (ko ? 490 : 360));
      const land = clamp((age - 545) / 195);
      if (age < 495 || ko) {
        victim.pose = blocked && !ko ? 'guard' : ko && fall === 1 ? 'down' : 'hurt';
        victim.x =
          home[target] + push * (ko ? 4 * ease(fall) : arc(fall) * (blocked ? 1.8 : special ? 6 : 4));
        victim.y = (ko ? 12 : blocked ? 0 : special ? 8 : 4) * arc(fall) + (ko ? 1.5 * arc(land) : 0);
        victim.tilt = push * arc(fall) * (ko ? 30 : blocked ? 1 : 9);
        victim.glow = 1.45 * (1 - clamp(age / 145));
      }
      if (ko && fall === 1) {
        const dust = clamp((age - 590) / 390);
        fx(6, victim.x - push * 6, 3, 16 + 14 * dust, 1 - dust, 0, push < 0);
        const winner = actors[target === 0 ? 1 : 0];
        winner.pose = 'cheer';
        winner.y = 6 * arc((age - 620) / 390);
      }
      if (age < 390) {
        const flash = clamp(age / 390),
          x = home[target] - push * 7;
        shake = Math.sin(age * 0.105) * (1 - clamp(age / 245)) * (special ? 1.45 : 0.64);
        fx(
          blocked ? 4 : reflected ? 2 : 1,
          x,
          13,
          (special ? 43 : 30) * (0.45 + 0.55 * ease(flash * 4)),
          1 - flash,
          flash * 48,
        );
        for (let i = 0; i < 9; i++) {
          const angle = ((i + 0.35) * 2 * Math.PI) / 9,
            r = 5 + ease(flash) * (14 + (i % 3) * 4);
          fx(
            1,
            x + r * Math.cos(angle),
            14 + r * Math.sin(angle) - 9 * flash * flash,
            4.3,
            1 - flash,
            angle * 57,
          );
        }
      }
      const drift = clamp(age / 760);
      effects.push(
        <b
          key="damage"
          className="loss-number"
          style={{
            left: unit(home[target]),
            opacity: clamp((1 - drift) * 5),
            transform:
              'translate(-50%,' +
              unit(-26 - 6 * arc(drift) - drift * 4) +
              ') rotate(-8deg) scale(' +
              (1 + 0.32 * arc(age / 285)) +
              ')',
          }}
        >
          {'−' + beat.damage}
        </b>,
      );
    }
  }
  return (
    <div className="stage-space" aria-hidden>
      <div className="ring" style={{ transform: 'translateX(' + unit(shake) + ')' }}>
        {actors.map(({ x, y, pose, tilt, glow }, i) => {
          const size = skins[i] === 'dragon' ? 45 : 41;
          return (
            <div key={i}>
              <i
                className="ground-shadow"
                style={{ ...place(x, 0, size * 0.62), height: unit(3), opacity: 0.43 - y * 0.018 }}
              />
              <div
                className="body-pose"
                style={{
                  ...place(x, y, size),
                  zIndex: i === beat?.from ? 2 : 1,
                  filter: glow ? 'brightness(' + (1 + glow) + ')' : undefined,
                }}
              >
                <div
                  style={{
                    transform:
                      'rotate(' +
                      tilt +
                      'deg) scaleX(' +
                      (i === 1 && jobs.includes(skins[i] as Job) ? -1 : 1) +
                      ')',
                  }}
                >
                  <Combatant skin={skins[i]} pose={pose} />
                </div>
              </div>
            </div>
          );
        })}
        {effects}
      </div>
    </div>
  );
}
