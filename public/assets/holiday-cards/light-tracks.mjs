const colors = [
  [255, 65, 75],
  [74, 244, 148],
  [68, 170, 255],
  [255, 186, 71],
  [235, 83, 218],
  [89, 238, 240],
];

export const holidayLightTracks = Array.from({ length: 24 }, (_, index) => {
  const fallTime = 2.9 + ((index * 17) % 23) / 10;
  return {
    column: 3 + index * 4,
    restY: 4 + ((index * 37) % 80),
    bulbWidth: 5 + (index % 4) * 1.2,
    trailLength: 18 + ((index * 11) % 55),
    fallTime,
    delay: Number(((-fallTime * ((index * 11) % 24)) / 24).toFixed(2)),
    color: colors[index % colors.length],
  };
});
