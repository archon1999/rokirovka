import { Icon } from "../../shared/Icon";
import { useState } from "react";
import { IconButton, Tooltip } from "@mui/material";
import type { Run } from "../../shared/types";
import { rankRacers, type Racer } from "./race-model";

export function RaceKnight() {
  return <svg viewBox="0 0 40 44" fill="none" aria-hidden="true"><path d="M8 35c0-9 3-14 10-20l-8 2-3-4L16 3l7 4 3-5c9 8 10 21 4 31l-1 2H8Z" fill="currentColor" /><path d="M8 35h22l3 6H5l3-6Z" fill="currentColor" /><path d="M24 12c5 7 5 12 1 20" stroke="var(--surface)" strokeWidth="2" strokeLinecap="round"/><circle cx="16" cy="10" r="1.3" fill="var(--surface)" /></svg>;
}

export function RaceTrack({ players, ownId, run, finished = false }: {
  players: Racer[]; ownId?: number; run?: Run; finished?: boolean;
}) {
  const [expanded, setExpanded] = useState(false);
  const ranked = rankRacers(players, ownId, run);
  const leader = ranked[0];
  const own = ranked.find((player) => player.id === ownId);
  const place = ranked.findIndex((player) => player.id === ownId) + 1;
  const domain = Math.max(10, Math.ceil((leader?.score || 0) / 10) * 10);
  return <section className={"race-track" + (finished ? " is-finished" : "")} data-expanded={expanded} aria-label="Poyga yo‘laklari">
    <div className="race-track-heading"><span><Icon name={finished ? "Trophy" : "Flag"} size={17} /><strong>{finished ? "Yakuniy natijalar" : "Poyga yo‘laklari"}</strong></span><small>{ranked.length} ishtirokchi</small><Tooltip title={expanded ? "Jadvalni yig‘ish" : "Barcha ishtirokchilar"}><IconButton size="small" className="race-expand" aria-label={expanded ? "Poyga jadvalini yig‘ish" : "Poyga jadvalini ochish"} aria-expanded={expanded} onClick={() => setExpanded((value) => !value)}><Icon name={expanded ? "ChevronUp" : "ChevronDown"} size={16} /></IconButton></Tooltip></div>
    {own && <div className="race-position" role="status"><strong>{place}<small> / {ranked.length}</small></strong><span>{finished ? "Sizning o‘rningiz" : "Sizning o‘rningiz hozir"}<b>{finished && place === 1 ? "G‘alaba!" : own.score === leader?.score ? "Yetakchi bilan teng hisob" : `${finished ? "G‘olibdan" : "Yetakchigacha"} ${leader.score - own.score} masala${finished ? " farq" : ""}`}</b></span><Icon name={place === 1 && finished ? "Trophy" : "TrendingUp"} size={22} /></div>}
    <div className="race-lanes">
      {ranked.map((player, i) => <div className={"race-lane" + (player.id === ownId ? " is-own" : "") + (player.id === ownId || i === 0 || (leader?.id === ownId && i === 1) ? " is-preview" : "")} key={player.id} style={{ "--racer-color": `var(--racer-${player.id % 4})` } as React.CSSProperties}>
        <div className="race-lane-label"><span className="race-place">{i + 1}</span><strong title={player.name}>{player.name}{player.id === ownId && <small>siz</small>}</strong>{player.mistakes > 0 && <small className="race-lane-mistakes">{player.mistakes} xato</small>}<b key={player.score} className="race-score">{player.score}<small>yechildi</small></b></div>
        <div className="race-lane-road" role="meter" aria-label={`${player.name}: yechilgan masalalar`} aria-valuemin={0} aria-valuemax={domain} aria-valuenow={player.score}>
          <span className="race-lane-distance" style={{ width: `${player.score / domain * 100}%` }} />
          <span className="race-lane-marker" style={{ left: `calc(14px + (100% - 28px) * ${player.score / domain})` }}><RaceKnight /></span>
        </div>
      </div>)}
    </div>
    <div className="race-track-scale" aria-hidden="true"><span>0</span><span>Yechilgan masalalar</span><span>{domain}</span></div>
  </section>;
}

export function RaceClock({ seconds, finished, waiting }: { seconds: number; finished: boolean; waiting: boolean }) {
  return <div className={"race-clock" + (seconds <= 20 && !waiting && !finished ? " time-low" : "")}>
    <div className="race-clock-label"><span><Icon name="Flag" size={16} />{finished ? "Siz uchun yakunlandi" : waiting ? "Startga tayyor" : "Poyga davom etmoqda"}</span><small>3 DAQIQA</small></div>
    <strong role={finished || waiting ? undefined : "timer"} aria-label="Poygada qolgan vaqt">{finished ? "Finish" : waiting ? "Tayyorlaning" : `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`}</strong>
    <div className="race-time-track" aria-hidden="true"><span style={{ width: `${Math.max(0, Math.min(100, seconds / 180 * 100))}%` }} /></div>
  </div>;
}
