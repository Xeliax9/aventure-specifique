// =====================================================================
//  LA LUMIÈRE DE CHAQUE MONDE (v0.10.01) : une seule source de vérité pour le décor, les blocs, les objets et les ombres
//  x, y    : d'où vient la lumière principale (-1 = gauche / haut, 1 = droite / bas), comme l'astre dessiné dans le décor
//  col     : sa couleur (faces éclairées, liserés, rayons) ; ombre : couleur des ombres (jamais du noir pur)
//  force   : 0 (diffuse, pas d'ombre nette) à 1 (soleil franc) ; rebond : couleur renvoyée par le sol ou la lave
// =====================================================================
const LUMIERE = {
  hills:   {x:0.6,  y:-0.8, col:'#fff1c4', ombre:'#2b3f73', force:0.9,  rebond:'#a6dc8a'},   // soleil à droite
  cave:    {x:0,    y:-1,   col:'#a8fff0', ombre:'#061620', force:0.35, rebond:'#3fae9f'},   // cristaux, lueur d'en haut
  tower:   {x:0.35, y:-0.4, col:'#ffd49a', ombre:'#4a2a66', force:0.8,  rebond:'#e08a94'},   // soleil bas, à droite
  fortress:{x:0,    y:0.8,  col:'#ff9a4a', ombre:'#14060c', force:0.5,  rebond:'#c2462a'},   // torches et volcan
  ascent:  {x:0,    y:1,    col:'#ff8a3a', ombre:'#12040a', force:0.7,  rebond:'#ff6a2a'},   // lave, par-dessous
  night:   {x:0.55, y:-0.8, col:'#cfd8ff', ombre:'#05061c', force:0.45, rebond:'#4a3f8c'},   // lune à droite
  sky:     {x:-0.6, y:-0.7, col:'#fff0d8', ombre:'#5a3f9a', force:0.7,  rebond:'#ffc6ee'},   // soleil à gauche
  canyon:  {x:-0.6, y:-0.7, col:'#ffdf9a', ombre:'#6a2c22', force:1,    rebond:'#f0a060'},   // plein soleil, à gauche
  ice:     {x:-0.4, y:-0.9, col:'#eafcff', ombre:'#1f4274', force:0.55, rebond:'#9fd6f5'},   // ciel froid et aurore
  nest:    {x:0,    y:0.5,  col:'#ffab7a', ombre:'#1a0d2e', force:0.4,  rebond:'#a0486a'},   // couchant sous l'orage
};
const lumiere = d => LUMIERE[d || decoOf()] || LUMIERE.hills;
