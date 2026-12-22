import { createElement, useEffect, useRef, useState } from "react";
import { Box, Checkbox, FormControlLabel, IconButton, MenuItem, Popover, Slider, Stack, Tooltip, Typography, useTheme } from "@mui/material";
import { Snowflake, ChevronLeft, ChevronRight } from "lucide-react";

const modes = {tree:"Bayram archasi", snow:"Piksel qor", lights:"Bayram chiroqlari", frost:"Qirovli hoshiya", fireworks:"Yangi yil salyuti", random:"Tasodifiy", off:"O‘chirish"};
type Mode = keyof typeof modes;
type Settings = {mode: Mode; sound:boolean; music:boolean; volume:number; musicVolume:number; snowMotion:boolean|null; snowman:boolean; surprises:boolean};
interface WinterEngine extends HTMLElement {
  prefs?: Settings;
  effect: Mode | null;
  scene?: {isMoving(effect:Mode):boolean};
  player?: {title:string; skip(step:number):void};
  change(value:Partial<Settings>):void;
}

export function WinterMenu(){
  const theme=useTheme();
  const engine=useRef<WinterEngine|null>(null);
  const [anchor,setAnchor]=useState<HTMLElement|null>(null);
  const [,refresh]=useState(0);
  useEffect(()=>{
    const element=engine.current;
    const changed=()=>refresh(n=>n+1);
    element?.addEventListener("winter-state",changed);
    return ()=>element?.removeEventListener("winter-state",changed);
  },[]);
  const state=engine.current?.prefs;
  return <>
    {createElement("winter-holiday",{ref:engine, "storage-key":"rokirovka:winter:v1", "compact-snow":"", "snowman-top":"", "trigger-selector":"[data-rokirovka-winter-trigger]",lang:"uz",pine:theme.palette.primary.main,ice:theme.palette.text.secondary,gold:"#c5a66a",style:{display:"none"}})}
    <Tooltip title="Yangi yil"><IconButton data-rokirovka-winter-trigger aria-label="Yangi yil" aria-haspopup="dialog" aria-expanded={!!anchor} onClick={e=>setAnchor(e.currentTarget)}><Snowflake size={18}/></IconButton></Tooltip>
    <Popover open={!!anchor} anchorEl={anchor} onClose={()=>setAnchor(null)} anchorOrigin={{vertical:"bottom",horizontal:"right"}} transformOrigin={{vertical:"top",horizontal:"right"}} slotProps={{paper:{role:"dialog","aria-label":"Yangi yil",sx:{p:1,width:256,maxWidth:"calc(100vw - 24px)"}}}}>
      <Typography variant="subtitle1" sx={{px:1,py:.5}}>Yangi yil</Typography>
      <Box role="group" aria-label="Bayram effektlari">{Object.entries(modes).map(([key,label])=><MenuItem key={key} dense role="menuitemradio" aria-checked={state?.mode===key} selected={state?.mode===key} onClick={()=>engine.current?.change({mode:key as Mode})}>
        {label}{state?.mode===key && <Box component="span" sx={{ml:"auto",color:"primary.main"}}>✓</Box>}
      </MenuItem>)}</Box>
      {state && <Stack sx={{p:1}}>
        {engine.current?.effect === "snow" && <>
          <FormControlLabel label="Qor animatsiyasini yoqish" control={<Checkbox size="small" checked={engine.current?.scene?.isMoving("snow") ?? false} onChange={(_,v)=>engine.current?.change({snowMotion:v})}/>}/>
          <FormControlLabel label="Qor odamni ko‘rsatish" control={<Checkbox size="small" checked={state.snowman} onChange={(_,v)=>engine.current?.change({snowman:v})}/>}/>
        </>}
        <FormControlLabel label={<Box><Typography variant="body2">Bayram syurprizlari</Typography><Typography variant="caption" color="text.secondary">30 daqiqa · 1 soat · 2 soat</Typography></Box>} control={<Checkbox size="small" checked={state.surprises} disabled={state.mode==="off"} onChange={(_,v)=>engine.current?.change({surprises:v})}/>}/>
        {(["sound","music"] as const).map(flag=>{
        const volume=flag==="sound"?"volume":"musicVolume";
        const label=flag==="sound"?"Ovoz effektlari":"Bayram musiqasi";
        return <Box key={flag}><FormControlLabel label={label} control={<Checkbox size="small" checked={state[flag]} disabled={state.mode==="off"} onChange={(_,v)=>engine.current?.change({[flag]:v})}/>}/>
          {state[flag]&&state.mode!=="off"&&<Slider size="small" aria-label={label+" balandligi"} value={state[volume]} onChange={(_,v)=>{if(typeof v==="number")engine.current?.change({[volume]:v});}}/>}</Box>;
      })}{state.music && state.mode!=="off" && <Stack direction="row" alignItems="center" justifyContent="space-between"><IconButton aria-label="Avvalgi qo‘shiq" onClick={()=>engine.current?.player?.skip(-1)}><ChevronLeft/></IconButton><Typography variant="caption">{engine.current?.player?.title}</Typography><IconButton aria-label="Keyingi qo‘shiq" onClick={()=>engine.current?.player?.skip(1)}><ChevronRight/></IconButton></Stack>}</Stack>}
    </Popover>
  </>;
}
