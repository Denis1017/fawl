import React from "react";

// Оригинальные иллюстрации для каталога. Палитры также задают цвет подложки.
const themes = [
  ["#e0e8e4", "#1a4242", "#f7e3bc", "#90b2a1", "#ebac55"],
  ["#f1e4dc", "#963d33", "#ffe4b9", "#d78862", "#efb974"],
  ["#e0e8ee", "#294864", "#fff1ce", "#7dacc8", "#f1ca7a"],
  ["#eee8d7", "#edd5a1", "#422d22", "#b4874b", "#af4833"],
  ["#e4e6d9", "#3b4932", "#ffe9ba", "#9aa775", "#efad69"],
  ["#eee0e5", "#672c43", "#fbe1c2", "#c37682", "#f3b17c"],
  ["#e3eaec", "#bcd2d4", "#193842", "#5a8d98", "#c34430"],
  ["#e9e3dd", "#312e39", "#ffe5bd", "#827083", "#fd9265"]
];
const art = {
  "Герой нашего времени": [0,"mountains"], "Дубровский":[1,"house"],
  "Алые паруса":[6,"boat"], "Анна Каренина":[3,"train"],
  "Мёртвые души":[4,"house"], "Гранатовый браслет":[5,"flower"],
  "Мастер и Маргарита":[7,"cat"], "Преступление и наказание":[2,"city"],
  "Остров сокровищ":[3,"boat"], "Евгений Онегин":[0,"house"],
  "Моби Дик":[2,"boat"], "Вишнёвый сад":[5,"flower"],
  "Чайка":[6,"boat"], "Пиковая дама":[1,"cat"],
  "Белые ночи":[7,"city"], "Отцы и дети":[4,"mountains"]
};
function Picture({kind,colors}) {
  const [,bg,ink,mid,sun]=colors;
  const lines=Array.from({length:15},(_,i)=>i);
  return <g>
    {kind!=="flower" && <circle cx="92" cy="111" r="20" fill={sun}/>}
    {kind==="mountains" && <>
      <path fill={mid} d="M0 130L30 111 49 120 74 92 105 130 140 119V200H0Z"/>
      <path fill={ink} d="M46 123L74 92 92 115 73 103 77 113 69 106Z M12 124L30 111 47 120 30 116Z"/>
      <path fill={bg} d="M0 130L48 150 102 121 140 140V200H0Z"/>
      {lines.map(i=><path key={i} d={`M0 ${133+i*3} Q45 ${180+i} 140 ${114+i*5}`} fill="none" stroke={mid} strokeWidth=".65"/>)}
      {[11,20,29,116,124,104,97].map((x,i)=><path key={x} transform={`translate(${x} ${126+(i*19)%32})`} d="M0 0L-5 17H-3L-9 31H-6L-13 47H13L6 31H9L3 17H5Z" fill={ink}/>)}
    </>}
    {kind==="boat" && <>
      <path stroke={ink} fill="none" d="M65 90V166M43 111V166M88 115V166M28 103q6 -1 9 4q2 -6 9 -7M15 114q4 -1 7 3q2 -4 5 -5"/>
      <path d="M63 91Q36 128 46 154L63 156Z M67 99L87 153H67Z M41 116L18 157 41 154Q35 139 41 116 M90 122L119 157 91 153Z" fill={sun}/>
      <path fill={ink} d="M20 159Q65 167 119 159L99 173H37Z"/>
      {lines.map(i=><path key={i} d={`M-8 ${167+i*2.7}q18 -8 34 0t33 0t33 0t33 0t33 0`} stroke={i%3?ink:mid} fill={bg} strokeWidth="1.25"/>)}
    </>}
    {["house","city","train"].includes(kind) && <>
      <path d="M0 139L23 125 43 135 80 114 140 141V200H0Z" fill={mid}/>
      {kind==="house" && <g fill={ink}>
        <path d="M21 132L70 111 119 132Z M29 135H111V165H29Z M19 168H119V171H19Z"/>
        {[34,46,58,70,82,94].map(x=><rect key={x} x={x} y="139" width="9" height="26" fill={bg}/>)}
        <circle cx="70" cy="123" r="4" fill={bg}/>
        {[15,124].map(x=><ellipse key={x} cx={x} cy="137" rx="8" ry="36"/>)}
      </g>}
      {kind==="train" && <g fill={ink}>
        <path d="M0 136H80V144H108V126H119V144L127 145V159H0Z M0 167H140V171H0Z"/>
        {[6,18,30,42,54,66].map(x=><rect key={x} x={x} y="141" width="8" height="10" fill={bg}/>)}
        {[8,24,46,65,84,100,116].map(x=><circle key={x} cx={x} cy="160" r="6"/>)}
        <path d="M110 125Q102 114 85 116T51 106Q22 110 0 94V108Q22 120 44 117Q59 127 80 122Z"/>
      </g>}
      {kind==="city" && lines.map(i=><g key={i} transform={`translate(${i*10} ${121+(i*29)%38})`}><path fill={ink} d="M0 0L5 -12 10 0V55H0Z"/><path stroke={bg} strokeDasharray="3" d="M3 3V33 M7 3V33"/></g>)}
      {lines.map(i=><path key={i} d={`M0 ${173+i*2}q36 -5 72 0t72 0`} fill={bg} stroke={i%2?mid:ink} strokeWidth=".65"/>)}
    </>}
    {kind==="cat" && <>
      <path fill={ink} d="M33 193Q20 167 57 143L47 121 49 98 68 111H81L99 98 97 125 84 145Q106 175 98 193Z"/>
      <path stroke={ink} strokeWidth="5" fill="none" d="M56 185Q13 194 19 146T9 113"/>
      <path fill={bg} d="M54 122Q63 121 70 132Q58 132 54 122M92 122Q84 121 76 132Q87 132 92 122M69 137H77L73 140Z"/>
      <path stroke={bg} d="M39 132L62 138 40 137 M106 132L84 138 110 137"/>
    </>}
    {kind==="flower" && <g transform="translate(70 138)">
      {lines.map(i=><ellipse key={i} rx="12" ry="35" cy="-19" transform={`rotate(${i*24})`} fill="none" stroke={ink}/>)}
      <circle r="17" fill={sun}/><circle r="11" fill={bg}/>
    </g>}
  </g>;
}
export default function Cover({book}) {
  const [index,kind]=Object.hasOwn(art,book.title)?art[book.title]:[(book.id||1)%8,"flower"];
  const colors=themes[index];
  return <div className="backdrop" style={{background:colors[0]}} aria-hidden="true">
    <div className="cover" style={{background:colors[1],color:colors[2]}}>
      <svg viewBox="0 0 140 200"><Picture kind={kind} colors={colors}/></svg>
      <span>{book.author}</span>
      <strong style={{fontSize:book.title.length>18?"11cqw":"13.2cqw"}}>{book.title}</strong>
    </div>
  </div>;
}
