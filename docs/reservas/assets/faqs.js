'use strict';
function revealFaq(){const id=decodeURIComponent(location.hash.slice(1));if(!id)return;const target=document.getElementById(id);if(!target)return;const details=target.closest('details');if(details){details.open=true;details.scrollIntoView({block:'start'});}}
window.addEventListener('hashchange',revealFaq);revealFaq();
