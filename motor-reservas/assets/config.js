/* Reglas públicas confirmadas por el propietario el 03/12/2026. Sin datos de huéspedes. */
(function(root){
const config={
 mode:'demo',currency:'USD',timeZone:'America/Guayaquil',taxPercent:15,servicePercent:5,
 taxBase:'net',priceBasis:'inclusive',roundingStep:10,baseGuests:2,priceVersion:'hospedaje-final-incluido-decenas-v4-2026-12-03',
 plans:{plan1:{name:'Plan 1 · Hospedaje y desayuno',description:'Hospedaje, desayuno americano y actividades de la finca coordinadas con el personal.'},plan2:{name:'Plan 2 · Experiencia completa',description:'Hospedaje, cena (entrada, plato fuerte, postre y bebida), desayuno americano y actividades de la finca bajo coordinación.'}},
 rulesConfirmed:true,whatsapp:'593987729387',
 units:[
 {id:'DOMO-01',rates:{plan1:{base:170,extra:40},plan2:{base:220,extra:55}},name:'Domo Glamping',kind:'Glamping',capacity:4,status:'operational',area:64,image:'domo-interior.webp',description:'Refugio geodésico con jacuzzi y control con Alexa.'},
 {id:'STD-01',rates:{plan1:{base:70,extra:0},plan2:{base:105,extra:0}},name:'Estándar 1',kind:'Habitación',capacity:2,status:'operational',area:16,image:'estandar.webp',description:'Una habitación sencilla y acogedora para descansar y descubrir la vida de la finca.'},
 {id:'STD-02',rates:{plan1:{base:70,extra:0},plan2:{base:105,extra:0}},name:'Estándar 2',kind:'Habitación',capacity:2,status:'operational',area:16,image:'estandar.webp',description:'Segunda unidad Estándar para dos personas. Fotografía referencial de la categoría.'},
 {id:'JUN-01',rates:{plan1:{base:115,extra:0},plan2:{base:150,extra:0}},name:'Junior Suite',kind:'Suite',capacity:2,status:'operational',area:42,image:'junior-suite.webp',description:'Chimenea de leña y jacuzzi privado para dos. Coordina su uso con la finca.'},
 {id:'MAS-01',rates:{plan1:{base:140,extra:30},plan2:{base:185,extra:45}},name:'Master Suite',kind:'Suite',capacity:5,status:'operational',area:36,image:'master-suite.webp',description:'Amplitud y jacuzzi para una estadía especial.'},
 {id:'DEL-01',rates:{plan1:{base:90,extra:25},plan2:{base:125,extra:40}},name:'Superior Deluxe',kind:'Habitación',capacity:5,status:'operational',area:25,image:'superior-deluxe.webp',description:'Ambiente acogedor con tina y espacio para compartir. Admite huéspedes adicionales hasta completar cinco personas.'}
 ]
};
if(typeof module!=='undefined')module.exports=config;else root.FSP_CONFIG=config;
})(typeof window!=='undefined'?window:globalThis);
