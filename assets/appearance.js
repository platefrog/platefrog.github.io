/* Shared appearance preferences; apply before first paint. */
(function(){
  var key = 'platefrog-theme';
  function current(){try{var saved=localStorage.getItem(key);return saved==='light'||saved==='dark'?saved:'system'}catch(e){return 'system'}}
  function apply(value){if(value==='light'||value==='dark')document.documentElement.dataset.theme=value;else delete document.documentElement.dataset.theme}
  apply(current());
  document.addEventListener('DOMContentLoaded',function(){
    var controls=Array.from(document.querySelectorAll('[data-theme-select]'));
    var mode=current();
    controls.forEach(function(control){control.value=mode;control.addEventListener('change',function(){mode=control.value;apply(mode);try{localStorage.setItem(key,mode)}catch(e){}controls.forEach(function(other){other.value=mode})})});
    window.addEventListener('storage',function(event){if(event.key===key||event.key===null){mode=current();apply(mode);controls.forEach(function(control){control.value=mode})}});
  });
})();
