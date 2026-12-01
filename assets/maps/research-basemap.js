// Local boundaries from IBGE's state meshes and Natural Earth admin-0 v5.1.2.
async function addResearchBasemap(map) {
  const pane = map.createPane('researchBasemap');
  pane.style.zIndex = '250';
  pane.style.pointerEvents = 'none';
  map.getContainer().style.backgroundColor = '#dceaf0';

  try {
    const response = await fetch('./south-america-basemap.geojson');
    if (!response.ok) throw new Error(`Basemap HTTP ${response.status}`);
    const boundaries = await response.json();

    L.geoJSON(boundaries, {
      pane: 'researchBasemap',
      interactive: false,
      attribution: '<a href="https://www.ibge.gov.br/geociencias/organizacao-do-territorio/malhas-territoriais.html">IBGE</a> · <a href="https://www.naturalearthdata.com/">Natural Earth</a>',
      style: ({ properties }) => ({
        color: properties.kind === 'state' ? '#778a85' : '#a5aaa0',
        fillColor: properties.kind === 'state' ? '#f4f2e6' : '#e6e7de',
        fillOpacity: 1,
        weight: properties.kind === 'state' ? 0.85 : 0.65,
      }),
    }).addTo(map);
  } catch (error) {
    console.error('Unable to load the research basemap.', error);
  }
}

function researchMapPin(color) {
  return L.divIcon({
    className: `research-map-pin research-map-pin-${color}`,
    html: '<span aria-hidden="true">i</span>',
    iconSize: [21, 21],
    iconAnchor: [10, 10],
    popupAnchor: [0, -11],
    tooltipAnchor: [10, 0],
  });
}
