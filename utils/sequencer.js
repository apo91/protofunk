// Phrase = Seq(delays, voltages) | Silence(time) | Concat(phrase1, phrase2)

// const bpmSeq(bpm, phrase)

sequencer(120, ({ phrase, concatPhrases, layerPhrases, g, irand, $ }) => {
  const fourToFloor = phrase(g, '1/4', g, '1/4', g, '1/4', g, '1/4');
  const fourToFloorAlt = phrase(g, '1/4').cycleToBars(1);
  const fourToFloorWithRandomGates = fourToFloorAlt.mapGates(_ => g(irand(1, 3)));
  const tresillo = phrase(g, '3/8', g, '3/8', g, '2/8');
  return concatPhrases(
    fourToFloor.cycleToBars(2),
    $,
    layerPhrases(fourToFloor, tresillo).cycleToBars(6),
    layerPhrases(
      fourToFloorWithRandomGates,
      tresillo.mapGates((_, i) => g(i % 2)).cycleToBars(8)
    )
  );
});

// x x x x x x x x
// o x x x x o x x
// o x x o x x o x
// o x x x o x o x
