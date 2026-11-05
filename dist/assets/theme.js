/* A fixed dark palette, applied before the first paint and on history restore. */
(() => {
  const apply=()=>{
    document.documentElement.dataset.theme='dark';
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content','#080808');
  };
  apply();
  addEventListener('pageshow',apply);
})();
