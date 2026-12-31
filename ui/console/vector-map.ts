import type { Snapshot } from "./simulation.ts"

// Schematic positions mirror the four 3D plots. The transport model uses its own distances.
export const locations = [
  [282, 176],
  [718, 176],
  [282, 468],
  [718, 468],
] as const
type Surface = "pulse" | "cereal" | "orchard" | "fallow"

const patterns = `<defs>
  <linearGradient id="shine" x2=".85" y2="1"><stop stop-color="#fffdb5" stop-opacity=".25"/><stop offset=".5" stop-color="#faee86" stop-opacity=".02"/><stop offset="1" stop-color="#181d09" stop-opacity=".19"/></linearGradient>
  <linearGradient id="roof" x2="0" y2="1"><stop stop-color="#f1a271"/><stop offset=".49" stop-color="#d76037"/><stop offset=".5" stop-color="#993b21"/><stop offset="1" stop-color="#be502c"/></linearGradient>
  <radialGradient id="tank" cx=".35" cy=".3" r=".72"><stop stop-color="#fffdf4"/><stop offset=".72" stop-color="#b7c4c8"/><stop offset="1" stop-color="#7e8c8f"/></radialGradient>
  <g id="oak">
    <ellipse rx="12" ry="10" cx="4" cy="5" fill="#263421" opacity=".49"/>
    <path d="M-10 4Q-14-3-8-7Q-8-13 0-10Q7-13 9-6Q14-4 10 3Q10 10 3 10Q-5 13-10 4" fill="#345832"/>
    <circle r="7.5" cy="-3" fill="#558341"/><circle cx="-5" cy="1" r="5.5" fill="#689843"/><circle cx="-2" cy="-5" r="4.5" fill="#91b853"/>
  </g>
  <pattern id="wood" width="76" height="65" patternUnits="userSpaceOnUse">
    <use href="#oak" x="17" y="14"/><use href="#oak" x="54" y="19"/><use href="#oak" x="29" y="52"/><use href="#oak" x="68" y="45"/>
    <circle cx="35" cy="23" r="4" fill="#bdc864"/><circle cx="7" cy="39" r="3" fill="#b1bd58"/>
  </pattern>
  <pattern id="grass" width="57" height="43" patternUnits="userSpaceOnUse">
    <rect width="57" height="43" fill="#91a859"/><path d="M7 11h9m26 12h7M5 34h4M32 6h3" stroke="#bdc872" stroke-width="2" stroke-linecap="round"/>
    <path d="M29 17h4M17 29h4m17 7h8" stroke="#799649" stroke-width="2.5" stroke-linecap="round"/>
  </pattern>
  <pattern id="orchard" width="27" height="27" patternUnits="userSpaceOnUse">
    <rect width="27" height="27" fill="#7b9c40"/><path d="M0 14h27" stroke="#5d7931" stroke-width="16"/>
    <use href="#oak" transform="translate(13 13) scale(.88)"/><circle cx="9" cy="8" r="1.65" fill="#ffc357"/><circle cx="16" cy="14" r="1.5" fill="#ff724c"/>
  </pattern>
  <pattern id="cereal" width="20" height="10" patternUnits="userSpaceOnUse">
    <rect width="20" height="10" fill="#dbab3e"/><path d="M0 1h20" stroke="#9d7226" stroke-width="2"/><path d="M0 4h20" stroke="#ffd86c" stroke-width="3"/><path d="M0 7h20" stroke="#ffe798" stroke-dasharray="2 3"/>
  </pattern>
  <pattern id="pulse" width="18" height="11" patternUnits="userSpaceOnUse">
    <rect width="18" height="11" fill="#538634"/><path d="M0 6h18" stroke="#87bd3f" stroke-width="7"/><path d="M0 5h18" stroke="#c4dc65" stroke-dasharray="3 3" stroke-width="3" stroke-linecap="round"/>
  </pattern>
  <pattern id="fallow" width="13" height="9" patternUnits="userSpaceOnUse">
    <rect width="13" height="9" fill="#91623f"/><path d="M0 1h13" stroke="#75492c" stroke-width="2"/><path d="M0 4h13" stroke="#ba8854" stroke-width="2.5"/>
  </pattern>
  <path id="creek" d="M-48-600Q112-200 32-38T34 280Q67 379 2 523T44 865T-19 1280"/>
  <path id="lanes" d="M500-700V1330M92 58H908V586H92ZM92 301H908"/>
</defs>`

const terrain = `<rect x="-1300" y="-1100" width="3600" height="2900" fill="url(#grass)"/>
 <path fill="#7d9a48" d="M-700-700H1800V1300H-700Z M80 48v552H920V48Z" fill-rule="evenodd"/>
 <path fill="url(#wood)" fill-rule="evenodd" d="M-700-700H1800V1300H-700Z M85 47v550H915V47Z"/>
 <g fill="url(#grass)">
  <path d="M99-80Q81-244 172-408L453-493V-66Z M548-710H1240V-106Q991 50 839-25T548-99Z"/>
  <path d="M99 612L471 640V1052L24 1072Z M546 666L1030 628L1284 1119H546Z"/>
 </g>
 <g fill="none" stroke="#d3c58a" stroke-width="12">
  <path d="M-500-295L248-102Q351-61 492-105T849-227Q950-264 1341-207"/>
  <path d="M-400 762Q84 572 430 701T1120 691L1368 722"/>
 </g>
 <path fill="#86cfc3" stroke="#bac77e" stroke-width="14" d="M585-95C581-138 688-167 788-155S963-49 825-41S578-50 585-95"/>
 <path fill="#4ba8ac" d="M596-95C593-121 714-165 789-144S946-60 818-52S593-65 596-95"/>
 <g fill="url(#wood)"><path d="M111-358Q424-395 444-194L444-131L110-253Z M112 739L445 807L445 1102L95 1102Z M573 868L1091 783V1073H572Z"/></g>
 <path fill="url(#wood)" d="M555-53Q784 21 904-32V34H555Z M111 603H476V654L110 623Z"/>
 <use href="#creek" stroke="#c0c37b" stroke-width="52" fill="none"/><use href="#creek" stroke="#86cfc3" stroke-width="40" fill="none"/><use href="#creek" stroke="#4ba8ac" stroke-width="31" fill="none"/>
 <use href="#creek" stroke="#9cddd6" stroke-width="2.5" stroke-dasharray="12 7 32 76" fill="none"/>
 <use href="#lanes" stroke="#758943" stroke-width="20" fill="none"/><use href="#lanes" stroke="#d6b780" stroke-width="15" fill="none"/><use href="#lanes" stroke="#eee0ad" stroke-width="8" fill="none"/>
 <rect x="383" y="282" width="234" height="56" rx="8" fill="#d7c49e"/>
 <path d="M-800 342H1800" stroke="#dac18c" stroke-width="39"/><path d="M-800 342H1800" stroke="#555d5e" stroke-width="30"/>
 <path d="M-800 330H1800M-800 354H1800" stroke="#c1c5bf" stroke-width="1.6"/><path d="M-800 342H1800" stroke="#f8de88" stroke-dasharray="17 12" stroke-width="1.8"/>
 <path d="M107 365H458M542 365H893" stroke="#53482c" stroke-width="3"/><path d="M107 365H458M542 365H893" stroke="#f0d69b" stroke-width="6" stroke-dasharray="4 13"/>
 <path d="M109 286H364M636 286H891M109 315H364M636 315H891" stroke="url(#wood)" stroke-width="18"/>`

const mill = `<g transform="translate(500 301)">
 <rect x="-78" y="-10" width="167" height="35" rx="5" fill="#64533d" opacity=".35"/>
 <rect x="-85" y="-18" width="104" height="39" fill="#f1eada" stroke="#725b45" stroke-width="2"/>
 <rect x="-88" y="-26" width="110" height="39" rx="2" fill="url(#roof)" stroke="#773829" stroke-width="2"/>
 <path d="M-84-8H19" stroke="#ffcf97" stroke-width="2"/>
 <path d="M-80 17H16" stroke="#355054" stroke-width="5" stroke-dasharray="7 8"/>
 <path d="M20 0H67" stroke="#667174" stroke-width="6"/>
 <g fill="url(#tank)" stroke="#49565a" stroke-width="1.5"><circle cx="45" cy="0" r="19"/><circle cx="79" cy="3" r="14"/></g>
 <g fill="#728588"><circle cx="45" r="4"/><circle cx="79" cy="3" r="3"/></g>
 </g>`

function plot(kind: Surface, i: number) {
  const center = locations[i]
  if (!center) return ""
  return `<g class="parcel" data-do="plot:${String(i)}" transform="translate(${center.join(" ")})">
 <rect x="-177" y="-103" width="354" height="206" rx="9" fill="#4a5327"/>
 <rect x="-174" y="-100" width="348" height="200" rx="7" fill="url(#${kind})"/>
 <rect class="parcel-edge" x="-174" y="-100" width="348" height="200" rx="7" fill="url(#shine)"/>
 </g>`
}

function traffic(s: Snapshot) {
  return s.trucks
    .map((t) => {
      const trip = t.trip
      if (!trip) return ""
      const dock = (site: string) => (site === "highland" ? 26 : site === "port" ? 974 : 500)
      const start = dock(trip.from),
        end = dock(trip.to)
      const t01 = Math.min(
        1,
        Math.max(0, (s.tick - trip.departed) / Math.max(1, trip.due - trip.departed)),
      )
      const x = start + (end - start) * t01
      return `<g transform="translate(${String(x)} ${start < end ? "348" : "336"}) rotate(${start < end ? "0" : "180"})">
 <rect x="-27" y="-5" width="58" height="14" rx="2" fill="#303539"/>
 <rect x="-29" y="-6" width="42" height="12" rx="1.5" fill="#f7f3d9"/>
 <rect x="15" y="-6" width="13" height="12" rx="2" fill="#fb673f"/><path d="M24-5V5" stroke="#254850" stroke-width="3"/>
 </g>`
    })
    .join("")
}

export function valleyMap(s: Snapshot, kinds: Surface[]) {
  return `<svg viewBox="0 0 1000 640" preserveAspectRatio="none" aria-hidden="true">${patterns}${terrain}${kinds.map(plot).join("")}${mill}${traffic(s)}</svg>`
}
