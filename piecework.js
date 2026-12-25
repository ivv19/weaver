(() => {
  'use strict';
  const cap=12, perPick=6, price=4, breakTime=7;
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  function createPiecework(cue=()=>{}) {
    const s={};
    function reset(){
      Object.assign(s,{picks:0,garments:0,paid:0,fines:0,spent:0,coins:0,
        reserve:cap,relief:0,duet:false,deficit:0,pressure:0,untilFine:4,active:false,
        notice:'',noticeTime:0,clock:0});
    }
    function announce(name,message){
      s.notice=message;
      s.noticeTime=1.65;
      cue(name);
    }
    function tick(dt,active) {
      s.active=active;
      if(!active)return;
      s.noticeTime=Math.max(0,s.noticeTime-dt);
      s.clock+=dt;
      if(s.relief>0){
        const used=Math.min(dt,s.relief);
        s.relief-=used;
        dt-=used;
      }
      if(dt<=0)return;
      const prior=s.reserve;
      // Save a limited amount of piecework ahead. A mouse-down by itself
      // earns no time. Count only the part of a frame actually overdue.
      s.reserve=Math.max(0,prior-dt);
      const overdue=Math.max(0,dt-prior);
      if(overdue>0){
        s.deficit+=overdue;
        s.pressure=Math.min(1,.13+s.deficit/5.4);
        s.untilFine-=overdue;
        while(s.untilFine<=0) {
          s.untilFine+=6;
          if(s.coins>0){
            s.fines++;
            s.coins--;
            announce('fine','误工  −1');
          } else {
            announce('fine','工钱已扣完');
            if(s.untilFine<=0)s.untilFine+=6*(1+Math.floor(-s.untilFine/6));
          }
        }
      }
    }
    function clearDebt(){
      s.deficit=0;
      s.pressure=0;
      s.untilFine=4;
    }
    function weave(duet=false){
      s.picks++;
      // Allow a timely pick to interrupt a sustained alarm immediately.
      s.reserve=clamp(s.reserve+perPick-Math.min(s.deficit,3),0,cap);
      clearDebt();
      if(s.picks%2===0){
        s.garments++;s.paid+=3;s.coins+=3;
        announce('wage','成衣  +3');
      }else if(!s.noticeTime) {
        s.notice='还差一梭';
        s.noticeTime=.95;
      }
      if(duet){
        if(s.relief<=4){s.relief=4;s.duet=true;}
        s.notice=(s.picks%2===0?'成衣 +3　':'')+'合拍 · 免催工 4 秒';
        s.noticeTime=1.65;
      }
    }
    function purchase(){
      if(!s.active||s.coins<price||s.relief>0)return false;
      s.coins-=price;s.spent+=price;
      clearDebt();
      s.relief=breakTime;s.duet=false;
      announce('relief','替班  −4');
      return true;
    }
    function serialize(){
      return {fines:s.fines,spent:s.spent,reserve:s.reserve,relief:s.relief,duet:s.duet,
        deficit:s.deficit,untilFine:s.untilFine};
    }
    function restore(rows,data){
      reset();
      s.picks=rows;s.garments=Math.floor(rows/2);s.paid=3*s.garments;
      if(data) {
        s.duet=data.duet===true;
        for(const [k,lo,hi] of [['reserve',0,cap],['relief',0,breakTime],['untilFine',0,6],['deficit',0,9999]]){
          if(Number.isFinite(data[k]))s[k]=clamp(data[k],lo,hi);
        }
        s.fines=clamp(Math.trunc(data.fines)||0,0,s.paid);
        s.spent=clamp(Math.trunc(data.spent)||0,0,s.paid-s.fines);
        s.pressure=s.deficit>0?Math.min(1,.13+s.deficit/5.4):0;
      }
      s.coins=s.paid-s.fines-s.spent;
    }
    reset();
    return {s,reset,tick,weave,purchase,serialize,restore,cap,price,breakTime};
  }
  window.createPiecework=createPiecework;
})();
