'use strict';
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;if(root)root.BAMarketMapping=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
  const normalize=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
  function classifyMarketName(name){
    const n=normalize(name);
    // Reject all non-match scopes before checking the market family.
    if(/corner|cards?|booking|throw|offsides?|shots?|fouls?|first half|second half|1st half|2nd half|half time|team total|home team|away team|period|quarter/.test(n))return null;
    if(/double chance/.test(n))return 'DC';
    if(/both teams to score|both teams score|\bbtts\b/.test(n))return 'BTTS';
    if(/goals? over under|over under goals|total goals|goals total/.test(n))return 'OU25';
    if(/match winner|full time result|fulltime result|match result|\b1x2\b/.test(n))return '1X2';
    return null;
  }
  function marketMatchesType(name,type){return classifyMarketName(name)===type;}
  function outcomeMatches(value,type,key){
    const v=normalize(value);
    const expected={
      '1X2':{'1':['home','1','home win'],'X':['draw','x','tie'],'2':['away','2','away win']},
      'OU25':{'O25':['over 2 5','over 2.5'],'U25':['under 2 5','under 2.5']},
      'BTTS':{'BTTS_YES':['yes'],'BTTS_NO':['no']},
      'DC':{'1X':['home draw','1x'],'X2':['draw away','x2'],'12':['home away','12']}
    };
    const allowed=expected[type]?.[key]||[];
    return allowed.includes(v)||allowed.includes(v.replace(/\s+/g,''));
  }
  return Object.freeze({classifyMarketName,marketMatchesType,outcomeMatches});
});
