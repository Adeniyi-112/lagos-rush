const canvas=document.getElementById("gameCanvas"),ctx=canvas.getContext("2d");
const scoreEl=document.getElementById("score"),bestEl=document.getElementById("best"),speedEl=document.getElementById("speed"),coinsEl=document.getElementById("coins"),overlay=document.getElementById("overlay"),startBtn=document.getElementById("startBtn");
let running=false,score=0,coins=0,best=Number(localStorage.getItem("lagosRushBest")||0),speed=1,roadOffset=0,lastTime=0,spawnTimer=0,coinTimer=0,obstacles=[],pickups=[],width=0,height=0,dpr=1;
const player={lane:1,y:0,width:40,height:68},trafficColors=["#d84b43","#347fc2","#e7e9ed","#26976b","#9563b8"];
bestEl.textContent=best;
function resizeCanvas(){const r=canvas.getBoundingClientRect();dpr=Math.min(devicePixelRatio||1,2);width=r.width;height=r.height;canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);player.y=height-96;draw()}
window.addEventListener("resize",resizeCanvas);
function getRoad(){const roadWidth=width*.70;return{left:(width-roadWidth)/2,width:roadWidth,laneWidth:roadWidth/3}}
function rounded(x,y,w,h,r){ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fill()}
function drawRoad(){const road=getRoad();
 const grass=ctx.createLinearGradient(0,0,width,height);grass.addColorStop(0,"#526b43");grass.addColorStop(1,"#263e32");ctx.fillStyle=grass;ctx.fillRect(0,0,width,height);
 // Passing city blocks and roadside palms
 for(let y=-90+(roadOffset%115);y<height+100;y+=115){ctx.fillStyle="#8c765b";ctx.fillRect(5,y,Math.max(10,road.left-16),45);ctx.fillStyle="#b39a70";ctx.fillRect(10,y+5,Math.max(5,road.left-28),7);ctx.fillStyle="#425c43";ctx.beginPath();ctx.arc(road.left+road.width+25,y+23,13,0,Math.PI*2);ctx.fill();ctx.fillStyle="#6b8a4d";ctx.beginPath();ctx.arc(road.left+road.width+25,y+18,10,0,Math.PI*2);ctx.fill()}
 // Asphalt and shoulder
 ctx.fillStyle="#9b9b91";ctx.fillRect(road.left-7,0,road.width+14,height);ctx.fillStyle="#30363d";ctx.fillRect(road.left,0,road.width,height);
 // Subtle road texture
 ctx.fillStyle="#ffffff08";for(let y=0;y<height;y+=36){ctx.fillRect(road.left+12,y,road.width-24,1)}
 // Red-white rumble strips at road edges
 const stripeH=24;for(let y=-stripeH+(roadOffset%stripeH);y<height;y+=stripeH){ctx.fillStyle="#f3eee0";ctx.fillRect(road.left-6,y,6,stripeH/2);ctx.fillRect(road.left+road.width,y,6,stripeH/2);ctx.fillStyle="#d84b43";ctx.fillRect(road.left-6,y+stripeH/2,6,stripeH/2);ctx.fillRect(road.left+road.width,y+stripeH/2,6,stripeH/2)}
 // Lane markers
 ctx.strokeStyle="#e9e5d3";ctx.lineWidth=3;ctx.setLineDash([27,24]);for(let lane=1;lane<=2;lane++){const x=road.left+road.laneWidth*lane;ctx.beginPath();ctx.moveTo(x,-60+roadOffset);ctx.lineTo(x,height);ctx.stroke()}ctx.setLineDash([]);
 roadOffset=(roadOffset+speed*3.1)%48;return road}
function drawCar(x,y,color,w=42,h=70,isPlayer=false){ctx.save();ctx.shadowColor="#0009";ctx.shadowBlur=8;ctx.shadowOffsetY=5;ctx.fillStyle=color;rounded(x+2,y,w-4,h,10);ctx.restore();
 // bumpers, wheels
 ctx.fillStyle="#10151b";rounded(x-3,y+13,7,17,3);rounded(x+w-4,y+13,7,17,3);rounded(x-3,y+h-29,7,17,3);rounded(x+w-4,y+h-29,7,17,3);
 ctx.fillStyle=isPlayer?"#d8f3ff":"#b9d2df";rounded(x+7,y+12,w-14,19,5);ctx.fillStyle="#263442";rounded(x+8,y+37,w-16,13,3);
 ctx.fillStyle="#fff3ad";rounded(x+5,y+3,8,4,2);rounded(x+w-13,y+3,8,4,2);ctx.fillStyle="#ef5149";rounded(x+5,y+h-7,8,4,2);rounded(x+w-13,y+h-7,8,4,2);
 if(isPlayer){ctx.fillStyle="#202a35";ctx.fillRect(x+w/2-2,y+25,4,10);ctx.fillStyle="#fff";ctx.fillRect(x+w/2-1,y+4,2,5)}ctx.restore()}
function drawDanfo(x,y){ctx.fillStyle="#111";ctx.fillRect(x-3,y+13,7,18);ctx.fillRect(x+38,y+13,7,18);ctx.fillStyle="#f0c62d";ctx.beginPath();ctx.roundRect(x,y,42,86,7);ctx.fill();ctx.fillStyle="#293847";ctx.fillRect(x+6,y+10,30,18);ctx.fillStyle="#1a2028";ctx.fillRect(x+7,y+35,28,26);ctx.fillStyle="#fff";ctx.font="bold 8px Arial";ctx.textAlign="center";ctx.fillText("LAGOS",x+21,y+73);ctx.fillStyle="#ed493e";ctx.fillRect(x+5,y+79,7,4);ctx.fillRect(x+30,y+79,7,4)}
function drawCoin(x,y){ctx.fillStyle="#ffc83d";ctx.beginPath();ctx.arc(x,y,10,0,Math.PI*2);ctx.fill();ctx.strokeStyle="#9a650d";ctx.lineWidth=2;ctx.stroke();ctx.fillStyle="#805000";ctx.font="bold 13px Arial";ctx.textAlign="center";ctx.fillText("₦",x,y+5)}
function draw(){if(!width||!height)return;ctx.clearRect(0,0,width,height);const road=drawRoad();
 for(const o of obstacles){const x=road.left+road.laneWidth*o.lane+(road.laneWidth-42)/2;if(o.type==="danfo")drawDanfo(x,o.y);else drawCar(x,o.y,o.color,42,o.height)}
 for(const c of pickups)drawCoin(road.left+road.laneWidth*c.lane+road.laneWidth/2,c.y);
 const px=road.left+road.laneWidth*player.lane+(road.laneWidth-player.width)/2;drawCar(px,player.y,"#ffb52e",player.width,player.height,true)}
function move(d){if(running)player.lane=Math.max(0,Math.min(2,player.lane+d))}
document.getElementById("leftBtn").addEventListener("pointerdown",e=>{e.preventDefault();move(-1)});document.getElementById("rightBtn").addEventListener("pointerdown",e=>{e.preventDefault();move(1)});
document.addEventListener("keydown",e=>{if(["ArrowLeft","ArrowRight","a","d","A","D"].includes(e.key))e.preventDefault();if(e.key==="ArrowLeft"||e.key.toLowerCase()==="a")move(-1);if(e.key==="ArrowRight"||e.key.toLowerCase()==="d")move(1)});
function spawnObstacle(){const lane=Math.floor(Math.random()*3),danfo=Math.random()>.68;obstacles.push({lane,y:-100,height:danfo?86:70,type:danfo?"danfo":"car",color:danfo?"#e9bd24":trafficColors[Math.floor(Math.random()*trafficColors.length)]})}
function spawnCoin(){pickups.push({lane:Math.floor(Math.random()*3),y:-20,collected:false})}
function hasCollision(o){if(o.lane!==player.lane)return false;return player.y+player.height-9>o.y+8&&player.y+9<o.y+o.height-8}
function endGame(){running=false;if(score>best){best=score;localStorage.setItem("lagosRushBest",String(best));bestEl.textContent=best}document.getElementById("overlayTitle").textContent="RACE OVER!";document.getElementById("overlayText").textContent="You scored "+score+" points and collected "+coins+" coins.";startBtn.textContent="RACE AGAIN";overlay.classList.remove("hidden")}
function update(delta){const step=delta/16.67;score+=Math.max(1,Math.floor(step));speed=1+Math.floor(score/450)*.15;spawnTimer+=delta;coinTimer+=delta;if(spawnTimer>=Math.max(520,1150-speed*100)){spawnObstacle();spawnTimer=0}if(coinTimer>=1700){if(Math.random()>.25)spawnCoin();coinTimer=0}
 const movement=4*speed*step;for(const o of obstacles){o.y+=movement;if(hasCollision(o)){endGame();return}}
 const center=player.y+player.height/2;for(const c of pickups){c.y+=movement;if(!c.collected&&c.lane===player.lane&&Math.abs(c.y-center)<29){c.collected=true;coins++}}
 obstacles=obstacles.filter(o=>o.y<height+110);pickups=pickups.filter(c=>c.y<height+25&&!c.collected);scoreEl.textContent=score;coinsEl.textContent=coins;speedEl.textContent=speed.toFixed(1)+"x"}
function frame(t){const delta=lastTime?Math.min(t-lastTime,50):16.67;lastTime=t;if(running)update(delta);draw();requestAnimationFrame(frame)}
startBtn.addEventListener("click",()=>{score=0;coins=0;speed=1;player.lane=1;obstacles=[];pickups=[];spawnTimer=0;coinTimer=0;lastTime=0;scoreEl.textContent="0";coinsEl.textContent="0";speedEl.textContent="1.0x";document.getElementById("overlayTitle").textContent="READY TO RUSH?";running=true;overlay.classList.add("hidden")});
resizeCanvas();requestAnimationFrame(frame);