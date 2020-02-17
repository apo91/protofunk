config.bufferSize = 1;

function switchClickDetector(index) {
  let prevSwitchState = 0;
  return block => {
    let result = false;
    if (block.switches[index] === 1 && prevSwitchState !== 1) {
      result = true;
    }
    prevSwitchState = block.switches[index];
    return result;
  };
}

const isSwitchClicked = switchClickDetector(0);

let toggle = false;

function process(block) {
  if (isSwitchClicked(block)) {
    // display(config.frameDivider);
    toggle = !toggle;
  }
  if (toggle) {
    block.lights[0][0] = 1;
    block.outputs[0][0] = 12;
  } else {
    block.lights[0][0] = 0;
    block.outputs[0][0] = 0;
  }
}
