const sky = document.querySelector("#sky");
const ctx = sky.getContext("2d");
function draw() {
  const w = sky.clientWidth, h = sky.clientHeight;
  const scale = Math.min(devicePixelRatio, 2);
  sky.width = w * scale;
  sky.height = h * scale;
  ctx.scale(scale, scale);
  let seed = 19;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < w * h / 1900; i++) {
    const x = random() * w, y = random() * h;
    ctx.fillStyle = 'rgba(185,202,255,' + random() * (x < w/2 ? .34 : .85) + ')';
    ctx.beginPath();
    ctx.arc(x, y, .25 + random() ** 4 * 1.15, 0, Math.PI*2);
    ctx.fill();
  }
  const ink = ctx.createLinearGradient(0,0,w,0);
  ink.addColorStop(0,"#5658f76e");
  ink.addColorStop(.23,"#6869ff12");
  ink.addColorStop(.6,"#6952ff88");
  ink.addColorStop(1,"#589dffad");
  ctx.strokeStyle = ink;
  ctx.lineWidth = .65;
  for(let i=0;i<40;i++){
    const t=i/40;
    ctx.beginPath();
    ctx.moveTo(0,h*(.78+t*.2));
    ctx.bezierCurveTo(w*.35,h*(1.08-t*.23),w*.48,h*(.65+t*.54),w*.7,h*(.65+t*.14));
    ctx.bezierCurveTo(w*.87,h*(.65-t*.34),w*.95,h*(.25+t*.58),w,h*(.29+t*.4));
    ctx.stroke();
  }
}
new ResizeObserver(draw).observe(sky);
