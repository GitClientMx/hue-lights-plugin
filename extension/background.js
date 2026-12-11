// Een klik op de knop in de werkbalk opent het zijpaneel.
chrome.sidePanel
  .setPanelBehavior({ openPanelOnActionClick: true })
  .catch((error) => console.error(error));
