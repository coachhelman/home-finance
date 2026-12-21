// חלון ההתראות הנוכחי: שעת ההתראות האחרונה שכבר עברה היום, או null
export const slot=(hour,hours)=>{const p=hours.filter(h=>h<=hour);return p.length?Math.max(...p):null};
