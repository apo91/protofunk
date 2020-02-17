function switchClickDetector(index) {
  let prevSwitchState = 0;
  return (block) => {
    let result = false;
    if (block.switches[index] === 1 && prevSwitchState !== 1) {
      result = true;
    }
    prevSwitchState = block.switches[index];
    return result;
  };
}
