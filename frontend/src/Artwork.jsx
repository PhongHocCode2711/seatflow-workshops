import React from 'react'

// Original geometric posters. The same viewBox works in cards and the detail sheet.
const steps = (count, draw) => Array.from({ length: count }, (_, i) => draw(i))

function Forms() {
  return <>
    <rect width="420" height="175" fill="#ded5ff"/>
    <g transform="translate(112 -12) rotate(-14 94 96)">
      <rect x="5" y="9" width="91" height="91" rx="45.5" fill="#773deb"/>
      <path d="M96 9h90v91H96z" fill="#202544"/>
      <path d="M96 55a46 46 0 0 1 90 0 46 46 0 0 1-90 0" fill="#fff5b9"/>
      <path d="M5 100h91v90a91 91 0 0 1-91-90" fill="#ff785c"/>
      <path d="M96 190v-90h90a90 90 0 0 1-90 90" fill="#5226ba"/>
      <g fill="none" stroke="#fff5ff" strokeWidth="2.4">
        {steps(6, i => <path key={i} d={'M' + (9 + i * 9) + ' 98v-1a48 48 0 0 1 48-48h39'}/>)}
      </g>
    </g>
    <path d="M334 32v22m-11-11h22M76 126v22m-11-11h22" stroke="#39216d" strokeWidth="2.4"/>
    <path d="M268 89l52 27-24 6-9 23z" stroke="#1e2032" strokeWidth="3" strokeLinejoin="round" fill="white"/>
    <g stroke="#5935b8" strokeWidth="1.5">
      <path d="M80 89h34m202-4h74" strokeDasharray="4 4"/>
      <rect x="357" y="81" width="8" height="8" fill="white"/>
    </g>
  </>
}

function Stack() {
  return <>
    <rect width="420" height="175" fill="#a7e6d5"/>
    <g stroke="#4dac9a" strokeWidth="1" fill="none">
      {steps(17, i => <path key={i} d={'M' + (i * 42 - 320) + ' 0l340 175m-680 0L' + (i * 42 - 320) + ' 0'}/>)}
      {steps(8, i => <path key={i} d={'M' + (i * 42 + 60) + ' 175l340 -175'}/>)}
    </g>
    <g transform="translate(228 42)" stroke="#00483f" strokeWidth="2.5">
      <ellipse cx="17" cy="99" rx="87" ry="28" fill="#51b19d" stroke="none"/>
      {['#005c51', '#048d76', '#00aa81'].map((color, i) => <g key={color} transform={'translate(0 ' + (2 - i) * 38 + ')'}>
        <path d="M-78 0v20a78 25 0 0 0 156 0V0Z" fill={color}/>
        <ellipse rx="78" ry="25" fill={i === 2 ? '#daff83' : '#77f6bd'}/>
        <circle cx="49" cy="29" r="3.5" fill="#e5ffb1" stroke="none"/>
      </g>)}
      <ellipse rx="31" ry="9.5" fill="#aeda59" />
    </g>
    <g fill="none" stroke="#005a4c" strokeWidth="3" strokeLinecap="round">
      <path d="M105 82h22v36h-22l-18 17M310 61h30V29h23M314 118h46l19-19"/>
      <circle cx="84" cy="138" r="5" fill="#daff83"/>
      <circle cx="368" cy="29" r="5" fill="#daff83"/>
      <circle cx="381" cy="96" r="5" fill="#daff83"/>
    </g>
  </>
}

function Waves() {
  return <>
    <rect width="420" height="175" fill="#ffcf8c"/>
    <circle cx="274" cy="70" r="56" fill="#fff1b2"/>
    <path d="M0 172Q75 20 181 95T425 52v130H0" fill="#ff8746"/>
    <path d="M0 165Q60 145 158 148T290 105T420 78V180H0" fill="#e74e29"/>
    <path d="M0 178Q80 87 188 156T420 105v78H0" fill="#7f3429"/>
    <g stroke="#652921" fill="none" strokeWidth="2.8" strokeLinejoin="round">
      <path d="M55 137l95-53 78 22 105-77 37 11"/>
      {[[55,137],[150,84],[228,106],[333,29],[370,40]].map(([x,y]) =>
        <circle key={x} cx={x} cy={y} r="6" fill="#fff3ca"/>)}
    </g>
    <path d="M150 95v79m78-58v59m105-134v134" stroke="#fff0c9" strokeDasharray="4 5" strokeWidth="2"/>
  </>
}

function Sound() {
  return <>
    <rect width="420" height="175" fill="#ffc1d4"/>
    <g transform="translate(172 94)">
      <circle r="102" fill="#302038"/>
      {steps(11, i => <circle key={i} r={47 + 5 * i} stroke="#795174" fill="none"/>)}
      <circle r="42" fill="#ff665e"/>
      <circle r="8" fill="#ffd8bf"/>
    </g>
    <path d="M244 12l93 22v85l-23 19V61l-70-18z" fill="#ea3e73"/>
    <path d="M244 30v79" stroke="#ea3e73" strokeWidth="23"/>
    <g fill="#eb316a" transform="rotate(-15 271 127)">
      <ellipse cx="225" cy="98" rx="30" ry="21"/>
      <ellipse cx="302" cy="139" rx="30" ry="21"/>
    </g>
    <path d="M310 17c26 2 44 17 46 36m-30-49c23 4 40 19 43 36" fill="none" stroke="#43223d" strokeWidth="3"/>
  </>
}

function Pixels() {
  return <>
    <rect width="420" height="175" fill="#bdd6ff"/>
    <g transform="translate(214 89) rotate(-32)">
      {steps(15, i => <rect key={i} x={-110 + 12 * i} y={-80 + 6 * i} width="108" height="108"
        fill={i % 3 === 1 ? '#3160ed' : '#94c2ff'} stroke="#142c7d" strokeWidth="2"/>)}
      <path d="M96 36L74 60l22 24m13-48l22 24-22 24" stroke="#122463" strokeWidth="6" fill="none"/>
    </g>
    <path d="M93 108h11m-5-6v12m235-82h14m-7-7v14" stroke="#193892" strokeWidth="3"/>
    <circle cx="138" cy="57" r="19" fill="#fff580"/>
  </>
}

function Letters() {
  return <>
    <rect width="420" height="175" fill="#e7ef9d"/>
    <path d="M0 35H420M0 88H420M0 145H420M142 0V175M311 0v175" stroke="#acb75b" strokeDasharray="5 3"/>
    <g transform="translate(208 89) rotate(-9)">
      <text x="-96" y="56" fontFamily="Georgia,serif" fontSize="181" fill="#1e4138">A</text>
      <text x="4" y="62" fontFamily="DM Sans Variable,sans-serif" fontSize="157" fontWeight="800" fill="#fa774b">a</text>
      <path d="M-108 72H109" stroke="#264832" strokeWidth="3"/>
    </g>
    <path d="M341 65v58m-31-29h62m-50-22 40 44m-40 0 40-44" stroke="#274032" strokeWidth="5"/>
  </>
}

const posters = { forms: Forms, stack: Stack, waves: Waves, sound: Sound, pixels: Pixels, letters: Letters }

export default function Artwork({ name }) {
  const Poster = posters[name] || Forms
  return <svg aria-hidden="true" viewBox="0 0 420 175" preserveAspectRatio="xMidYMid slice">
    <Poster />
  </svg>
}
