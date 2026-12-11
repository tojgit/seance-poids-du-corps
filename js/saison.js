// Thème saisonnier : la saison est calculée à chaque ouverture à partir de la date du téléphone.
// Rien à mettre à jour à la main : hiver (déc. à févr.), printemps, été, automne.
// Pour changer les couleurs ou les formes, ne modifier que SAISONS.
const SAISONS={
  hiver:   {mois:[12,1,2], couleur:"#8fc4e8", forme:"flocon", nombre:16},
  printemps:{mois:[3,4,5], couleur:"#7fc78e", forme:"petale", nombre:10},
  ete:     {mois:[6,7,8],  couleur:"#ffd27a", forme:"soleil", nombre:0},
  automne: {mois:[9,10,11],couleur:"#e8833a", forme:"feuille", nombre:12}
};

function saisonCourante(d=new Date()){
  const m=d.getMonth()+1;
  return Object.keys(SAISONS).find(k=>SAISONS[k].mois.includes(m));
}

// Petits éléments qui tombent, très discrets ; supprimés si l'utilisateur réduit les animations
function appliquerSaison(){
  try{
    const nom=saisonCourante(), s=SAISONS[nom];
    document.documentElement.dataset.saison=nom;
    let couche=document.getElementById("saisonCouche");
    if(!couche){
      couche=document.createElement("div");couche.id="saisonCouche";couche.setAttribute("aria-hidden","true");
      document.body.prepend(couche);
    }
    couche.innerHTML="";
    if(matchMedia("(prefers-reduced-motion: reduce)").matches||!s.nombre)return;
    for(let i=0;i<s.nombre;i++){
      const f=document.createElement("i");
      const taille=s.forme==="flocon"?3+Math.random()*4:6+Math.random()*5;
      f.style.cssText=[
        `left:${Math.random()*100}%`,
        `width:${taille}px`,
        `height:${s.forme==="feuille"?taille*.6:taille}px`,
        `background:${s.couleur}`,
        `animation-duration:${9+Math.random()*10}s`,
        `animation-delay:${-Math.random()*15}s`,
        `--dx:${(Math.random()-.5)*120}px`,
        `--rot:${Math.random()*360}deg`
      ].join(";");
      couche.appendChild(f);
    }
  }catch(e){logErr("saison",e)}
}
appliquerSaison();
