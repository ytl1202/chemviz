/* ============================================================
   入口
   ============================================================ */
(function(){
  var CV = window.CV = window.CV || {};
  function boot(){
    try{
      var q = (window.location && window.location.search) || '';
      if(/selftest=1/.test(q) && CV.runSelfTest){
        CV.normalizeConfigs && CV.normalizeConfigs();
        CV.runSelfTest();
        return;
      }
      CV.App.init();
      if(CV.selfTest) CV.selfTest();
    }catch(err){
      var box = document.createElement('div');
      box.style.cssText = 'position:fixed;inset:auto 16px 16px 16px;background:#30121a;border:1px solid #7c2f42;' +
        'color:#ffd8e1;padding:12px 14px;border-radius:10px;font-size:13px;z-index:9999;';
      box.textContent = '初始化失败：' + (err && err.message ? err.message : err);
      document.body.appendChild(box);
    }
  }
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
