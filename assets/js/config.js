/* Fretlog by Vespernode: app settings.
 * Loaded as a script (not fetched as JSON) so the app also works when index.html is opened straight from disk.
 * Labels and tooltips for each field live in i18n.js under "num.<key>.*" and "txt.<key>". */
window.FRETLOG_CONFIG={
  /* Name shown in the header, the texts and the exported file names. */
  appName:'Fretlog',
  /* localStorage key that holds the whole diary. It keeps the app's first name so existing diaries still load;
   * changing it starts from an empty diary. */
  storageKey:'bitacora-v1',
  /* Language used when the browser's language is not one of the translations. */
  defaultLang:'en',
  /* Locale used for dates and numbers in each language. */
  locales:{en:'en-US',es:'es-CL',pt:'pt-BR'},
  /* Numeric fields of an entry, always in millimetres. options are the common values offered in the dropdown
   * ("Other…" accepts any number), ph is the example shown in that free input and chart:true offers the field
   * in the trend chart. Action is measured at the 12th fret, in 0.1 mm steps; relief at the 7th or 8th. */
  measurements:[
    {k:'actionBass',unit:'mm',ph:1.9,chart:true,options:[1.2,1.3,1.4,1.5,1.6,1.7,1.8,1.9,2,2.1,2.2,2.3,2.4,2.5,2.6,2.7,2.8,2.9,3,3.1,3.2,3.3,3.4,3.5]},
    {k:'actionTreble',unit:'mm',ph:1.3,chart:true,options:[1,1.1,1.2,1.3,1.4,1.5,1.6,1.7,1.8,1.9,2,2.1,2.2,2.3,2.4,2.5,2.6,2.7,2.8,2.9,3]},
    {k:'relief',unit:'mm',ph:0.18,chart:true,options:[0.08,0.1,0.12,0.15,0.18,0.2,0.22,0.25,0.28,0.3]},
    {k:'pickupNeck',unit:'mm',ph:2.2,options:[1.6,2,2.4,2.8,3.2,3.6]},
    {k:'pickupBridge',unit:'mm',ph:1.8,options:[1.2,1.6,2,2.4,2.8,3.2]}
  ],
  /* Text fields of an entry. Each one is a dropdown with an "Other…" option for free text. */
  textFields:[{k:'strings'},{k:'gauges'},{k:'tuning'}],
  /* String brands. The first three are the brands in Tensora's catalog; the rest are other common makers. */
  brands:['Ernie Ball',"D'Addario",'Elixir','DR','Dunlop','Fender','GHS','Gibson','Rotosound','Stringjoy'],
  /* Common gauge sets (thinnest–thickest, in thousandths of an inch) by string count. 4 and 5 are bass. */
  /* Hybrid sets (light top, heavier bottom) listed with every gauge, high to low. key names the label in i18n.js
   * ("hyb.<key>"). The 8–48 recipe is the Tensora combination for Eb standard: the 8 / 11 / 14 of an 8–38 set with
   * the 28 / 38 / 48 of an 11–48 set. */
  hybridGauges:{
    6:[
      {key:'recipe',g:[8,11,14,28,38,48]},
      {key:'superLightTop',g:[9,11,16,26,36,46]},
      {key:'lightTop',g:[10,13,17,30,42,52]},
      {key:'lightTopBeefy',g:[10,13,17,32,44,54]},
      {key:'mediumTop',g:[11,14,18,30,42,52]}
    ]
  },
  gaugesByCount:{
    6:['8–38','9–42','9–46','10–46','10–48','10–52','11–48','11–49','11–52','11–54','11–56','12–52','12–54','12–56','13–56'],
    7:['9–52','9–54','10–56','10–59','10–62','11–58','11–64'],
    8:['9–65','9–80','10–69','10–74'],
    12:['9–46','10–46','10–52','11–52','12–54'],
    4:['40–95','40–100','45–100','45–105','50–105','50–110'],
    5:['40–125','45–125','45–130','50–135']
  },
  /* Common tunings by string count, most used first. "<note> standard" is shown in the active language. */
  tuningsByCount:{
    6:['E standard','Eb standard','Drop D','D standard','Drop C#','C# standard','Drop C','C standard','Drop B','B standard','Drop A#','Drop A',
       'Double Drop D','DADGAD','Open G','Open D','Open E','Open C','Open A'],
    7:['B standard','Bb standard','Drop A','A standard','Drop G#','Ab standard','Drop G','G standard','Drop F#','Drop F'],
    8:['F# standard','F standard','Drop E','E standard','Drop D#','Eb standard','Drop D','D standard','Drop C#','Drop C'],
    12:['E standard','Eb standard','D standard','Drop D','DADGAD','Open G'],
    4:['E standard','Eb standard','Drop D','D standard','Drop C','C standard','BEAD'],
    5:['B standard','Bb standard','Drop A','A standard','High C (E A D G C)']
  }
};
