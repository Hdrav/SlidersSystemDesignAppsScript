
const allSheets = SpreadsheetApp.getActive().getSheets();

const predatorSheets=allSheets.filter(sh => sh.getName().startsWith("_predator"));
const preySheets=allSheets.filter(sh => sh.getName().startsWith("_prey"));
const compSheets=allSheets.filter(sh=>sh.getName().startsWith("_competitor"));
const animalSheet= allSheets.find(sheet => sheet.getName().startsWith("_animal"));

/*server-side map that is structured like this:
RANGE_MAP= { Predator: 
              { 1: {strenghtOTH : "_predator1_stats!B2" , constitutionOTH : "_predator1_stats!B3", ... }, 2:{ strenghtOTH : "_predator2_stats!B2", constitutionOTH : "_predator2_stats!B3", ... }, ...] },
             
             Prey: { 1: {strenghtOTH: "_prey1_stats!B2", constitutionOTH: "_prey1_stats!B3", ... }, 2:{strenghtOTH : "_prey2_stats!B2", constitutionOTH : "_prey2_stats!B3", ... }, ...] }, 
          
             Animal: { strenghtOTH : "_animal_stats!B2", constitutionOTH : "_animal_stats!B3", ... } 
            
            }
 */

let RANGE_MAP={
  Predator: {},
  Prey: {},
  Competitor:{},
  Animal: {}
};

const nameAttributesAnimal=["strength","constitution","agility","senses","overcrowding","nursery","mouthpred",
                      "camuflage","venom","pack", "distancefromprey", "size"];

const nameAttributesOther=["strengthOTH","constitutionOTH","agilityOTH","sensesOTH","overcrowdingOTH","nurseryOTH","mouthpredOTH",
                      "camuflageOTH","venomOTH","packOTH", "distancefrompreyOTH", "sizeOTH"];

predatorSheets.forEach(sheet => {
  const sheetName = sheet.getName();
  const match = sheetName.match(/\d+/);
  if(!match) return;
  const predatorNum= Number(match[0]);
  RANGE_MAP.Predator[predatorNum]={};
  nameAttributesOther.forEach((attr,i)=>{
    const cellRow=2+i;
    RANGE_MAP.Predator[predatorNum][attr]=`${sheetName}!B${cellRow}`;
  });
});

preySheets.forEach(sheet=>{
  const sheetName = sheet.getName();
  const match = sheetName.match(/\d+/);
  if(!match) return;
  const preyNum = Number(match[0]);
  RANGE_MAP.Prey[preyNum]={};
  nameAttributesOther.forEach((attr,i)=>{
    const cellRow=2+i;
    RANGE_MAP.Prey[preyNum][attr] = `${sheetName}!B${cellRow}`;
  });
});

compSheets.forEach(sheet => {
  const sheetName = sheet.getName();
  const match = sheetName.match(/\d+/);
  if(!match) return;
  const compNum= Number(match[0]);
  RANGE_MAP.Competitor[compNum]={};
  nameAttributesOther.forEach((attr,i)=>{
    const cellRow=2+i;
    RANGE_MAP.Competitor[compNum][attr]=`${sheetName}!B${cellRow}`;
  });
});


if (animalSheet) {
  const sheetName = animalSheet.getName();
  RANGE_MAP.Animal = {}; 
  nameAttributesAnimal.forEach((attr, i) => {
    const cellRow = 2 + i;                           
    RANGE_MAP.Animal[attr] = `${sheetName}!B${cellRow}`;
  });
}

function obtainRangeMap({ panelType, number, stripSuffix = true }= {}) {
  if (!RANGE_MAP) throw new Error("RANGE_MAP non definito.");

  const GROUP = { predator: "Predator", prey: "Prey",competitor:"Competitor", animal: "Animal" };
  const groupKey = GROUP[String(panelType).toLowerCase()];

  if (!groupKey) throw new Error(`Unrecognize Type: ${panelType}`);


  let sourceObj;
  if (groupKey === "Animal") {
    sourceObj = RANGE_MAP.Animal;
    if (!sourceObj) throw new Error("RANGE_MAP.Animal missing.");
  } else {
    if (!Number.isInteger(number)) {
      throw new Error(`Per ${groupKey} missing index of sheet (argument "number").`);
    }
    //group is = {1:{strenght: "...", constitution: "..."}, 2:{...}}
    const group = RANGE_MAP[groupKey];
    if (!group) throw new Error(`RANGE_MAP.${groupKey} mancante.`);
    sourceObj = group[number];
    
    if (!sourceObj) throw new Error(`RANGE_MAP.${groupKey}[${number}] mancante.`);
  }

  const out = {};
  for (const [k, v] of Object.entries(sourceObj)) {
    out[k] = v;
  }
//out is a copy like this: {strenght: "...", constitution: "..."}
  return out;
  
}

/**
 * returns the value read from cell by an entity (predator/prey/animal/competitor)
 * Ex: getEntityValues('predator',1)
 * @param {"predator"|"prey"|"animal"} panelType
 * @param {number|null} number - mandatory for predator/prey/competitor, null/undefined for animal
 * @returns {Object} EX:. { strengthOTH: 250, agilityOTH: 120, ... }
 */
function getEntityValues(panelType, number) {
  const map = obtainRangeMap({ panelType, number }); // { key: "Sheet!B2", ... }
  const ss = SpreadsheetApp.getActive();

  const out = {};
  for (const [key, a1] of Object.entries(map)) {
    const [sheetName, a1cell] = a1.split("!");
    const sh = ss.getSheetByName(sheetName);
    if (!sh) throw new Error(`Sheet non trovato: ${sheetName} (chiave ${key})`);
    out[key] = sh.getRange(a1cell).getValue();
  }
  return out;
}

/**
 * return info on the group (type): list ordered indexes, count, min, max.
 * panelType: "predator" | "prey" | "animal"
 */
function getGroupInfo(panelType) {
  if (!RANGE_MAP) throw new Error("RANGE_MAP non definito.");
  const GROUP = { predator: "Predator", prey: "Prey", competitor:"Competitor", animal: "Animal" };
  const key = GROUP[String(panelType).toLowerCase()];
  if (!key) throw new Error(`Tipo non valido: ${panelType}`);

  if (key === "Animal") {
    // animal has one sheet: no numeric index
    return { indices: [null], count: 1, min: null, max: null };
  }

  const group = RANGE_MAP[key] || {};
  const indices = Object.keys(group).map(Number).sort((a, b) => a - b);
  return {
    indices,
    count: indices.length,
    min: indices.length ? indices[0] : null,
    max: indices.length ? indices[indices.length - 1] : null
  };
}

/*PROXY FUNCTIONS used to get
 * values from a type: "predator, prey, competitor, animal "
 * and a given sheet number (index): 1,2,3,...
 */
function getPredatorValues(index) { return getEntityValues("predator", index); }
function getPreyValues(index)     { return getEntityValues("prey", index); }
function getCompetitorValues(index) { return getEntityValues("competitor", index);}
function getAnimalValues()        { return getEntityValues("animal", null); }


const COL = "B";      // letter of column
const START_ROW = 2;  // starting row (B2, B3, ...)

function extractIndex(sheetName, prefix) {
  const re = new RegExp(`^_${prefix}(\\d+)_stats$`, "i");
  const m = sheetName.match(re);
  return m ? Number(m[1]) : null;
}

/**
 * Writes the value specified in the corresponding cells at the entity (predator, prey, competitor or animal)
 * @param {string} panelType - "predator", "prey" o "animal".
 * @param {number|null} number - number index for predator/prey/competitor (null for the the main animal)
 * @param {Object} newValues - object containing the new values to update
 */
function setEntityValues(panelType, number, newValues) {
  const map = obtainRangeMap({ panelType, number });  // ottiene mappa chiave -> riferimento cella
  const ss = SpreadsheetApp.getActive();
  for (const [key, rangeA1] of Object.entries(map)) {
    if (newValues.hasOwnProperty(key)) {
      const [sheetName, cellRef] = rangeA1.split("!");
      const sheet = ss.getSheetByName(sheetName);
      if (!sheet) throw new Error(`Foglio non trovato: ${sheetName}`);
      sheet.getRange(cellRef).setValue(newValues[key]);
    }
  }
}
//RANGE_MAP.set()

function onOpen(){
  const ui=SpreadsheetApp.getUi();
  SpreadsheetApp.getUi().createMenu("Sliders").addItem("nutrition","showSidebar").addToUi();

}

function showSidebar(){
  //const choosePanel=HtmlService.createHtmlOutputFromFile("choose-panel");
 // const htmlContent=choosePanel.evaluate();
  
  const t = HtmlService.createTemplateFromFile("choose-panel");

  t.animalValues = getEntityValues("animal", null);
  t.competitorInfo=getGroupInfo("competitor");
  t.predInfo = getGroupInfo("predator"); // { indices:[1,2,3], count, min, max }
  t.preyInfo = getGroupInfo("prey");
  
  const html = t.evaluate().setTitle("Slider");
  SpreadsheetApp.getUi().showSidebar(html);
}

function includePanel(html){
  return HtmlService.createHtmlOutputFromFile(html).getContent();
}

