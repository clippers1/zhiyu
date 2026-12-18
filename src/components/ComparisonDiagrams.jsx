import React from "react";

// Keep the vessel pattern and nodule outline identical so only density changes.
function Nodule({ type }) {
  const outline = "M44 47C41 28 54 13 76 13C94 11 111 22 114 41C118 63 103 79 83 81C62 84 47 71 44 47Z";
  return (
    <g>
      <rect width="160" height="94" rx="10" fill="#263e4b" />
      <g fill="none" stroke="#95b9c4" strokeLinecap="round">
        <path d="M2 76Q45 65 72 45T158 23" strokeWidth="4" />
        <path d="M34 65Q51 39 48 5M64 51Q99 56 136 87M92 34Q115 22 124 3" strokeWidth="2.4" />
        <path d="M48 26L24 9M105 62Q121 55 155 60M114 16L100 4M36 64L42 87" strokeWidth="1.6" />
      </g>
      <path d={outline} fill="#ecf6f8" fillOpacity={type === "solid" ? 1 : 0.33} />
      {type === "mixed" && <path d="M59 50C58 39 68 30 80 32C90 34 96 41 94 52C92 63 79 66 70 63Q60 60 59 50" fill="#ecf6f8" />}
    </g>
  );
}

function Artery({ type, lipid = false }) {
  const thick = type === "thick";
  return (
    <g>
      <path d="M0 12H160M0 82H160" stroke="#db9b8a" strokeWidth="10" />
      <path d="M0 12H160M0 82H160" stroke="#f8d8cb" strokeWidth="5" />
      <path d={thick ? "M0 23H160M0 71H160" : "M0 18H160M0 76H160"} stroke="#c67469" strokeWidth={thick ? 12 : 3} />
      {lipid && <Dots points={[[32, 37], [57, 28], [82, 40], [99, 27], [123, 38], [38, 56]]} />}
      {(type === "plaque" || type === "deposit") && <path d="M33 76C55 76 58 52 81 52S111 76 130 76Z" fill="#f5cf82" stroke="#b57029" strokeWidth="2" />}
      {!lipid && <path d="M18 43H142M135 37L142 43L135 49" stroke="#39847f" strokeWidth="2.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />}
    </g>
  );
}

function Dots({ points, fill = "#efad38", r = 4 }) {
  return points.map(([x, y, radius], i) => <circle key={i} cx={x} cy={y} r={radius ?? r} fill={fill} />);
}

function Inclusion({ type }) {
  return (
    <g>
      <rect x="14" y="14" width="132" height="66" rx="10" fill="#efb7a3" />
      <ellipse cx="80" cy="47" rx="39" ry="29" stroke="#ffeadb" strokeWidth="4" fill={type === "solid" ? "#cf695e" : "#53b8c2"} />
      {type !== "fluid" && (
        <Dots points={type === "mixed" ? [[81, 67], [95, 62], [106, 52]] :
          [[56, 43], [71, 34], [74, 51], [88, 42], [101, 50], [93, 61], [76, 66], [99, 34]]}
          r={8} fill="#e78877" />
      )}
    </g>
  );
}

function Liver({ type }) {
  return [0, 1, 2, 3, 4, 5].map(i => (
    <g key={i} transform={`translate(${33 + (i % 3) * 39 + (i < 3 ? 18 : 0)} ${i < 3 ? 28 : 63})`}>
      <path d="M0 -21L18 -11V11L0 21L-18 11V-11Z" fill="#f1b49e" stroke="#d68e7c" strokeWidth="1.5" />
      <circle cx="9" cy="2" r="5" fill="#95526d" />
      <Dots fill="#f8d254" points={type === "few" ? [[-9, 7, 3], [-1, -10, 2.5]] :
        [[-9, 7, 3], [-1, -10, 2.5], [-6, -2, 6], [2, 9, 4], [10, -8, 3]]} />
    </g>
  ));
}

function Mucosa({ type }) {
  return (
    <g>
      <rect x="14" y="18" width="132" height="60" fill="#efad99" rx="4" />
      <path stroke="#c86d61" strokeWidth="7" d="M14 77H146" />
      {Array.from({ length: 12 }, (_, i) => (
        <g key={i} transform={`translate(${19.5 + i * 11} 18)`}>
          <circle r="6" fill="#d77f72" />
          {(type === "intact" || [0, 3, 7, 10].includes(i)) &&
            <path d="M0 2C5 16 -4 22 0 42" stroke="#fff3d5" fill="none" strokeWidth="6" strokeLinecap="round" />}
        </g>
      ))}
    </g>
  );
}

function Bile({ type }) {
  return (
    <g>
      <path d="M148 32C107 33 99 13 54 13C3 13 2 85 54 81C97 77 108 44 148 44" stroke="#599072" strokeWidth="6" fill="#b4daba" />
      {type === "polyp" ? <g fill="#dd7858">
        <rect x="55" y="14" width="7" height="15" />
        <circle cx="58" cy="32" r="10" />
      </g> : <path d="M40 70L43 58L55 55L64 66L58 77L47 77ZM64 70L66 62L75 61L80 69L72 74Z" fill="#f9c356" stroke="#b88932" strokeWidth="1.5" />}
    </g>
  );
}

function Renal({ type }) {
  const wide = type === "dilated";
  return (
    <g>
      <path d="M89 45C112 18 80 4 55 9C15 16 15 76 54 84C91 92 105 66 89 45Z" fill="#edb19d" stroke="#cf7967" strokeWidth="6" />
      <path d="M83 46Q121 43 124 86" stroke="#d8ae73" strokeWidth="7" fill="none" />
      <g fill={wide ? "#48aeba" : "#ffe2b5"}>
        <path d="M66 23L79 46L65 70M49 37L79 46L49 56" stroke={wide ? "#48aeba" : "#ffe2b5"} fill="none" strokeWidth={wide ? 8 : 4} strokeLinecap="round" />
        <ellipse cx="83" cy="46" rx={wide ? 19 : 12} ry={wide ? 13 : 7} />
      </g>
      {type === "cyst" && <circle cx="43" cy="26" r="12" fill="#48aeba" stroke="#fff3d4" strokeWidth="3" />}
      {type === "stone" && <path d="M61 58L66 49L74 51L78 60L71 66L63 65Z" fill="#f6bd40" stroke="#b57628" strokeWidth="1.5" />}
    </g>
  );
}

function Bone({ type }) {
  const dense = type === "close";
  return (
    <g strokeLinecap="round" strokeLinejoin="round" fill="none" stroke="#c39866" strokeWidth={dense ? 5 : 2.5}>
      {Array.from({ length: 7 }, (_, i) => (
        <g key={i} transform={`translate(${16 + i * 18} 12)`}>
          <path d="M0 0L4 17L-1 34L3 53L0 70M18 0L22 17L17 34L21 53L18 70" />
          {dense && <path d="M0 0L22 17L-1 34L21 53L0 70" />}
          <path d={i % 2 ? "M4 17H22M3 53H21" : "M0 0H18M-1 34H17M0 70H18"} />
          {dense && <path d="M0 0H18M4 17H22M-1 34H17M3 53H21M0 70H18" />}
        </g>
      ))}
    </g>
  );
}

function Valve({ type }) {
  const open = type === "open";
  return (
    <g>
      <rect x="12" y="12" width="136" height="70" rx="6" fill="#c86a5d" />
      {[1, -1].map(side => <path key={side} transform={side < 0 ? "translate(0 94) scale(1 -1)" : undefined}
        d={open ? "M61 12Q77 24 94 24" : "M61 12Q76 41 94 41"}
        stroke="#fcd29c" strokeWidth="6" strokeLinecap="round" fill="none" />)}
      <path d={open ? "M28 47H131L122 39M131 47L122 55" : "M131 47H28L37 39M28 47L37 55"} stroke="#fffbda" fill="none" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    </g>
  );
}

function Glucose({ type }) {
  return (
    <g>
      <circle cx="120" cy="47" r="34" fill="#78c2c9" />
      <circle cx="132" cy="54" r="12" fill="#31667e" />
      <Dots points={[[21, 26], [41, 42], [21, 67]]} fill="#cf7061" r={12} />
      <Dots points={[[40, 19], [11, 46], [55, 72], [42, 63]]} />
      <Dots points={[[84, 18], [76, 11], [87, 9]]} fill="#11888d" r={3.5} />
      {type === "signal" ? <Dots points={[[65, 28], [68, 48], [77, 62]]} /> : <>
        <Dots points={[[59, 47], [108, 40], [115, 61], [122, 29]]} />
        <path d="M68 47H94L88 41M94 47L88 53" stroke="#195861" fill="none" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      </>}
    </g>
  );
}

const drawings = {
  nodule: Nodule, artery: Artery, lipid: Artery, inclusion: Inclusion,
  liver: Liver, mucosa: Mucosa, bile: Bile, renal: Renal,
  bone: Bone, valve: Valve, glucose: Glucose,
};

export default function ComparisonDiagram({ plate, type }) {
  const Drawing = drawings[plate];
  return (
    <svg viewBox="0 0 160 94" aria-hidden="true">
      <rect width="160" height="94" rx="10" fill="#edf8f7" />
      <Drawing type={type} lipid={plate === "lipid"} />
    </svg>
  );
}
