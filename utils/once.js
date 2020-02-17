function once(callback) {
  let isFirstTime = true;
  return (...args) => {
    if (isFirstTime) {
      callback(...args);
      isFirstTime = false;
    }
  };
}
