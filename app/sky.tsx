function Palm({ x, h }: { x: number; h: number }) {
  return (
    <g transform={`translate(${x} ${114 - h}) scale(${h / 90})`} fill="#2259b9">
      <path d="M-1 0 Q6 32 -5 91 H1 Q8 38 1 0" />
      {[0, 1, 2, 3, 4, 5, 6].map((i) => (
        <path
          key={i}
          transform={`rotate(${[-49, -18, 14, 53, 94, 142, 184][i]})`}
          d="M0 0 Q17 -15 29 4 L20 -1 L21 1 L13 -3 L14 -1 L9 -2 Z"
        />
      ))}
    </g>
  );
}
export default function Sky() {
  return (
    <svg className="sky" viewBox="0 0 530 115" aria-hidden="true">
      <defs>
        <pattern id="glass" width="5" height="6" patternUnits="userSpaceOnUse">
          <rect width="5" height="6" fill="#477fe1" />
          <path stroke="#d7eaff" d="M1 2h2" />
        </pattern>
      </defs>
      <circle cx="386" cy="62" r="40" fill="#ffb64c" />
      <path
        fill="#dfecff"
        d="M0 115L63 96L87 97L137 77L156 80L212 57L230 65L245 62L282 77L321 61L342 66L364 57L393 72L423 54L459 67L480 62L530 85V115"
      />
      <path
        fill="#afceff"
        d="M36 115L141 91L185 92L241 76L280 88L311 81L354 89L412 71L442 80L504 68L530 78V115"
      />
      <path
        fill="#7daaf3"
        d="M80 115v-9h27v-9h10v-5h16v12h17V83h14V70h10v20h19V69h16v29h40V75h45v10h32V69h15v24h24V77h17v14h19V81h15v18h34v-8h13v13h30V94h23v10h14v11"
      />
      <g fill="#336dd2">
        <path d="M177 114V74h4V56l17 6v52M215 115V43l18-9v81M220 43V19h1v24M250 115V39h3v-6h3v-5h9v5h4v6h3v76M281 115V55h20v60M306 115V65h18v50M352 115V86h6V68h3V53l4-8 4 8v15h3v18h6v29" />
        <path
          fill="url(#glass)"
          d="M181 62h11v50h-11zM216 46h11v65h-11zM254 40h13v67h-13zM282 56h14v57h-14zM308 66h10v46h-10z"
        />
      </g>
      <path
        fill="#194fae"
        d="M72 115v-4h33v-6h35v-6h16V88h16v14h24V81h15v14h20V71h19v25h10v-9h22v15h18V81h13v12h20v-8h16v17h31V91h17v16h33v-6h21v6h30v-6h18v8h31v6"
      />
      <Palm x={114} h={52} />
      <Palm x={138} h={69} />
      <Palm x={435} h={66} />
      <Palm x={474} h={91} />
      <Palm x={506} h={48} />
    </svg>
  );
}
