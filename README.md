## SlidersSystemDesignAppsScript

This Project is an Apps Script extension for Google sheets, used for my *System design* process of game formulas and data tuning.

It creates a sidebar:

<img width="255.5" height="414" alt="immagine" src="https://github.com/user-attachments/assets/a420b72f-4d12-4364-9c0e-8644cf333e50" />

Reading data from different sheets like "_animal_stats" and "_predatorX_stats"/"_preyX_stats"
<ul>
  <li>
    <p>If the same type (predator/prey/competitor) has multiple sheets X={1,2,3, ...} some navigation arrows can be used to switch between them</p>
    </p>
  </li>
  <li>
   <p>The sheet panel can contain only one sheet at a time (the type can be switched from the buttons "PredatorData", "PreyData", ... </p>
  </li>
  <li>
    <p>The code can be adapted to any similar setting of system design where you have several single entities (NPCs) and a single player set of data (in this case is the _animal_stats sheet).</p>
  </li>
</ul>
